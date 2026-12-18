# API tests for the web lab backend. Run from the repo root:  python -m pytest -q backend/tests
#
# The heavy parts (torch, sentence-transformers, Chroma, OpenAI) are never loaded:
# the answer function is stubbed, the index folder points at an empty temp folder,
# and the OpenAI client is a fake. Only fastapi, httpx, pydantic, python-dotenv and pytest are needed.

import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import main
import rag_answer
from schemas import UnityAskRequest

BACKEND_DIR = Path(__file__).resolve().parent.parent
TEST_SET_PATH = BACKEND_DIR / "eval" / "test_set.jsonl"
SAMPLE_REQUEST_PATH = BACKEND_DIR / "eval" / "sample_unity_requests.json"  # John's, unchanged
PAGE_ORIGIN = "https://arkdios.github.io"
REPLY_FIELDS = {"answer", "retrieval_ms", "llm_ms"}
HEAVY_MODULES = ("torch", "sentence_transformers", "chromadb", "openai")


def load_test_set():
    with TEST_SET_PATH.open(encoding="utf-8") as file:
        return [json.loads(line) for line in file if line.strip()]


TEST_SET = load_test_set()


@pytest.fixture
def client():
    return TestClient(main.app)


@pytest.fixture
def no_index(monkeypatch, tmp_path):
    """Point the index at a folder that does not exist, and clear any cached collection."""
    monkeypatch.setattr(rag_answer, "CHROMA_PATH", tmp_path / "chroma_db")
    monkeypatch.setattr(rag_answer, "_collection", None)


@pytest.fixture
def no_key(monkeypatch):
    """No OpenAI key and no cached client, even if a real backend/.env exists on this machine."""
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.setattr(rag_answer, "_openai_client", None)


@pytest.fixture
def stub_answer(monkeypatch):
    """Replace the answer function main.py calls. Records each call's arguments."""
    calls = []

    def fake_generate(question, state_context="", *, table_case=None, hint_level=None):
        calls.append({"question": question, "state_context": state_context,
                      "table_case": table_case, "hint_level": hint_level})
        return {"answer": f"stub: {question}", "retrieval_ms": 1.0, "llm_ms": 2.0}

    monkeypatch.setattr(main, "generate_answer_with_metrics", fake_generate)
    return calls


class FakeOpenAIClient:
    """Stands in for openai.OpenAI. create() either returns a reply or raises the given error."""

    def __init__(self, reply_text=None, error=None):
        self.prompts = []
        self._reply_text = reply_text
        self._error = error
        self.responses = self

    def create(self, model, input):
        self.prompts.append({"model": model, "input": input})
        if self._error is not None:
            raise self._error
        return type("FakeResponse", (), {"output_text": self._reply_text})()


@pytest.mark.parametrize(
    "row", TEST_SET, ids=[f"{row['config_id']}-hint{row['hint_level']}" for row in TEST_SET]
)
def test_every_test_set_payload_gets_a_reply(client, stub_answer, row):
    UnityAskRequest.model_validate(row["payload"])

    response = client.post("/ask", json=row["payload"])

    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == REPLY_FIELDS
    assert isinstance(body["answer"], str)
    assert isinstance(body["retrieval_ms"], float)
    assert isinstance(body["llm_ms"], float)
    # build_context ran on the real payload and its text reached the answer function.
    assert stub_answer[-1]["hint_level"] == row["payload"].get("hint_level")
    if row["payload"]["condition"] != "question_only":
        assert "Current step:" in stub_answer[-1]["state_context"]


def test_test_set_has_all_48_setups():
    assert len(TEST_SET) == 48


def test_johns_sample_request_validates(client, stub_answer):
    payload = json.loads(SAMPLE_REQUEST_PATH.read_text(encoding="utf-8-sig"))
    UnityAskRequest.model_validate(payload)
    response = client.post("/ask", json=payload)
    assert response.status_code == 200, response.text


def test_cors_preflight_allows_the_public_page(client):
    response = client.options("/ask", headers={
        "Origin": PAGE_ORIGIN,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
        "Access-Control-Request-Private-Network": "true",
    })

    assert response.status_code == 200, response.text
    assert response.headers["access-control-allow-origin"] == "*"
    assert response.headers["access-control-allow-private-network"] == "true"
    assert "POST" in response.headers["access-control-allow-methods"]
    assert "content-type" in response.headers["access-control-allow-headers"].lower()


def test_post_reply_carries_cors_headers(client, stub_answer):
    response = client.post("/ask", json=TEST_SET[0]["payload"], headers={"Origin": PAGE_ORIGIN})
    assert response.headers["access-control-allow-origin"] == "*"
    assert response.headers["access-control-allow-private-network"] == "true"


def test_health_works_with_no_key_and_no_index(client, no_index, no_key, monkeypatch):
    monkeypatch.delenv("OPENAI_MODEL", raising=False)

    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["chunks"] is None
    assert body["model"] == "gpt-6-luna"
    assert body["has_key"] is False
    assert "index_lab_material.py" in body["index_error"]


def test_health_reports_model_from_env(client, no_index, monkeypatch):
    monkeypatch.setenv("OPENAI_MODEL", "some-other-model")
    assert client.get("/health").json()["model"] == "some-other-model"


def test_openai_failure_gives_503(client, no_index, monkeypatch):
    fake = FakeOpenAIClient(error=ConnectionError("network is down"))
    monkeypatch.setattr(rag_answer, "get_openai_client", lambda: fake)

    response = client.post("/ask", json=TEST_SET[0]["payload"])

    assert response.status_code == 503
    detail = response.json()["detail"]
    assert "OpenAI call failed" in detail
    assert "network is down" in detail
    assert len(fake.prompts) == 1


def test_no_key_gives_503_without_calling_openai(client, no_index, no_key):
    response = client.post("/ask", json=TEST_SET[0]["payload"])

    assert response.status_code == 503
    assert "OPENAI_API_KEY" in response.json()["detail"]


def test_no_index_still_answers_from_the_lab_state(client, no_index, monkeypatch):
    fake = FakeOpenAIClient(reply_text="Move pulley 2 to 30 degrees.")
    monkeypatch.setattr(rag_answer, "get_openai_client", lambda: fake)
    monkeypatch.delenv("OPENAI_MODEL", raising=False)

    response = client.post("/ask", json=TEST_SET[0]["payload"])

    assert response.status_code == 200, response.text
    assert response.json()["answer"] == "Move pulley 2 to 30 degrees."
    sent = fake.prompts[0]
    assert sent["model"] == "gpt-6-luna"
    assert "LAB MANUAL:\n\n\nWEBXR STATE:" in sent["input"]  # empty manual context
    assert "Pulley pulley-2: angle 35.0 degrees" in sent["input"]  # lab state is there


def test_scoring_answers_never_reach_the_model(client, no_index, monkeypatch):
    """answers.json is for scoring only. Its known fixes must not appear in any prompt."""
    answers = json.loads((BACKEND_DIR / "eval" / "answers.json").read_text(encoding="utf-8"))
    fake = FakeOpenAIClient(reply_text="ok")
    monkeypatch.setattr(rag_answer, "get_openai_client", lambda: fake)

    for row in TEST_SET:
        assert client.post("/ask", json=row["payload"]).status_code == 200

    prompts = "\n".join(item["input"] for item in fake.prompts)
    for setup in answers["setups"]:
        for fix in setup.get("known_fix", []):
            assert fix not in prompts


def test_heavy_packages_are_not_imported():
    loaded = [name for name in HEAVY_MODULES if name in sys.modules]
    assert loaded == []
