# pyrefly: ignore [missing-import]
from fastapi import FastAPI
# pyrefly: ignore [missing-import]
from fastapi.middleware.cors import CORSMiddleware
from routers import analyze, email

app = FastAPI(
    title="CareerSync API",
    description="AI-powered resume analysis and cold email generation for CareerSync Chrome Extension",
    version="1.0.0"
)

# Allow requests from Chrome extension and local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router)
app.include_router(email.router)


@app.get("/")
def health_check():
    return {"status": "CareerSync API is live 🚀", "version": "1.0.0"}
