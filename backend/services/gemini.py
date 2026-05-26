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
    comp = company_name or "[Company]"
    title = job_title or "[Position]"

    prompt = f"""You are a professional career coach helping a job applicant write a cold email. 
Your goal is to write an email that feels like it was written by a real, confident human — warm, direct, and specific to this job.

Return ONLY a valid JSON object (no markdown, no extra text):
{{
  "subject": "<short, specific subject line — reference the role and company, no generic phrases>",
  "body": "<full email body — paragraphs separated by exactly two newlines \\n\\n>"
}}

--- STRICT RULES ---
1. NO generic openers like "I am writing to express my interest", "I hope this email finds you well", "I believe I would be a great fit", "passionate about".
2. NO placeholder text like [Company], [Your Name], [Position] in the final output.
3. The email must feel like a smart, confident person wrote it — not a bot.
4. Under 180 words total.
5. Extract the applicant's real name from the RESUME (usually at the top). If not found, use "Ashwin K N".

--- EMAIL STRUCTURE ---
Salutation: 
  - If recruiter name is given and not "Hiring Manager": "Dear {recruiter_name},"
  - Otherwise: "Dear Hiring Team,"

Paragraph 1 (2 sentences):
  - Open with genuine, direct interest in THIS specific role at {comp}.
  - Mention ONE specific thing from the JOB DESCRIPTION that makes this role appealing (e.g. the tech stack, the type of work, the company focus). Make it feel researched.

Paragraph 2 (2-3 sentences):  ← THIS IS THE MOST IMPORTANT PART
  - Read the JOB DESCRIPTION carefully. Identify 1-2 key skills or requirements the company is looking for.
  - Then look at the RESUME for concrete evidence that the applicant has those exact skills/experience.
  - Write something like: "I saw you're looking for [specific JD requirement] — I've [specific resume proof]."
  - This must directly connect WHAT THE JOB NEEDS to WHAT THE CANDIDATE HAS DONE. Not a generic resume summary.

Paragraph 3 (1 sentence):
  - Confident, simple CTA: "I'd love to connect and explore how I can contribute to the team."

Closing:
  Best regards,

  [Applicant's real name extracted from resume]

--- CONTEXT ---
Recruiter Name: "{recruiter_name}"
Company: "{comp}"
Role: "{title}"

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
                "content": "You are a professional email writer. Write cold emails that sound like a confident, real human — not a bot. Always respond with valid JSON only. No markdown, no code blocks.",
            },
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.7,
        max_tokens=1024,
    )

    return json.loads(response.choices[0].message.content)
