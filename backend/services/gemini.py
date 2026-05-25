import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

MODEL = "llama-3.3-70b-versatile"  # Fast, free, 70B LLaMA — best for structured output


def analyze_resume(resume_text: str, jd_text: str) -> dict:
    """
    Analyzes a resume against a job description.
    Returns structured ATS analysis as a dict.
    """
    prompt = f"""You are an expert ATS (Applicant Tracking System) analyzer and professional career coach.

Analyze the provided resume against the job description and return a comprehensive, actionable analysis.

Return ONLY a valid JSON object with this EXACT structure (no extra text, no markdown):
{{
  "match_score": <integer 0-100, realistic and precise>,
  "matched_skills": ["skill1", "skill2"],
  "missing_skills": ["skill1", "skill2"],
  "strengths": ["specific strength 1", "specific strength 2", "specific strength 3"],
  "improvements": ["actionable improvement 1", "actionable improvement 2", "actionable improvement 3"],
  "summary": "2-3 sentence overall assessment mentioning the specific role",
  "interview_questions": [
    {{"question": "Question text here?", "tip": "Brief answering tip here."}},
    {{"question": "Question text here?", "tip": "Brief answering tip here."}}
  ],
  "elevator_pitch": "2-sentence professional pitch for this specific role.",
  "resume_text": "copy the full resume text here"
}}

Guidelines:
- match_score: 0-100 based on keyword overlap, experience level, skills alignment
- matched_skills: Only skills mentioned in BOTH resume AND job description
- missing_skills: Important skills from JD not in resume (max 8)
- strengths: 3-5 specific, evidence-based strengths for THIS role
- improvements: 3-5 concrete actionable suggestions
- interview_questions: 5-7 questions with brief answering tips
- elevator_pitch: Professional, confident, specific to this role
- resume_text: Copy the full resume text provided

=== RESUME ===
{resume_text}

=== JOB DESCRIPTION ===
{jd_text}
"""

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": "You are an expert career coach and ATS analyzer. Always respond with valid JSON only. No markdown, no code blocks, no extra text.",
            },
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.3,
        max_tokens=4096,
    )

    return json.loads(response.choices[0].message.content)


def generate_email(resume_text: str, jd_text: str, recruiter_name: str = "Hiring Manager") -> dict:
    """
    Generates a personalized cold email based on resume and job description.
    Returns dict with 'subject' and 'body'.
    """
    prompt = f"""Write a professional, personalized cold email for a job application.

Return ONLY a valid JSON object (no markdown, no extra text):
{{
  "subject": "<compelling subject line referencing the role and company>",
  "body": "<full email body text>"
}}

Email body requirements:
- Open with "Dear {recruiter_name},"
- 3 short paragraphs, 150-200 words total
- Paragraph 1: Genuine interest in this specific role and company (1-2 sentences)
- Paragraph 2: Highlight 2-3 most relevant skills and achievements from the resume (2-3 sentences)
- Paragraph 3: Clear call to action — request a brief conversation or interview (1-2 sentences)
- Close with "Best regards,\\n[Your Name]"
- Tone: Professional, enthusiastic, confident — NOT generic
- Reference the specific job title and company name from the JD

=== RESUME ===
{resume_text}

=== JOB DESCRIPTION ===
{jd_text}

Recruiter Name: {recruiter_name}
"""

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": "You are an expert career coach specializing in job application emails. Always respond with valid JSON only. No markdown, no code blocks.",
            },
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.5,
        max_tokens=1024,
    )

    return json.loads(response.choices[0].message.content)
