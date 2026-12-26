# OMG Agent — Dream Job Agent (Commercial BYOK Web App)

> **Live Demo (GitHub Pages):** https://bobtech-iit.github.io/dreamjobagent/

**OMG Agent** is a 100% local-first workflow automation Web App sold at a **₹999/- one-time lifetime license** (software access only). All AI generation features run strictly from the buyer's browser using their own API key (**BYOK**) — including generous zero-cost free tiers from Google AI Studio, Groq Cloud, OpenRouter `:free`, and local Ollama/LM Studio. **No AI credits are included.**

## Architecture (Zero Server-Side AI Compute)

```mermaid
flowchart LR
  subgraph Browser["User Browser (React 19 + Vite + IndexedDB)"]
    UI["5 Core Workspaces + 6 Legal Surfaces"]
    Vault["AES-GCM Key Vault + Dexie IndexedDB"]
    Router["BYOK AI Adapter Router + 429 Queue"]
    Sync["SheetJS 14-Column .xlsx / .csv Sync"]
  end
  Router -->|"Direct HTTPS (Zero Key Storage)"| AI["Gemini / Groq / OpenRouter / Ollama / OpenAI / Claude / DeepSeek"]
  UI -->|"Verify License Only"| Worker["Cloudflare Worker Webhook API (Razorpay/Gumroad/Topmate/Cosmofeed/Lemon Squeezy)"]
```

## Key Features Built in 4 Scrum-Gated Parts
1. **Part 1 — Architecture, Design System & Legal Vault:** High-contrast Light Mode (`#0f2a4a` Navy, `#0d9488` Teal, `#f8fafc` Canvas) + Dark Mode toggle, IndexedDB (`Dexie.js`), AES-GCM Key Vault, CSP hardening, and all **6 mandatory BYOK legal surfaces** (Pre-Checkout Consent Gate, First-Run Onboarding Modal, Persistent Global Footer, About, DPDP Act 2023 Privacy Policy + Wipe All Data, Terms/Refund Policy).
2. **Part 2 — Open Plug-and-Play BYOK AI Router (Dec 2026 Lineup):** Unified `AIProviderAdapter` with live `listModels()` discovery, Manual Model ID Override, Google AI Studio (`gemini-helium`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemma-4-27b-it`, `gemini-carbon`, `gemini-neon`), Groq Cloud, OpenRouter (`:free` filter), Ollama/LM Studio, OpenAI, Claude (optional CORS proxy), DeepSeek, Custom OpenAI-Compatible endpoints, HTTP 429 exponential backoff queue, `<90s` Free API Quick-Start Drawer, Local CV Vault, and optional self-hosted Gmail Apps Script Bridge.
3. **Part 3 — Core Modules & Standardized 14-Column Excel CRM:** Command Center Dashboard (Chart.js Doughnut & Bar charts), Universal Ingest & Run Engine (JD / ATS URL / Bulk CSV/XLSX), LinkedIn Outreach CRM (Nifty 500 + Global MNCs + Manual Typing, official search launchers, desktop sticky table + mobile cards), Sent & Bounce Recovery Log (strict 3-attempt corporate email waterfall → LinkedIn-Only fallback), and live public GitHub repo sample loader (`poteto/hiring-without-whiteboards`).
4. **Part 4 — Multi-Platform License Worker & GitHub Pages Deploy:** Thin Cloudflare Worker webhook adapter (`workers/license-worker/`) for Razorpay, Gumroad, Topmate, Cosmofeed, and Lemon Squeezy + GitHub Actions CI/CD deployment to `dreamjobagent`.

## Local Development & Verification

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest unit & 500-row 14-col Excel round-trip suite
npm run build    # TypeScript strict check + production bundle
```

## Sample Data Attribution
Demo data uses synthetic profiles (`alex.morgan@example.com`) and live public metadata from open-source repository `poteto/hiring-without-whiteboards`. Zero personal or private user data is bundled.

## Pre-Launch Legal Placeholders
Before commercial launch, populate `[Legal Entity Name]`, `[Registered Address]`, `[GSTIN / Non-GST Declaration]`, `[Support Email]`, and `[Grievance Officer Name]` inside `src/constants/legal.ts` and review with legal counsel.
