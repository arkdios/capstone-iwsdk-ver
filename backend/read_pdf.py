from pathlib import Path
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
import chromadb

#read pdf
data_folder = Path("data")
pdf_files = list(data_folder.glob("*.pdf"))
pdf_path = pdf_files[0]

reader = PdfReader(pdf_path)

START_PAGE = 51
END_PAGE = 54

lab_text = ""

for page_number in range(START_PAGE, END_PAGE + 1):
    page = reader.pages[page_number - 1]
    text = page.extract_text()

    lab_text += f"\n--- PAGE {page_number} ---\n"
    lab_text += text or ""

print(lab_text)

#chunking
CHUNK_SIZE = 800
OVERLAP = 150

chunks = []

start = 0

while start < len(lab_text):
    end = start + CHUNK_SIZE

    chunk = lab_text[start:end]
    chunks.append(chunk)

    start += CHUNK_SIZE - OVERLAP

print(f"Total chunks: {len(chunks)}")

for i, chunk in enumerate(chunks, start=1):
    print(f"\n--- CHUNK {i} ---")
    print(chunk)

model = SentenceTransformer("all-MiniLM-L6-v2")

embeddings = model.encode(
    chunks,
    normalize_embeddings=True
)

print("Number of chunks:", len(chunks))
print("Embedding shape:", embeddings.shape)

client = chromadb.PersistentClient(path="chroma_db")

collection = client.get_or_create_collection(
    name="physics_lab5"
)

for i, chunk in enumerate(chunks):
    collection.upsert(
        ids=[f"chunk_{i}"],
        documents=[chunk],
        embeddings=[embeddings[i].tolist()],
        metadatas=[{
            "lab_id": "lab_5",
            "source": "physics_lab_manual"
        }]
    )

print("Chunks stored in ChromaDB:", collection.count())


# retrieval test
question = "What should I do in this experiment?"

question_embedding = model.encode(
    question,
    normalize_embeddings=True
)

scores = embeddings @ question_embedding

top_k = 3
top_indices = scores.argsort()[-top_k:][::-1]

print("\nQuestion:", question)

for rank, index in enumerate(top_indices, start=1):
    print(f"\n--- RESULT {rank} ---")
    print(f"Chunk: {index + 1}")
    print(f"Similarity: {scores[index]:.3f}")
    print(chunks[index])
