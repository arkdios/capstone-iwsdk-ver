# Changes for the web lab:
# - The OpenAI client, the embedding model and the Chroma index load on first use (lazy),
#   so the server starts with no key and no index, and /health can say what is missing.
# - No index: answer from the lab state only (manual context is empty) and log a warning.
# - OpenAI failure (no key, network): raise LLMUnavailableError. main.py turns it into HTTP 503.
# - Model name comes from env OPENAI_MODEL (default gpt-6-luna, John's value).
# - .env and chroma_db/ are found next to this file, whatever folder you start from.
# The prompt text, retrieve_context and get_case_table_excerpt are John's.

import logging
import os
import re
import threading
from pathlib import Path
from time import perf_counter

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
CHROMA_PATH = BACKEND_DIR / "chroma_db"
COLLECTION_NAME = "physics_lab5"
EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"
DEFAULT_OPENAI_MODEL = "gpt-6-luna"
MAX_DETAIL_CHARS = 200

load_dotenv(BACKEND_DIR / ".env")

logger = logging.getLogger("rag_answer")

# One lock so two requests at the same time do not load the same thing twice.
_load_lock = threading.RLock()
_openai_client = None
_embedding_model = None
_collection = None


class LLMUnavailableError(RuntimeError):
    """The language model could not answer (no key, no package, network or API error)."""


def get_model_name():
    # An empty OPENAI_MODEL= line in .env also falls back to the default.
    return os.getenv("OPENAI_MODEL") or DEFAULT_OPENAI_MODEL


def has_openai_key():
    return bool(os.getenv("OPENAI_API_KEY"))


def get_openai_client():
    """Make the OpenAI client on first use. Raise LLMUnavailableError if it cannot be made."""
    global _openai_client
    with _load_lock:
        if _openai_client is not None:
            return _openai_client
        if not has_openai_key():
            raise LLMUnavailableError("OPENAI_API_KEY is not set in backend/.env")
        try:
            from openai import OpenAI
        except ImportError as error:
            raise LLMUnavailableError("The openai package is not installed") from error
        _openai_client = OpenAI()
        return _openai_client


def get_embedding_model():
    """Load the sentence-transformers model on first use (the first run downloads it)."""
    global _embedding_model
    with _load_lock:
        if _embedding_model is None:
            from sentence_transformers import SentenceTransformer

            _embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)
        return _embedding_model


def get_collection():
    """Open the Chroma collection on first use.

    Returns (collection, None) when it opens, or (None, reason) when it does not.
    A failure is not cached, so an index built later is picked up on the next call.
    """
    global _collection
    with _load_lock:
        if _collection is not None:
            return _collection, None
        # Check the folder first: PersistentClient would create an empty one.
        if not CHROMA_PATH.is_dir():
            return None, f"{CHROMA_PATH.name}/ not found. Run: python index_lab_material.py"
        try:
            import chromadb

            client = chromadb.PersistentClient(path=str(CHROMA_PATH))
            _collection = client.get_collection(name=COLLECTION_NAME)
        except Exception as error:
            return None, f"Could not open collection {COLLECTION_NAME}: {error}"
        return _collection, None


def forget_collection():
    """Drop the cached collection, so the next call opens it again (after a re-index)."""
    global _collection
    with _load_lock:
        _collection = None


def get_index_status():
    """Return (chunk_count, error). Never raises; used by /health."""
    try:
        collection, error = get_collection()
        if collection is None:
            return None, error
        return collection.count(), None
    except Exception as error:
        forget_collection()
        return None, f"Index check failed: {error}"


def retrieve_context(question, state_context="", top_k=3):

    collection, error = get_collection()
    if collection is None:
        logger.warning("No lab manual index, answering from the lab state only. %s", error)
        return ""

    # Use only the information allowed by the experiment condition
    if state_context:
        query = f"{state_context}\nStudent question: {question}"
    else:
        query = question

    try:
        query_embedding = get_embedding_model().encode(
            query,
            normalize_embeddings=True
        )

        results = collection.query(
            query_embeddings=[query_embedding.tolist()],
            n_results=top_k,
            include=["documents", "distances"]
        )
    except Exception as error:
        # For example: the embedding model could not download, or the index was rebuilt.
        forget_collection()
        logger.warning("Retrieval failed, answering from the lab state only. %s", error)
        return ""

    documents = results["documents"][0]
    distances = results["distances"][0]

    print("\nRetrieved chunks:")

    for i, (doc, distance) in enumerate(zip(documents, distances)):
        print(f"\nResult {i + 1}")
        print(f"Distance: {distance:.3f}")
        print(doc[:300])

    return "\n\n".join(documents)


