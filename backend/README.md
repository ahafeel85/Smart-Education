# EduMind AI+ API

FastAPI service for authentication, AI tutoring and evaluation, analytics, roadmaps, and LMS features.

## Local setup

From the repository root:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Fill in the Supabase URL, Publishable key, Secret key, and at least one AI provider key in `backend/.env`. Install Tesseract OCR locally and set `TESSERACT_CMD` if it is not on PATH.

Apply all database migrations (`001` through `006`) in numeric order from `migrations/` to the Supabase project. Create the private `exam-submissions` Storage bucket before using exam uploads. Migration `005` enables the shared API rate limiter; migration `006` creates profiles for Google OAuth accounts.

Run the API from the `backend` directory:

```powershell
python -m uvicorn app.main:app --reload --port 8000
```

The API docs are at `http://127.0.0.1:8000/docs`. Run the automated suite with `python -m pytest`.

## Render deployment

The repository `render.yaml` defines the web service. Render installs Tesseract and Python requirements. Set every `sync: false` value in the Render dashboard; use the Cloudflare frontend origin for `FRONTEND_URL`. Keep all Supabase Secret/service-role and AI keys in Render only. See the root [deployment guide](../README.md).
