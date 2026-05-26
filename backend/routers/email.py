# pyrefly: ignore [missing-import]
from fastapi import APIRouter, HTTPException
# pyrefly: ignore [missing-import]
from pydantic import BaseModel
from typing import Optional
from services.gemini import generate_email

router = APIRouter(prefix="/generate-email", tags=["Email"])


class EmailRequest(BaseModel):
    resume_text: str
    job_description: str
    recruiter_name: str = "Hiring Manager"
    company_name: Optional[str] = None
    job_title: Optional[str] = None
    platform: Optional[str] = None


@router.post("")
async def generate_cold_email(request: EmailRequest):
    """
    Generates a personalized cold email based on resume text and job description.
    Returns subject line and full email body.
    """
    if not request.resume_text.strip():
        raise HTTPException(status_code=400, detail="Resume text cannot be empty.")

    if not request.job_description.strip():
        raise HTTPException(status_code=400, detail="Job description cannot be empty.")

    try:
        result = generate_email(
            resume_text=request.resume_text,
            jd_text=request.job_description,
            recruiter_name=request.recruiter_name or "Hiring Manager",
            company_name=request.company_name,
            job_title=request.job_title,
            platform=request.platform,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Email generation failed: {str(e)}")

    return result
