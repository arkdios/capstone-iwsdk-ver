# Builds the search index (Chroma collection "physics_lab5" in chroma_db/) from the files in data/.
# It replaces running read_pdf.py by hand. read_pdf.py stays as John's original.
#
# Sources, both optional:
#   1. The first *.pdf: the lab manual, pages 51 to 54. Chunk ids chunk_<n>, as read_pdf.py does.
#   2. Every *.pptx or *.ppsx: the lab slides. Chunk ids slides_<n>, source "lab_slides".
# Slides are read with zipfile only: a .pptx/.ppsx file is a zip of XML files.
#
# Run from anywhere:  python index_lab_material.py
# Exit code 1 only when nothing was found to index.

import re
import sys
import zipfile
import xml.etree.ElementTree as ElementTree
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
DATA_DIR = BACKEND_DIR / "data"
CHROMA_PATH = BACKEND_DIR / "chroma_db"
COLLECTION_NAME = "physics_lab5"
EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"
LAB_ID = "lab_5"

# Lab 5 is on these pages of the manual PDF (same as read_pdf.py).
START_PAGE = 51
END_PAGE = 54

# Chunk = one piece of text that gets its own embedding. Same sizes as read_pdf.py.
CHUNK_SIZE = 800
OVERLAP = 150

# Slides with less text than this (title or picture slides) are skipped.
MIN_SLIDE_CHARS = 40

# Text in slides lives in DrawingML tags: <a:p> is a paragraph, <a:t> is a run of text.
DRAWING_NS = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
SLIDE_FILE = re.compile(r"ppt/slides/slide(\d+)\.xml")


def chunk_text(text):
    """Cut text into CHUNK_SIZE pieces that overlap by OVERLAP characters (read_pdf.py's loop)."""
    chunks = []
    start = 0
    while start < len(text):
        chunks.append(text[start:start + CHUNK_SIZE])
        start += CHUNK_SIZE - OVERLAP
    return chunks


def read_manual_text(pdf_path):
    """Return the text of pages START_PAGE..END_PAGE, with a page marker before each page."""
    from pypdf import PdfReader

    reader = PdfReader(pdf_path)
    last_page = min(END_PAGE, len(reader.pages))
    if last_page < END_PAGE:
        print(f"  Warning: {pdf_path.name} has {len(reader.pages)} pages, "
              f"expected the lab on pages {START_PAGE}-{END_PAGE}.")

    lab_text = ""
    for page_number in range(START_PAGE, last_page + 1):
        text = reader.pages[page_number - 1].extract_text()
        lab_text += f"\n--- PAGE {page_number} ---\n"
        lab_text += text or ""
    return lab_text


def read_slide_lines(slide_xml):
    """Return one line per paragraph (<a:p>) of one slide's XML, empty lines dropped.

    A line break inside a paragraph (<a:br>) becomes a space, so words do not stick together.
    """
    root = ElementTree.fromstring(slide_xml)
    lines = []
    for paragraph in root.iter(f"{DRAWING_NS}p"):
        pieces = []
        for element in paragraph.iter():
            if element.tag == f"{DRAWING_NS}t":
                pieces.append(element.text or "")
            elif element.tag == f"{DRAWING_NS}br":
                pieces.append(" ")
        line = " ".join("".join(pieces).split())
        if line:
            lines.append(line)
    return lines


def read_slides_text(slides_path):
    """Return (text, kept, skipped) for one .pptx/.ppsx file.

    Slides are read in numeric order (slide2 before slide10). Each kept slide gets a marker line.
    """
    with zipfile.ZipFile(slides_path) as archive:
        numbered = []
        for name in archive.namelist():
            match = SLIDE_FILE.fullmatch(name)
            if match:
                numbered.append((int(match.group(1)), name))
        numbered.sort()

        parts = []
        skipped = 0
        for number, name in numbered:
            slide_text = "\n".join(read_slide_lines(archive.read(name)))
            if len(slide_text) < MIN_SLIDE_CHARS:
                skipped += 1
                continue
            parts.append(f"\n--- SLIDE {number} ---\n{slide_text}")
    return "".join(parts), len(parts), skipped


def collect_manual_records(data_dir):
    """Chunks from the first PDF in data_dir, as (id, text, metadata) records."""
    pdf_files = sorted(data_dir.glob("*.pdf"))
    if not pdf_files:
        print("Manual PDF: none found in data/")
        return []

    pdf_path = pdf_files[0]
    chunks = chunk_text(read_manual_text(pdf_path))
    print(f"Manual PDF: {pdf_path.name}, pages {START_PAGE}-{END_PAGE}, {len(chunks)} chunks")
    metadata = {"lab_id": LAB_ID, "source": "physics_lab_manual"}
    return [(f"chunk_{i}", chunk, metadata) for i, chunk in enumerate(chunks)]


def collect_slide_records(data_dir):
    """Chunks from every .pptx/.ppsx in data_dir. Ids count up across all slide files."""
    slide_files = sorted([*data_dir.glob("*.pptx"), *data_dir.glob("*.ppsx")])
    if not slide_files:
        print("Slides: none found in data/")
        return []

    records = []
    metadata = {"lab_id": LAB_ID, "source": "lab_slides"}
    for slides_path in slide_files:
        try:
            text, kept, skipped = read_slides_text(slides_path)
        except (zipfile.BadZipFile, ElementTree.ParseError) as error:
            # For example the "~$name.pptx" lock file PowerPoint leaves while a deck is open.
            print(f"Slides: skipped {slides_path.name} (not a readable slide file: {error})")
            continue
        chunks = chunk_text(text)
        print(f"Slides: {slides_path.name}, {kept} slides kept, {skipped} short slides skipped, "
              f"{len(chunks)} chunks")
        for chunk in chunks:
            records.append((f"slides_{len(records)}", chunk, metadata))
    return records


def store_records(records):
    """Embed every chunk and write a fresh collection (the old one is deleted first)."""
    import chromadb
    from sentence_transformers import SentenceTransformer

    ids = [record[0] for record in records]
    documents = [record[1] for record in records]
    metadatas = [record[2] for record in records]

    model = SentenceTransformer(EMBEDDING_MODEL_NAME)
    embeddings = model.encode(documents, normalize_embeddings=True)

    client = chromadb.PersistentClient(path=str(CHROMA_PATH))
    try:
        # Start clean, so chunks from removed files do not stay in the index.
        client.delete_collection(name=COLLECTION_NAME)
    except Exception:
        pass  # No old collection yet.
    collection = client.create_collection(name=COLLECTION_NAME)
    collection.add(
        ids=ids,
        documents=documents,
        embeddings=[embedding.tolist() for embedding in embeddings],
        metadatas=metadatas,
    )
    return collection.count()


def main():
    print(f"Reading lab material from {DATA_DIR}")
    records = []
    if DATA_DIR.is_dir():
        records = collect_manual_records(DATA_DIR) + collect_slide_records(DATA_DIR)
    else:
        print("data/ folder not found.")

    if not records:
        print("Nothing to index. Put the lab manual PDF and/or the slides (.pptx or .ppsx) in data/.")
        return 1

    count = store_records(records)
    print(f"Stored {count} chunks in {CHROMA_PATH.name}/ (collection {COLLECTION_NAME}).")
    print("Restart the server if it is running, so it opens the new index.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