def get_case_table_excerpt(case_id):
    """Read the assigned mass and angle rows from the indexed lab manual."""
    collection, _ = get_collection()
    if collection is None:
        return ""
    title = "Table 5.1: Suggested Excel Layout"
    try:
        result = collection.get(where_document={"$contains": title}, include=["documents"])
    except Exception as error:
        forget_collection()
        logger.warning("Could not read Table 5.1 from the index. %s", error)
        return ""
    pattern = rf"^{re.escape(case_id)}[ \t]+(\d+\.\d+)[ \t]+(\d+\.\d+)\b"
    expected_rows = 3 if case_id == "D" else 2
    for document in result["documents"]:
        table = document.partition(title)[2]
        rows = re.findall(pattern, table, flags=re.MULTILINE)
        if len(rows) == expected_rows:
            lines = ["Table 5.1, page 54", "Case | Mass (kg) | Angle (degrees)"]
            lines.extend(f"{case_id} | {mass} | {angle}" for mass, angle in rows)
            return "\n".join(lines)
    return ""


def short_reason(error):
    """One short line about an error, safe to send to the page."""
    text = " ".join(str(error).split())
    reason = f"{type(error).__name__}: {text}" if text else type(error).__name__
    return reason[:MAX_DETAIL_CHARS]


def generate_answer_with_metrics(question, state_context="", *, table_case=None, hint_level=None):

    # Measure retrieval time
    retrieval_start = perf_counter()

    manual_context = retrieve_context(
        question,
        state_context
    )

    if table_case in ("A", "B", "C", "D"):
        excerpt = get_case_table_excerpt(table_case)
        if excerpt:
            manual_context += "\n\n" + excerpt
            print(f"Additional manual evidence:\n{excerpt}")
        else:
            print(f"Could not locate complete Table 5.1 rows for Case {table_case}.")

    retrieval_ms = (
        perf_counter() - retrieval_start
    ) * 1000

    hint_instruction = {
        1: "Give one general cue about what to consult or observe. Do not identify the specific "
           "failed component, corrective action, target numbers, or force threshold.",
        2: "Identify the relevant component and what to inspect using the reported diagnosis. "
           "Let the student work out the correction. Do not give target numbers, force thresholds, "
           "exact adjustments, or a worked solution, even if the manual contains them.",
        3: "Give a concrete correction. Use Unity's assigned targets for individual pulleys. "
           "Never assign table rows to pulley IDs by list order. If the mapping is missing, "
           "refer to the case table without inventing a mapping.",
    }.get(hint_level, "")

    # Build the prompt
    prompt = f"""
You are an assistant for a university physics lab.

Use the retrieved lab manual and the provided WebXR state
to answer the student's question.

Do not invent procedures unsupported by the lab manual.
Do not assume a VR state that has not been provided.
If the available information is insufficient to determine
the next action, ask for the missing information.

LAB MANUAL:
{manual_context}

WEBXR STATE:
{state_context if state_context else "Not provided"}

STUDENT QUESTION:
{question}

Treat explicitly supplied connection and check states as observations from Unity.
If the scale is attached and slack, do not suggest attaching it again.
Ground recommendations in the current stage.
{hint_instruction}
Give a short and clear answer.
"""

    # Measure LLM response time
    llm_start = perf_counter()

    try:
        response = get_openai_client().responses.create(
            model=get_model_name(),
            input=prompt
        )
        answer = response.output_text
    except LLMUnavailableError:
        raise
    except Exception as error:
        raise LLMUnavailableError(f"OpenAI call failed. {short_reason(error)}") from error

    llm_ms = (
        perf_counter() - llm_start
    ) * 1000

    return {
        "answer": answer,
        "retrieval_ms": round(retrieval_ms, 2),
        "llm_ms": round(llm_ms, 2)
    }


if __name__ == "__main__":

    question = "What should I do next?"

    state_context = """
Current step: balancing the forces
Held object: spring_scale
Previous event: attached masses
"""

    result = generate_answer_with_metrics(
        question,
        state_context
    )

    print("\nAI ANSWER:")
    print(result["answer"])
    print("Retrieval:", result["retrieval_ms"], "ms")
    print("LLM:", result["llm_ms"], "ms")
