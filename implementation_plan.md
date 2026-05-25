# CareerSync — Chrome Extension Implementation Plan

## Overview

**CareerSync** is a premium Chrome Extension that supercharges your job hunt. It auto-scrapes job descriptions from **5 major job boards**, lets you upload your resume, and delivers an AI-powered ATS match report, cold email generator, interview prep questions, and a one-click Gmail redirect — all inside a stunning React-powered popup.

---

## ✨ Final Feature List

### Core Features
| Feature | Description |
|---|---|
| 🔍 **Multi-Board Scraper** | Auto-reads Job Title, Company, Location, Full Description from the active job page |
| 📄 **Resume Upload** | Upload PDF/DOCX once; cached in `chrome.storage.local` |
| 📊 **ATS Match Analysis** | AI report: match %, matched skills, missing skills, strengths, improvement tips |
| ✉️ **Cold Email Generator** | Personalized cold email from resume + JD details |
| 📬 **Gmail Redirect** | One-click opens Gmail compose with subject + body pre-filled |

### Additional Features (All Included)
| Feature | Description |
|---|---|
| 🏆 **ATS Score Badge** | Colored score badge on the extension icon (green/yellow/red) |
| 🎯 **Interview Prep Q&A** | 5–7 likely interview questions generated from the JD |
| 💡 **Elevator Pitch** | A 2-sentence networking pitch generated from resume + JD |
| 📌 **Keyword Highlighter** | Highlights missing keywords directly on the job page |
| 💾 **Application Tracker** | History tab saves all analyzed jobs locally |

### Supported Job Platforms
| Platform | Region |
|---|---|
| ✅ **LinkedIn** | Global |
| ✅ **Indeed** | Global |
| ✅ **Naukri.com** | India #1 |
| ✅ **Internshala** | India (Freshers & Interns) |
| ✅ **Wellfound (AngelList)** | Global (Startups & Tech) |

---

## User Review Required

