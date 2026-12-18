# Lets the tests import main.py, rag_answer.py and index_lab_material.py from backend/,
# whichever folder pytest is started from.
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))
