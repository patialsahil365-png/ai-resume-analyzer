# AI Resume Analyzer

Paste a resume and a job description. The app asks an LLM (Google Gemini) to compare them and returns a **match score**, **missing keywords**, **strengths and gaps**, **ranked tips** and **bullet rewrites**.

Live site: https://sahil-patial.vercel.app

## Features
- Resume input by paste or PDF/TXT upload (PDFs are read in the browser with pdf.js)
- Job description input
- Match score out of 100 with a breakdown: skills, experience, keywords, education
- Matched and missing keywords, strengths, gaps, prioritised tips, before/after bullet rewrites
- Copy report, sample data button, error and loading states, responsive layout

## How it works
1. `public/` is the frontend (HTML, CSS, vanilla JS). It sends `{ resume, jobDescription }` to `/api/analyze`.
2. `api/analyze.js` is the backend (Vercel serverless function). It validates input, rate limits, and prompts Gemini with a system prompt plus a **JSON response schema**.
3. The backend **parses** the structured output (strips code fences, falls back to extracting `{...}`), clamps every number to 0-100 and **computes the final score itself**:
   `score = 0.4*skills + 0.3*experience + 0.2*keywords + 0.1*education`
4. The frontend renders the report as a score ring, bars, chips and lists (all text inserted with `textContent`, so model output can't inject HTML).

The API key lives only in a server environment variable and is never sent to the browser.

## Run locally
```bash
cp .env.example .env      # add your GEMINI_API_KEY (free key: https://aistudio.google.com/apikey)
npm run dev               # http://localhost:3000
npm test                  # offline tests with a mocked model
```

## Deploy on Vercel
1. Push this repo to GitHub (public).
2. Import it at vercel.com/new (no build command needed; output directory is `public`).
3. Add environment variable `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`), then redeploy.

## Project structure
```
api/analyze.js   backend: prompt, schema, parsing, scoring
public/          frontend: index.html, style.css, app.js
dev-server.js    local server (no dependencies)
test.js          offline tests
```
