# InvestIQ AI

**Tagline:** Research Smarter. Evaluate Better.

InvestIQ AI is a Generative AI-powered private company research and investment decision-support platform. It helps investors and analysts discover private businesses, verify public evidence with traceable URLs, evaluate candidates using an explainable multi-criteria mathematical model, compare top contenders side by side, test sensitivity assumptions, and export structured 14-section research reports.

> **Disclaimer:** InvestIQ AI is a research and decision-support tool, not a registered investment advisor, broker-dealer, or investment execution platform.

---

## Problem Statement & Proposed Solution

Evaluating private companies is difficult because private businesses rarely publish complete, standardized financial statements. Analysts spend days sifting through fragmented websites, press releases, and directories while struggling to compare candidates consistently when key metrics are missing.

**InvestIQ AI** pairs server-side **Google Gemini** (`gemini-4-hydrogen`) with **Google Search Grounding** and a deterministic **Weighted Multi-Criteria Decision-Making (MCDM)** engine:
- Never fabricates companies, funding rounds, revenue, or headcount.
- Explicitly distinguishes **Verified Facts**, **Reported Claims**, and **AI Analysis**.
- Marks unavailable metrics as `"Not publicly disclosed"` and assigns a neutral 50/100 baseline while tracking **Data Completeness %** and **Confidence Level** separately.

---

## Core Features

1. **Overview Dashboard**: Live KPI metrics, 4 interactive Recharts visualizations (Company Scores, Industry Distribution, Risk Severity, Research Activity), recent projects, and top-ranked candidates.
2. **New Research Mandate Form**: Structured 4-section configuration (budget/currency USD/PKR/EUR/GBP, sector, country, stage, risk tolerance, horizon, business model, age bounds, exclusions).
3. **Search-Grounded Private Company Discovery**: Discovers up to 20 qualifying private companies with URL grounding, deduplication, and automatic ranking.
4. **7-Section Company Profiles**: Overview, Business Analysis, Market Analysis, Financial Transparency, 6-Dimension Risk Analysis, Traceable Evidence URLs, and AI Research Summary.
5. **Mathematical Scoring Engine**: Deterministic 7-criterion model with weight normalization, neutral missing-data baseline, and contribution breakdowns.
6. **Top-Two Company Comparison**: Side-by-side cards, RadarChart, BarChart, dimension delta matrix, and structured comparative summary.
7. **Sensitivity & What-If Analysis**: Real-time sliders + Scenario A–D presets showing rank stability and leader flips.
8. **AI Research Assistant**: Session-grounded Q&A panel citing active project data.
9. **14-Section Institutional Report Generator**: Exportable as structured JSON or Printable PDF.
10. **Firebase Auth & Cloud Firestore Persistence**: User-isolated projects, companies, scores, and reports protected by hardened Firestore security rules.

---

## Potential SDG Alignment

- **SDG 8 — Decent Work and Economic Growth**: Designed to reduce diligence friction for investors evaluating emerging private businesses and SMEs.
- **SDG 9 — Industry, Innovation and Infrastructure**: Designed to support transparent evaluation of technology, AI, healthcare, and software infrastructure innovators.

*(These represent intended alignment and potential impact, not claimed historical outcomes.)*

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts
- **Backend**: Node.js, Express, TypeScript (`tsx`), Express Rate Limit
- **Generative AI**: `@google/genai` (`gemini-4-hydrogen` with `googleSearch` grounding & structured JSON schema)
- **Database & Auth**: Firebase Authentication & Cloud Firestore (`firebase`, `firebase-admin` token verification)
- **Testing**: `node:test` + `tsx --test` + `@firebase/eslint-plugin-security-rules`

---

## Setup & Installation

```bash
npm install
```

Copy `.env.example` to `.env` (or configure secrets in Google AI Studio **Settings > Secrets**):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
GEMINI_MODEL="gemini-4-hydrogen"
APP_URL="http://localhost:3000"
```

### Run Development Server
```bash
npm run dev
```

### Run Tests & Checks
```bash
npm test
npm run lint
npx eslint firestore.rules
npm run build
```

### Production Start
```bash
npm run build
npm start
```

---

## Known Limitations

- Private companies frequently withhold revenue, valuation, and headcount figures; InvestIQ AI marks these as `"Not publicly disclosed"` and lowers confidence scores accordingly.
- Live AI discovery requires a valid `GEMINI_API_KEY` on the server; when omitted, a clearly labeled **Demonstration Mode** allows evaluating the full mathematical and UI workflow.
- Email/Password authentication requires enabling the Email/Password sign-in provider in Firebase Console (Google Sign-In works immediately after provisioning).

---

## Project Team

- **Bilal Iqbal** — Team Leader
- **Intezar Mehdi** — Team Member
- **Muhammad Saqlain** — Team Member
