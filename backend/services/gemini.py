import json
import os
import re
from typing import Optional

# pyrefly: ignore [missing-import]
from dotenv import load_dotenv
# pyrefly: ignore [missing-import]
from groq import Groq

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

MODEL = "llama-3.3-70b-versatile"


def _parse_json_object(content: str) -> dict:
    """
    Parse a JSON object from model output, tolerating common formatting mistakes.
    """
    text = content.strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.IGNORECASE)

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("Model response did not contain a JSON object.")

    candidate = text[start : end + 1]
    while candidate.endswith("}"):
        try:
            return json.loads(candidate)
        except json.JSONDecodeError as exc:
            if "Extra data" not in exc.msg and "Expecting property name" not in exc.msg:
                break
            candidate = candidate[:-1].rstrip()

    return json.loads(text[start : end + 1])


def _clean_email_body(body: str) -> str:
    body = body.replace("\r\n", "\n").replace("\r", "\n")
    body = re.sub(r"[ \t]+", " ", body)
    body = re.sub(r"^((?:Hi|Dear) [^,\n]+),\s+", r"\1,\n\n", body)
    body = re.sub(r"\s+(Best regards|Best),\s*", r"\n\n\1,\n", body)
    body = re.sub(r" *\n *", "\n", body)
    body = re.sub(r"\n{3,}", "\n\n", body)

    paragraphs = [paragraph.strip() for paragraph in body.split("\n\n") if paragraph.strip()]
    return "\n\n".join(paragraphs)


def _normalize_email(email: dict) -> dict:
    return {
        "subject": str(email.get("subject", "")).strip(),
        "body": _clean_email_body(str(email.get("body", "")).strip()),
    }


def _parse_email_response(content: str) -> dict:
    try:
        return _normalize_email(_parse_json_object(content))
    except (json.JSONDecodeError, ValueError):
        pass

    subject_match = re.search(r'"subject"\s*:\s*"(?P<subject>(?:\\.|[^"\\])*)"', content, re.DOTALL)
    body_match = re.search(r'"body"\s*:\s*"(?P<body>.*)', content, re.DOTALL)

    if not subject_match or not body_match:
        raise ValueError("Model response did not contain email subject and body.")

    subject = json.loads(f'"{subject_match.group("subject")}"')
    body = body_match.group("body").strip()
    body = re.sub(r'"\s*}*\s*$', "", body).rstrip()
    body = re.sub(r"}+\s*$", "", body).rstrip()
    body = body.replace("\\n", "\n").replace('\\"', '"')

    return _normalize_email({"subject": subject, "body": body})


def _extract_applicant_name(resume_text: str) -> str:
    for line in resume_text.splitlines():
        candidate = line.strip()
        if not candidate:
            continue
        if len(candidate.split()) <= 5 and not any(char.isdigit() for char in candidate):
            return candidate

    return "Ashwin K N"


def _ensure_email_closing(body: str, applicant_name: str) -> str:
    if re.search(r"\n\nBest(?: regards)?,\n", body, flags=re.IGNORECASE):
        return body

    return f"{body.rstrip()}\n\nBest,\n{applicant_name}"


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

    return _parse_json_object(response.choices[0].message.content)


def generate_email(
    resume_text: str,
    jd_text: str,
    recruiter_name: str = "Hiring Manager",
    company_name: Optional[str] = None,
    job_title: Optional[str] = None,
    platform: Optional[str] = None,
) -> dict:
    """
    Generates a personalized cold email based on resume and job description.
    Returns dict with 'subject' and 'body'.
    """
    comp = company_name or "the company"
    title = job_title or "the role"

    prompt = f"""Write a polished cold email from a job applicant to a recruiter or hiring team.
This is NOT a cover letter, NOT an application essay, and NOT a role-interest paragraph. It should sound like a real person starting a professional conversation.

Return ONLY a valid JSON object (no markdown, no extra text):
{{
  "subject": "<short, natural subject line, 4-7 words>",
  "body": "<full cold email body, paragraphs separated by exactly one blank line using \\n\\n>"
}}

--- STRICT RULES ---
1. This must read like a COLD EMAIL, not a cover letter.
2. NO generic openers like "I am excited about", "I am writing to express my interest", "I hope this email finds you well", "I believe I would be a great fit", "passionate about".
3. NO long explanation of why the role is appealing.
4. NO phrase like "I'd love to connect and explore how I can contribute to the team."
5. NO placeholder text like [Company], [Your Name], [Position] in the final output.
6. Do not use "aligns with", "particularly because", "opportunity to", or "chance to".
7. Keep it between 75 and 115 words total.
8. Extract the applicant's real name from the RESUME. If not found, use "Ashwin K N".
9. If the recruiter name is unknown, use "Hi Hiring Team," not "Dear Hiring Team,"
10. Always include this closing:
  Best,

  [Applicant's real name]

--- COLD EMAIL STYLE ---
- Direct, warm, and specific.
- Mention the role/company once.
- Use one strong candidate proof point from the resume.
- If the resume proof is not an exact match for the JD requirement, do not force a fake connection. Just say what the applicant has built or done.
- End with a low-friction ask such as "Would you be open to a quick chat?" or "Would it be worth a quick conversation?"
- Do not over-sell. Do not summarize the whole resume.

--- EMAIL STRUCTURE ---
Salutation:
  - If recruiter name is given and not "Hiring Manager": "Hi {recruiter_name},"
  - Otherwise: "Hi Hiring Team,"

Paragraph 1 (1 sentence):
  - Say you came across the {title} opening at {comp} and wanted to reach out directly.

Paragraph 2 (1-2 sentences):
  - Give ONE concrete proof from the RESUME.
  - Prefer shipped work, internship work, projects, tech stack, debugging, collaboration, APIs, Firebase, Flutter, or Dart if present.
  - Do NOT write awkward sentences like "workflow analysis aligns with mobile app development."

Paragraph 3 (1 sentence):
  - Ask for a quick conversation or ask if they are open to reviewing the resume.

Closing:
  Best,

  [Applicant's real name extracted from resume]

--- AVOID THIS STYLE ---
"I'm excited about the role..."
"The chance to analyze workflows aligns with my interests..."
"I'd love to connect and explore how I can contribute..."
"I have developed and maintained X, and I have worked on Y, and I have also..."
"I noticed the role requires X, which aligns with my experience in unrelated Y..."

--- CONTEXT ---
Recruiter Name: "{recruiter_name}"
Company: "{comp}"
Role: "{title}"
Platform: "{platform or "Not provided"}"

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
                "content": "You write concise recruiter cold emails that sound like direct outreach, not cover letters. Always respond with valid JSON only. No markdown, no code blocks.",
            },
            {"role": "user", "content": prompt},
        ],
        temperature=0.35,
        max_tokens=800,
    )

    email = _parse_email_response(response.choices[0].message.content)
    email["body"] = _ensure_email_closing(email["body"], _extract_applicant_name(resume_text))
    return _normalize_email(email)
