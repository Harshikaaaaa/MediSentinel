# MediSentinel — Full Project Build Prompt

## Project Summary

Build **MediSentinel**, an AI-powered rural health monitoring and early disease outbreak detection system for India. It converts India's 900,000+ ASHA (community health) workers into a live, structured health-data sensor network, replacing the current paper-based IDSP reporting cycle (2–4 week detection lag) with automated outbreak detection in under 48 hours.

Target: 800M+ rural Indians with no existing early-warning system. Entire stack must run at **$0/month**, using only free tiers, open-source libraries, and no paid APIs.

This is a final-year CSE major project for a 4-person team on a 6-month timeline. Optimize for a system that is genuinely novel (combines epidemiological modeling + explainable ML + RAG-based field assistance, which no existing rural-health project does), technically defensible in a viva/demo, and fully working end-to-end — not just a UI mockup.

---

## Core Data Pipeline (existing scope — build first)

1. **Symptom Collection** — Web form (React) + Telegram bot, menu-driven input, in Hindi/Tamil/Telugu (i18next), no literacy or smartphone required for the Telegram path.
2. **Storage** — Supabase PostgreSQL 15 with Row-Level Security. No patient PII — only age group + gender + symptom + village + timestamp. Tables: `symptom_reports`, `villages`, `alerts`, `ml_predictions`.
3. **Rule Engine** — Deterministic alert: ≥5 same-symptom cases in one village within 7 days → alert fired in <48h.
4. **Geo Heatmap** — Leaflet.js, village-level color-coded risk visualization.
5. **ML Prediction** — scikit-learn Logistic Regression, per-village outbreak probability, model persisted with `joblib`.

## Advanced Features (differentiators — build second, in this priority order)

### 1. Explainable ML (SHAP)
- Add the `shap` library on top of the existing Logistic Regression model.
- For every village flagged, output a feature-attribution breakdown (e.g., "68% weight from fever+diarrhea co-occurrence, 22% from rainfall spike") shown to Doctor/Official roles alongside the raw probability score.
- Goal: no black-box outputs — every ML alert must be explainable in plain language, auto-translated into the local UI language.

### 2. Epidemic Modeling (SIR/SEIR)
- Implement a compartmental SIR or SEIR model per village cluster using `scipy`/`numpy`, running server-side in FastAPI.
- Estimate effective reproduction number (R₀) from recent case data and forecast case trajectory 1–2 weeks out.
- Seed initial parameters from publicly available IDSP historical disease rate data.
- Surface R₀ and the forecast curve on the heatmap detail view for flagged villages — this is the system's core epidemiological (not just statistical) claim.

### 3. RAG-Powered ASHA Field Assistant
- Build a retrieval-augmented generation assistant inside the Telegram bot so an ASHA worker can ask a free-text question (in Hindi/Tamil/Telugu) about a symptom combination and get a protocol-grounded answer — explicitly framed as protocol-matching guidance, not medical diagnosis.
- **Corpus**: public IDSP guidelines + WHO case-definition documents (small, curated corpus).
- **Vector store**: Supabase pgvector (already on Supabase — zero extra infra).
- **Embeddings**: `sentence-transformers` (open-source, runs free on Render's CPU tier).
- **Generation**: Groq free-tier API (Llama 3.1/3.3) for the live demo. Document a self-hosted fallback path (Llama 3.2 1B/3B or Phi-3-mini via `llama-cpp-python` on Render's free CPU tier) in the report as the production-grade, vendor-independent option.

### 4. Geographic Risk Propagation (lightweight, not a full GNN)
- Instead of a full graph neural network (too data/effort-heavy for this timeline), implement distance-weighted risk propagation: when a village is flagged, neighboring villages' risk scores are boosted via a simple decay function based on known geographic/market-route adjacency.
- Captures the "outbreaks spread along travel routes" insight at a fraction of the implementation cost of a GNN.

### 5. Voice Input (stretch goal — only if Tier 1 finishes early)
- Whisper (open-source, CPU-runnable for short clips) transcribes ASHA worker voice notes sent via Telegram into structured symptom data, for low-literacy users.

---

## Full Tech Stack (100% free tier)

**Frontend:** React 18 + Vite, Leaflet.js, i18next (Hindi/Tamil/Telugu), Tailwind CSS — hosted on Netlify free tier.

**Backend:** Python 3.11, FastAPI + Uvicorn, Pydantic — hosted on Render free tier.

**Bot:** python-telegram-bot v20+, 2G/basic-phone compatible.

**Database:** Supabase PostgreSQL 15 + Row-Level Security + Auth (JWT), 3 roles (ASHA / Doctor / Official) + pgvector for RAG.

**ML/AI:**
- scikit-learn Logistic Regression + `joblib` (outbreak prediction)
- `shap` (explainability)
- `scipy`/`numpy` (SIR/SEIR epidemic modeling)
- `sentence-transformers` (embeddings)
- Groq free-tier API — Llama 3.1/3.3 (RAG generation)
- Whisper (optional, voice transcription)

**External APIs:** Open-Meteo (weather, free, no key required), Telegram Bot API, Groq API (free tier, no card required).

**Hosting cost: $0/month** — Netlify (frontend) + Render (backend) + Supabase (DB/Auth/vector store) + Groq (LLM inference), all on free tiers.

---

## Constraints (non-negotiable)

- No patient PII stored — only age group + gender.
- No English required — full UI in Hindi, Tamil, Telugu.
- Works on 2G / basic phones via Telegram bot fallback — no smartphone or app install required for basic usage.
- All ML predictions must be explainable — no black-box outputs.
- Outbreak detection target: <48h (vs. 2–4 weeks current IDSP chain).
- Zero infrastructure cost, indefinitely, on free tiers only.

---

## Deliverables

1. Source code — GitHub repo (React frontend, FastAPI backend, Telegram bot, ML/epidemic modeling notebooks, RAG pipeline).
2. Live demo — Netlify + Render deployment with seeded demo data.
3. Demo video — 5-minute walkthrough: ASHA login → symptom log → heatmap update → alert fired → SHAP explanation → RAG assistant query → epidemic forecast.
4. Full IEEE-format project report — problem, literature survey, methodology, results, future scope.
5. README — setup guide, API docs, architecture diagram, deployment steps, environment variables.
6. Presentation slide deck covering all sections with visual architecture and timeline.

---

## Build Instructions for the AI Assistant

When implementing this project:
- Build the core data pipeline first and get it fully working end-to-end before adding any advanced feature.
- Add advanced features in the priority order listed above (SHAP → SIR/SEIR → RAG → risk propagation → voice, if time permits).
- At every step, verify the free-tier constraint is not violated by any added dependency, API, or hosting choice.
- Prioritize a smaller set of fully working, demo-ready features over a larger set of partially working ones — this is being evaluated in front of a live jury.
- Keep the entire system explainable: every automated decision (alert, ML score, RAG answer) must be traceable to a plain-language reason shown to the user.
