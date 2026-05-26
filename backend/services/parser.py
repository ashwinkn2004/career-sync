import io
# pyrefly: ignore [missing-import]
from pypdf import PdfReader
# pyrefly: ignore [missing-import]
from docx import Document


def extract_text(file_bytes: bytes, filename: str) -> str:
    """Extract plain text from PDF or DOCX resume file bytes."""
    name = filename.lower()

    if name.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(file_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()

    elif name.endswith(".docx"):
        doc = Document(io.BytesIO(file_bytes))
        paragraphs = [para.text for para in doc.paragraphs if para.text.strip()]
        return "\n".join(paragraphs).strip()

    else:
        raise ValueError(f"Unsupported file type: '{filename}'. Please upload a PDF or DOCX file.")
