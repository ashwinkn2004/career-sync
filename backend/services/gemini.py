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


def generate_email(
    resume_text: str,
    jd_text: str,
    recruiter_name: str = "Hiring Manager",
    company_name: str = None,
    job_title: str = None,
    platform: str = None
) -> dict:
    """
    Generates a personalized cold email based on resume and job description.
    Returns dict with 'subject' and 'body'.
    """
    # Fallback extractions if none provided
    comp = company_name or "[Company]"
    title = job_title or "[Position]"
    plat = platform or "your job posting"

    prompt = f"""Write a short, highly professional, and personalized cold email for a job application.

Return ONLY a valid JSON object (no markdown, no extra text):
{{
  "subject": "<compelling, catchy, and professional subject line referencing the position and company>",
  "body": "<full email body text with clear double-newline formatting>"
}}

Details to use (CRITICAL: Do NOT use placeholders like '[Company]', '[Position]', '[Name]', or '[Your Name]'):
- Applicant Name: Extract the applicant's real name from the RESUME below (usually at the very beginning). If not found, use "Ashwin K N".
- Recruiter Name: "{recruiter_name}"
- Target Company: "{comp}"
- Target Position: "{title}"
- Platform Source: "{plat}"

Email structure and writing requirements (separate paragraphs with exactly two newlines '\\n\\n'):
1. Salutation: "Dear {recruiter_name}," (If recruiter name is empty or "Hiring Manager", use "Dear Hiring Team,")
2. Paragraph 1: Express interest in the {title} role at {comp} (source: {plat}). Keep it simple and direct. (2 sentences)
3. Paragraph 2: Highlight 1 or 2 specific projects, skills, or achievements from the resume that directly align with the job requirements (e.g. Flutter/Python, YOLOv11 object detection, APIs, etc.). Keep it concise. (2-3 sentences)
4. Paragraph 3: Request a brief conversation or interview. (1-2 sentences)
5. Closing: "Best regards,\\n\\n[Applicant Name]" (Replace [Applicant Name] with the actual name extracted from the resume).

Tone Guidelines:
- Keep the language simple, professional, and punchy.
- Avoid flowery, overly verbose, or generic AI-sounding phrases.
- The entire email body should be under 150 words.
- Absolutely NO bracketed placeholders in the final output.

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
                "content": "You are an expert career coach specializing in job application emails. Always respond with valid JSON only. No markdown, no code blocks.",
            },
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.5,
        max_tokens=1024,
    )

    return json.loads(response.choices[0].message.content)
