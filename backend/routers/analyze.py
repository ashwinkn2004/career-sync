from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from services.parser import extract_text
from services.gemini import analyze_resume

router = APIRouter(prefix="/analyze", tags=["Analyze"])


@router.post("")
async def analyze(
    resume: UploadFile = File(..., description="Resume file — PDF or DOCX"),
    job_description: str = Form(..., description="Full job description text scraped from job board"),
):
    """
    Accepts a resume file and job description text.
    Returns a detailed ATS analysis with match score, skills, strengths,
    improvements, interview questions, and an elevator pitch.
    """
    if not resume.filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported.")

    if not job_description.strip():
        raise HTTPException(status_code=400, detail="Job description cannot be empty.")

    try:
        file_bytes = await resume.read()
        resume_text = extract_text(file_bytes, resume.filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse resume: {str(e)}")

    if not resume_text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from resume. Please ensure it is not a scanned image.")

    try:
        result = analyze_resume(resume_text, job_description)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {str(e)}")

    return result