> [!IMPORTANT]
> **Gemini API Key**: The backend uses Google Gemini AI. You need a `GEMINI_API_KEY` stored in `e:\Projects\ResumeIQ\backend\.env`. Get a free key at [aistudio.google.com](https://aistudio.google.com).

> [!IMPORTANT]
> **Flask → FastAPI Migration**: Your current `app.py` uses Flask but `requirements.txt` already has FastAPI. The `app.py` will be rewritten to FastAPI. `model.py` and `db.py` are untouched.

> [!WARNING]
> **Local Dev Only (for now)**: The extension calls `http://localhost:8000`. To share or publish it, you'd need to host the backend (Railway, Render, etc.) and update the extension's host permissions in `manifest.json`.

---

## Open Questions

> [!IMPORTANT]
> **Do you have a Gemini API key?** If yes, I'll wire it up in `.env`. If not, get one free at [AI Studio](https://aistudio.google.com) — takes 2 minutes.

---

## Project Structure

### Backend (inside existing ResumeIQ)
```
e:\Projects\ResumeIQ\backend\
├── app.py                  ← MODIFY: Flask → FastAPI, CORS, routers registered
├── model.py                ← UNCHANGED ✅
├── db.py                   ← UNCHANGED ✅
├── requirements.txt        ← MODIFY: minor additions
├── .env                    ← NEW: GEMINI_API_KEY
├── routers/
│   ├── analyze.py          ← NEW: POST /analyze
│   └── email.py            ← NEW: POST /generate-email
└── services/
    ├── parser.py           ← NEW: PDF/DOCX text extractor
    └── gemini.py           ← NEW: Gemini AI prompt logic
```

### Extension (new project)
```
e:\Projects\CareerSync\
└── extension/
    ├── manifest.json           ← Chrome MV3 config
    ├── public/
    │   └── icons/              ← 16, 32, 48, 128px icons
    ├── src/
    │   ├── main.jsx            ← React entry point
    │   ├── App.jsx             ← Tab router (Analyze / Email / History)
    │   ├── components/
    │   │   ├── Header.jsx      ← Logo + platform badge
    │   │   ├── JobCard.jsx     ← Scraped JD display
    │   │   ├── ResumeUpload.jsx
    │   │   ├── ScoreRing.jsx   ← Animated ATS score circle
    │   │   ├── SkillTags.jsx   ← Green (matched) / Red (missing) tags
    │   │   ├── AnalysisReport.jsx
    │   │   ├── EmailPanel.jsx  ← Generated email + Gmail button
    │   │   ├── InterviewPrep.jsx
    │   │   └── HistoryTab.jsx
    │   ├── hooks/
    │   │   ├── useJobData.js   ← Reads scraped JD from content script
    │   │   └── useAnalysis.js  ← Handles API calls + loading states
    │   ├── utils/
    │   │   └── gmail.js        ← Builds Gmail compose URL
    │   └── index.css           ← Global dark theme design system
    ├── content/
    │   └── content.js          ← Vanilla JS: scraper for all 5 platforms
    ├── background/
    │   └── service_worker.js   ← Vanilla JS: message routing
    ├── vite.config.js
    └── package.json
```

---

## Proposed Changes

### 1. Backend — `e:\Projects\ResumeIQ\backend\`

#### [MODIFY] app.py
- Replace Flask with FastAPI
- Add `CORSMiddleware` (allow extension origin + localhost)
- Register `/analyze` and `/generate-email` routers
- Keep root health check route

#### [NEW] .env
```
GEMINI_API_KEY=your_key_here
```

#### [NEW] services/gemini.py
- Initialize Gemini `GenerativeModel`
- `analyze_resume(resume_text, jd_text)` → returns structured JSON
- `generate_email(resume_text, jd_text, recruiter_name)` → returns subject + body
- `generate_interview_questions(jd_text)` → returns list of Q&As
- `generate_elevator_pitch(resume_text, jd_text)` → returns 2-sentence pitch

#### [NEW] services/parser.py
- `extract_text(file_bytes: bytes, filename: str) -> str`
- Supports `.pdf` via `pypdf` and `.docx` via `python-docx`

#### [NEW] routers/analyze.py
- `POST /analyze`
- Accepts: `resume` (file upload) + `job_description` (string) in `multipart/form-data`
- Returns:
```json
{
  "match_score": 78,
  "matched_skills": ["Python", "REST APIs"],
  "missing_skills": ["Docker", "Kubernetes"],
  "strengths": ["Strong backend experience", "..."],
  "improvements": ["Add cloud certifications", "..."],
  "summary": "You're a strong candidate but...",
  "interview_questions": ["Tell me about...", "..."],
  "elevator_pitch": "I'm a backend engineer..."
}
```

#### [NEW] routers/email.py
- `POST /generate-email`
- Accepts: `resume_text` + `job_description` + optional `recruiter_name`
- Returns:
```json
{
  "subject": "Application for Senior Backend Engineer — [Company]",
  "body": "Hi [Name], ..."
}
```

#### [MODIFY] requirements.txt
- Ensure these are present: `fastapi`, `uvicorn`, `google-generativeai`, `pypdf`, `python-docx`, `python-multipart`, `python-dotenv`
- Remove `flask` (not needed)

---

### 2. Chrome Extension — `e:\Projects\CareerSync\extension\`

#### [NEW] manifest.json (MV3)
```json
{
  "manifest_version": 3,
  "name": "CareerSync",
  "version": "1.0.0",
  "permissions": ["activeTab", "scripting", "storage", "tabs"],
  "host_permissions": [
    "https://www.linkedin.com/*",
    "https://www.indeed.com/*",
    "https://www.naukri.com/*",
    "https://internshala.com/*",
    "https://wellfound.com/*",
    "http://localhost:8000/*"
  ],
  "action": { "default_popup": "index.html" },
  "background": { "service_worker": "background/service_worker.js" },
  "content_scripts": [{
    "matches": ["*://www.linkedin.com/jobs/*", "*://www.indeed.com/viewjob*", "*://www.naukri.com/*", "*://internshala.com/internship/*", "*://internshala.com/jobs/*", "*://wellfound.com/jobs/*"],
    "js": ["content/content.js"],
    "run_at": "document_idle"
  }]
}
```

#### [NEW] content/content.js (Vanilla JS)
- Detects current platform by `window.location.hostname`
- Platform-specific CSS selector maps:
  - **LinkedIn**: `.job-details-jobs-unified-top-card__job-title`, `.job-details-jobs-unified-top-card__company-name`, `.jobs-description__content`
  - **Indeed**: `h1[data-testid="jobsearch-JobInfoHeader-title"]`, `.jobsearch-InlineCompanyRating`, `#jobDescriptionText`
  - **Naukri**: `.jd-header-title`, `.comp-name`, `.job-desc`
  - **Internshala**: `.profile-title`, `.company-name`, `.internship-detail`
  - **Wellfound**: `h1`, `.company-name`, `.job-description`
- Returns `{ platform, title, company, location, description }` on message request

#### [NEW] background/service_worker.js (Vanilla JS)
- Listens for `GET_JOB_DATA` message from popup
- Queries active tab, injects content script if needed
- Relays scraped data back to popup

#### [NEW] src/ — React + Vite App

**App.jsx** — 3-tab layout:
- `Analyze` tab → JobCard + ResumeUpload + ScoreRing + SkillTags + AnalysisReport + InterviewPrep
- `Email` tab → EmailPanel with editable textarea + "Open in Gmail" button
- `History` tab → HistoryTab showing past analyzed jobs from `chrome.storage.local`

**Key Components**:
- `ScoreRing.jsx` — SVG circular progress ring, animated, color changes: 🔴 <50%, 🟡 50–75%, 🟢 >75%
- `SkillTags.jsx` — Green pill tags for matched, red for missing
- `EmailPanel.jsx` — Editable textarea, copy button, Gmail compose redirect
- `HistoryTab.jsx` — Card list of past jobs with score badge

**utils/gmail.js**:
```js
export const openGmail = (subject, body) => {
  const url = `https://mail.google.com/mail/?view=cm&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  chrome.tabs.create({ url });
};
```

---

## UI Design System

| Token | Value |
|---|---|
| Background | `#0A0E1A` (deep space dark) |
| Surface | `#131929` (card background) |
| Primary | `#6C63FF` (electric indigo) |
| Accent | `#00D4FF` (neon cyan) |
| Success | `#00E676` (matched skills) |
| Danger | `#FF5252` (missing skills) |
| Warning | `#FFD600` (medium score) |
| Text Primary | `#E8EAED` |
| Text Secondary | `#8B9BC8` |
| Font Heading | `Outfit` (Google Fonts) |
| Font Body | `Inter` (Google Fonts) |

**Animation**: Framer Motion for tab transitions, score ring animation, loading skeletons

---

## Build & Run

### Backend
```bash
cd e:\Projects\ResumeIQ\backend
# Add GEMINI_API_KEY to .env
uvicorn app:app --reload --port 8000
```

### Extension
```bash
cd e:\Projects\CareerSync\extension
npm install
npm run build        # generates dist/
# Load dist/ in chrome://extensions → Load Unpacked
```

---

## Verification Plan

### Backend
1. `GET /` → `{"status": "CareerSync API live"}`
2. `POST /analyze` with a sample resume + JD → valid JSON with all fields
3. `POST /generate-email` → valid subject + body

### Extension
1. Load `dist/` in Chrome Developer Mode
2. Open a LinkedIn job page → click extension → JD auto-populates
3. Upload a PDF resume → click Analyze → ATS report renders with score ring
4. Switch to Email tab → cold email is generated
5. Click "Open in Gmail" → Gmail compose opens with pre-filled subject + body
6. Check History tab → analyzed job is saved
7. Repeat for Naukri and Internshala pages
