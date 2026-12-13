# InvestIQ AI — System Architecture & API Documentation

## 1. High-Level Architecture

- **Client SPA (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 + Recharts. Communicates with Firebase Auth/Firestore directly (governed by `firestore.rules`) and calls `/api/*` for server-side Gemini AI, scoring validation, sensitivity, and report synthesis.
- **Shared Pure Domain Engine (`src/lib/`)**: Shared deterministic TypeScript modules (`scoring.ts`, `comparison.ts`, `deduplication.ts`, `types.ts`) used by both the Express backend and React frontend, ensuring zero mathematical drift.
- **Express Backend (`server.ts` & `server/src/`)**:
  - `config/env.ts`: Environment & `firebase-applet-config.json` loader.
  - `middleware/auth.ts`: Verifies Firebase ID tokens via `firebase-admin/auth` (`verifyIdToken`) without exposing credentials.
  - `middleware/rateLimit.ts`: Express rate limiting (60 req/min general API, 15 req/min AI endpoints).
  - `services/geminiService.ts`: Server-only `@google/genai` client (`gemini-4-hydrogen`) with Google Search Grounding and structured JSON schema extraction.
  - `services/companyDiscoveryService.ts`: Two-step grounded discovery -> schema structuring -> deduplication -> deterministic ranking.
  - `services/reportService.ts`: Compiles 14-section institutional research dossiers.

## 2. API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns server readiness, active Gemini model, and Firebase status. |
| `POST` | `/api/research/create` | Validates investment preferences and initializes a research mandate. |
| `GET` | `/api/research/:id` | Retrieves an active server session project. |
| `POST` | `/api/research/discover` (`/:id/discover`) | Runs Google Search Grounded discovery + deduplication + ranking. |
| `POST` | `/api/company/:id/research` | Executes live search-grounded verification for a specific company. |
| `POST` | `/api/scoring/calculate` | Calculates deterministic weighted scores and rankings. |
| `POST` | `/api/comparison/create` | Generates top-two dimension comparison and narrative. |
| `POST` | `/api/analysis/sensitivity` | Computes baseline vs. adjusted rank deltas and stability metrics. |
| `POST` | `/api/assistant/chat` | Session-grounded Gemini research Q&A endpoint. |
| `POST` | `/api/reports/generate` | Generates a 14-section `ResearchReportDocument`. |

## 3. Mathematical Scoring Specification

```
Overall Score = Σ (Weight_i × Applied_Score_i)
```

Default Weights (`Σ Weight_i = 1.00`):
1. Market Attractiveness: `0.20`
2. Product Differentiation: `0.15`
3. Business Traction Evidence: `0.15`
4. Financial Transparency: `0.15`
5. Team and Leadership Evidence: `0.10`
6. Scalability: `0.10`
7. Risk Profile (inverse risk): `0.15`

Missing Data Policy:
- Criteria with `status === 'unavailable'` receive a neutral baseline (`50/100`) instead of `0/100`.
- Data Completeness % (`0–100`) and Confidence (`High`, `Medium`, `Low`) are reported separately.
