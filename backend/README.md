# Lab guide backend

This is John Lee's RAG backend ([leejcode0/projectrag](https://github.com/leejcode0/projectrag)),
adapted so the web lab page can call it.

**RAG** (retrieval-augmented generation): the backend first finds the parts of the lab manual
and slides that match the question, then sends them, the lab state and the question to an
OpenAI model, which writes a short hint.

The page sends the same fields the Unity version sent (`UnityAskRequest`) to `POST /ask` and
gets back `answer`, `retrieval_ms` and `llm_ms`.

## What changed from John's version

- **CORS** (cross-origin resource sharing) is on, so a page on another address can call it.
  It also sends `Access-Control-Allow-Private-Network: true`, which Chrome wants when a public
  HTTPS page calls `http://127.0.0.1:8000`.
- The server starts without a key or an index. The model, the index and the OpenAI client load
  on first use.
- No index: `/ask` still answers, from the lab state only.
- No key, or OpenAI is down: `/ask` returns HTTP 503 with a short `detail`. The page then shows
  its own rule-based hint.
- `GET /health` says what is working.
- `index_lab_material.py` builds the index from the manual PDF and the slides. `read_pdf.py` is
  John's original and is not needed.
- The model name comes from `OPENAI_MODEL` in `.env` (default `gpt-6-luna`).

## Set up and run (Windows PowerShell)

Needs Python 3.10 or newer. Run these in the repo folder:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Code review:
- `py -m venv .venv` makes a **virtual environment**: a private Python folder for this project.
- `Activate.ps1` makes `python` and `pip` use that folder. If PowerShell says scripts are
  disabled, run `Set-ExecutionPolicy -Scope Process Bypass` first (it lasts for this window only).
- `pip install` is large the first time (it brings PyTorch for the embedding model).

Then add your key and the lab material:

```powershell
Copy-Item .env.example .env
notepad .env
mkdir data
```

Code review:
- In `.env`, put your key after `OPENAI_API_KEY=`. `.env` is in `.gitignore`, so it is never committed.
- Copy the lab manual PDF and/or the slides (`.pptx` or `.ppsx`) into `data/`.
  `data/` is also ignored by git.

Build the index, then start the server:

```powershell
python index_lab_material.py
uvicorn main:app --host 127.0.0.1 --port 8000
```

Code review:
- The **index** is a small search database (ChromaDB, in `chroma_db/`). Each piece of text
  ("chunk", 800 characters) is stored with an **embedding**: a list of numbers that stands for its
  meaning, so similar questions find it.
- The first run downloads the embedding model (`all-MiniLM-L6-v2`), so it needs internet.
- From the manual it reads pages 51 to 54. From the slides it reads the text of every slide and
  skips slides with less than 40 characters.
- If you rebuild the index while the server runs, restart the server.
- Next time, `.\start-backend.ps1` does the activate and `uvicorn` steps for you.

Open http://127.0.0.1:8000/health. You should see something like:

```json
{"status": "ok", "chunks": 22, "model": "gpt-6-luna", "has_key": true, "index_error": null}
```

- `chunks` is the number of stored text pieces. The Ex 5 slides alone give 22; the manual adds more.
- `chunks: null` with an `index_error`: run `python index_lab_material.py`.
- `has_key: false`: put the key in `backend/.env` and restart the server.

## Using John's ready-made index instead

If John gave you his `chroma_db` folder, you can skip `python index_lab_material.py`:

```text
backend/
  .env            <- OPENAI_API_KEY=sk-... (one line; OPENAI_MODEL= optional)
  chroma_db/      <- John's chroma_db folder, as is (it holds chroma.sqlite3 and one folder per index part)
  data/           <- John's data folder (the manual PDF), only needed to rebuild the index
```

Code review:
- The folder must be named `chroma_db` and sit directly in `backend/`, next to `main.py`.
- His index uses the same collection name (`physics_lab5`) and the same embedding model
  (`all-MiniLM-L6-v2`), so this code reads it as is.
- If `/health` shows an `index_error` such as a version mismatch, his index was made with another
  ChromaDB version. Rebuild it from `data/` with `python index_lab_material.py` (it replaces `chroma_db/`).
- All three are in `.gitignore`. Check with `git status` that none of them shows up before you commit.

## Using it from the lab page

- `npm run dev` or `npm run preview`: the page asks `/rag/ask` on its own address and Vite passes it
  to http://127.0.0.1:8000. No CORS or browser prompt. This is the safest setup for a demo.
- GitHub Pages: the page calls http://127.0.0.1:8000 directly. Chrome may ask once to let the page
  reach devices on your local network. Click Allow.
- Another address: add `?backend=http://HOST:PORT` to the page address. The page remembers it.
- The help box shows **AI assistant on** or **off**. Hover over it for the reason.

## Tests

The tests stub the model, the index and OpenAI, so they need only small packages:

```powershell
pip install fastapi httpx pytest pydantic python-dotenv
python -m pytest -q backend/tests
```

Code review:
- Run it from the repo folder (or `python -m pytest -q` inside `backend/`).
- It sends all 48 setups in `eval/test_set.jsonl` to `/ask`, checks CORS, `/health`, the 503
  reply, and the slide reader.

## Files

| File | What it does |
|---|---|
| `main.py` | The web server: `/ask`, `/health`, CORS. Builds the lab-state text (John's `build_context`). |
| `rag_answer.py` | Finds matching text in the index and asks the OpenAI model. John's prompt. |
| `schemas.py` | The request and reply fields. John's, unchanged. |
| `index_lab_material.py` | Builds the index from `data/`. |
| `read_pdf.py` | John's original PDF indexer. Kept for reference. |
| `start-backend.ps1` | Activates `.venv` and starts the server. |
| `eval/test_set.jsonl` | 48 test setups from the Unity project. |
| `eval/answers.json` | Expected fixes, for scoring only. Never send it to the model. |
| `eval/sample_unity_requests.json` | John's sample request. |
