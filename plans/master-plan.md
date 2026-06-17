# Master Plan — Pregnancy Compass

**Date:** 2026-06-08 · **Last updated:** 2026-06-16
**Source brief:** documents/product-brief.md
**Status:** Active

## ⚠️ Stack decision — LOCKED 2026-06-15 (read this first)
The stack was changed from the original AWS/FastAPI/Expo design to a **cloud-native BaaS** stack.
**Do not re-propose FastAPI, AWS Cognito, S3, RDS, ECS, or Expo for M1.** The locked decision is:

| Layer | Choice | Replaces (old plan) |
|---|---|---|
| Frontend framework | **React PWA via Vite** (TypeScript), reusing the prototype components | Expo / React Native |
| Frontend hosting | **Vercel** | AWS / App Store |
| Database | **Supabase** (managed Postgres) | AWS RDS Postgres |
| Auth | **Supabase Auth** (email/OTP) + Row-Level Security (RLS) | AWS Cognito |
| File storage | **Supabase Storage** | AWS S3 |
| Data API | **`supabase-js` client + PostgREST** (auto REST); custom logic via **Edge Functions** | hand-written FastAPI REST |
| Reports worker (M2) | **Python worker on Railway** → Anthropic (or Supabase Edge Function) | Celery + Redis on AWS |
| LLM | **Anthropic Claude** (judgment calls only) | unchanged |

**Local installs needed:** only **Node** (for the Vite dev server). No local Postgres, no local Python for M1.

### Supabase project (environment) — recorded so we don't ask again
- **Project ref:** `vfvwetsfgxmmamiwipak`
- **Project URL:** `https://vfvwetsfgxmmamiwipak.supabase.co`
- **anon / public key (safe to commit — public client key):**
  `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmdndldHNmZ3htbWFtaXdpcGFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExOTM1ODcsImV4cCI6MjA5Njc2OTU4N30.veoL6jfkLnt1Su1w0pJAhOBT_9rf9-E_dYDUJEOs494`
- Credentials also live in gitignored **`.env.local`** (`SUPABASE_*` + `VITE_SUPABASE_*`).
- Verified live 2026-06-15: GoTrue `/auth/v1/health` → 200, anon key accepted.
- ⚠️ **Still missing — `SUPABASE_SERVICE_ROLE_KEY`** (Settings → API → `service_role`, secret). Needed by
  the seed scripts (Phase 1 sub-phase 4, Phase 2 sub-phase 4). **Never commit it / never paste in chat
  history beyond `.env.local`.**

### Reports AI — Gemini 2.5 Flash (environment) — recorded so we don't forget
The reports pipeline uses **Google Gemini 2.5 Flash** (vision → structured JSON) via the
`extract-report` Supabase **Edge Function**. The LLM only *reads* the report image; the low/normal/high
**verdict is deterministic** (`lab_metrics` ranges) and explanations come from `lab_interpretations`
(Rule 5 — no model in the verdict path).
- **Model:** `gemini-2.5-flash`. **Edge Function:** `supabase/functions/extract-report`.
- **Key handling — SECRET (do NOT commit the value, unlike the Supabase anon key):** the key lives as a
  Supabase Edge Function secret named **`GEMINI_API_KEY`** (its secure runtime home) and in gitignored
  `.env.local` for redeploy/rotate. Set/rotate with:
  `supabase secrets set GEMINI_API_KEY=… --project-ref vfvwetsfgxmmamiwipak`, then
  `supabase functions deploy extract-report --project-ref vfvwetsfgxmmamiwipak`.
- **Project:** a dedicated Google AI Studio key/project (isolated quota + billing). New key:
  https://aistudio.google.com/app/apikey → "Create API key in a new project".
- **Verified live 2026-06-17:** function deployed; sample CBC image → 5 values extracted + mapped correctly.
- ⚠️ **Compliance:** the **free tier may use submitted data** to improve Google products → **test/demo
  data only**. Switch to a **paid** Google project (data not used) + a **BAA via Google Cloud / Vertex AI**
  before any real patient PHI. (This supersedes the earlier "Anthropic Claude" note below for reports.)

**Why the change:** the team wants a cloud-first product with minimal infra to manage; Supabase bundles
DB + Auth + Storage + APIs so M1 needs little-to-no custom backend code, and Vercel is the natural host
for a Vite PWA. Trade-off accepted: the M2 reports pipeline (OCR + LLM), originally Python-centric, now
lives in a separate Railway worker or Edge Function rather than an in-process FastAPI service.

## Vision (one paragraph)
Pregnancy Compass is a calm, premium mobile companion that gives a first-time mom one trustworthy
place to understand her pregnancy: a week-by-week journal, a food/drink safety checker, plain-language
explanations of her own lab reports, and a personalized action plan. It wins by being *reassuring and
specific to her* — her week, her labs, her next steps — instead of a generic, anxiety-inducing
information dump. The hard, defensible core is the **reports pipeline**: turning a photographed or
PDF lab report into accurate, structured, safely-explained values that then personalize the rest of
the app (e.g. low hemoglobin → iron-supportive food recommendations).

## Tech stack (see the LOCKED table above for the summary)
- **Frontend:** **React + Vite** (TypeScript), shipped as an installable **PWA**. Reuses the existing
  prototype's component logic (`app/*.jsx`) but compiled by Vite instead of in-browser Babel. Hosted on
  **Vercel**. *Rationale:* web-first gets a real cloud product fastest, talks to Supabase directly via
  `supabase-js`, and Vercel's free tier + DX fit a Vite PWA. *Deferred:* a native iOS wrapper
  (Capacitor or Expo) once the web app is proven — the brief's camera/push needs are M2+, and PWA camera
  capture covers the first cut.
- **Backend / BaaS:** **Supabase**. Managed Postgres for all structured + reference data, **Supabase
  Auth** for accounts, **Supabase Storage** for uploaded report files, and **PostgREST**-generated REST
  consumed through the `supabase-js` client. Custom server logic (e.g. seeding, derived values, reports
  orchestration) runs as **Edge Functions** or Postgres functions. *Rationale:* one platform removes the
  FastAPI + Cognito + S3 + RDS assembly; **Row-Level Security (RLS)** is the data-fencing model.
- **Database:** **Supabase Postgres** (managed, encryption at rest). One DB, no premature sharding.
  Reference content (weeks, foods, ranges) lives here, versioned, served via the client — not hardcoded.
- **Auth:** **Supabase Auth** (email magic-link / OTP to start). JWTs carry the user id; **RLS policies**
  on every table enforce "a user only reads/writes her own rows," while reference content is public-read.
- **File storage:** **Supabase Storage** buckets (private, RLS-scoped) for report uploads; client uploads
  directly via signed URLs — the app never proxies file bytes.
- **Reports worker (M2):** a **Python worker on Railway** (or a Supabase Edge Function) triggered when a
  report file lands in Storage: OCR → LLM-assisted extraction → normalize → deterministic analysis →
  plain-language explanation, writing structured results back to Postgres. OCR vendor TBD (Textract /
  Google Document AI / Azure — all HIPAA-eligible).
- **Agents / LLM:** **Anthropic Claude**. Used ONLY for judgment calls — drafting plain-language
  explanations, fuzzy mapping of OCR'd lab names to canonical analytes, interpreting free-text food
  queries. Verdict logic (in-range vs out-of-range, food safety status) is deterministic code/SQL
  (Rule 5). Model tiering in `reference/integrations.md`.
- **Languages:** TypeScript (client + Edge Functions), Python (M2 Railway reports worker only).

## Architecture
```
                         ┌──────────────────────────────┐
                         │  React PWA (Vite, TypeScript) │
                         │ Home·Week·Eat·Reports·Plan    │
                         │   hosted on Vercel            │
                         └───────────────┬──────────────┘
                                         │ supabase-js (HTTPS, JWT)
                                         ▼
                         ┌──────────────────────────────┐
                         │           SUPABASE            │
                         │  Auth · Postgres(+RLS) ·      │
                         │  Storage · PostgREST · Edge fn│
                         │  users·profiles·weeks·foods   │
                         │  labs·reports·plan + ref data │
                         └───┬───────────────────────┬───┘
              report file    │                       │ trigger on new upload
              upload (Storage)│                      ▼
                              │            ┌────────────────────────┐
                              │            │ Python worker (Railway)│
                              │            │ OCR→extract→normalize  │
                              │            │ →analyze→explain       │
                              │            └───┬──────────┬─────────┘
                              │   write structured results│         │
                              └────────────────┘          │         │
                                            ┌──────────────▼┐ ┌──────▼─────────┐
                                            │ OCR vendor    │ │ Anthropic Claude│
                                            │ (Textract/...)│ │ (map + explain)│
                                            └───────────────┘ └────────────────┘
```

## Key design decisions
1. **Reports pipeline is async and isolated.** Upload to Storage returns immediately with a `processing`
   status; the Railway worker (triggered by the upload) does OCR → extract → normalize → analyze.
   *Why:* OCR + LLM take seconds and can fail; never block the request. *Rules out:* synchronous
   "upload & parse in one call."
2. **Deterministic verdicts, LLM only for language/fuzzy-mapping (Rule 5).** Whether a value is
   low/normal/high comes from canonical reference ranges in the DB, not the model. Food
   Safe/Limit/Caution/Avoid is a DB column. The LLM drafts *explanations* and maps messy OCR names to
   canonical analytes. *Why:* safety, reproducibility, auditability.
3. **Reference content (weeks, foods, ranges) is server-owned data, not hardcoded.** Migrate
   `app/data.js` into Supabase tables (public-read, versioned), served via `supabase-js`. *Why:*
   clinicians can review/update copy without an app release; personalization queries it.
4. **Personalization is a deterministic rules layer over the user's structured labs + week.** e.g.
   `hemoglobin < range.low → surface iron-support actions + iron-rich foods`. Rules are data, testable.
5. **PHI is fenced via Supabase RLS + a signed BAA (Rule 8, compliance).** All lab data, report files,
   and profile health facts are PHI: encrypt at rest + in transit, RLS so a user touches only her own
   rows, audit logging, no PHI in logs/analytics. **Supabase HIPAA + BAA is required before any real
   lab PHI** (paid Team plan); M1 carries no real PHI so the free tier is acceptable. Anthropic
   BAA/zero-retention required before any PHI reaches the LLM. See `reference/compliance.md`.
6. **Every medical surface carries a disclaimer + provenance.** Explanations cite source ranges and
   say "informational, confirm with your provider."
7. **Eat tab = one AI search at the top, nothing else (decided 2026-06-16).** The Eat screen has a
   single AI-powered "ask anything you can eat" box at the top; the verdict (**Safe / With caution /
   Avoid** + reason) renders directly below it, and a curated **pre-list** of common foods sits under
   that. **No second search, no separate "Ask AI" button, no "Good to eat this week" strip** (that
   personalized strip is M3). Critically, the AI is the front door for *understanding* the query, but the
   **verdict is decided by code**: (1) authored `foods` catalog → (2) deterministic risk-class rules
   (alcohol/raw/high-mercury/unpasteurized — e.g. `whiskey`→Avoid, **overrides the model**) → (3) the LLM
   Edge Function only for the unknown long tail, constrained to a structured verdict and an honest "check
   with your provider" when unsure (never a guessed "Safe"). Common queries are instant and make no model
   call. Full spec: [`eat-unified-search.md`](eat-unified-search.md). *Why:* satisfies "search anything"
   with one clean affordance while keeping safety-critical answers deterministic and auditable (Rule 5,
   Rule 12).

## Milestones (coarse — slicing happens in /plan-phases)
- **M1 — Walking skeleton + content data.** Supabase project + schema seeded from `app/data.js`;
  Supabase Auth + pregnancy profile (LMP/due date → current week derived server-side); the Vite PWA
  serving Home + Week + Eat from Supabase. *Done when:* the app runs against Supabase for everything
  except Reports, with no hardcoded `data.js`.
- **M2 — Reports pipeline (the riskiest core).** Storage upload → OCR → LLM-assisted extraction →
  normalize to canonical analytes → deterministic in-range analysis → plain-language explanations →
  Reports screen + trends. *Done when:* a photo of the demo CBC produces the correct flagged
  Hemoglobin 10.4 (low) with a reviewed explanation, end to end.
- **M3 — Personalization + Action Plan.** Rules engine joining labs + week → "Needs your attention,"
  iron-food recommendations, doctor questions; Plan screen live.
- **M4 — Compliance, hardening, launch readiness.** RLS audit, Supabase Team plan + BAA signed,
  Anthropic BAA, rate limits, disclaimers, clinician content-review workflow, observability, Vercel
  production deploy. *Done when:* a compliance checklist passes and the app is publicly launchable.

## Riskiest assumption and how we test it
*Can we turn a photographed/PDF lab report into accurate, safely-explained structured values?* M2 is
designed to de-risk this directly and early: build the pipeline against a small labeled corpus
(starting with the demo CBC + urinalysis), measure extraction accuracy per analyte, and require a
human-review/confidence gate before any value is shown as a verdict. If accuracy is too low,
fall back to **assisted manual entry** (OCR pre-fills, user confirms) rather than fully automatic.

## Out of scope
Telehealth/provider chat, supplement e-commerce, community/social feed, wearable sync, multi-language,
EHR/insurance integration, native iOS/Android (revisit a Capacitor/Expo wrapper post-PWA). Not a
diagnostic/medical device.

## Phases

### M1 — Walking skeleton + content data (Supabase + Vite + Vercel)
- [Phase 1](phase-1-supabase-schema.md) — Supabase project + Postgres schema + reference content seeded from `app/data.js` (RLS: public-read reference)
- [Phase 2](phase-2-auth-profile.md) — Supabase Auth + users/pregnancy profile, server-derived current week, per-user RLS
- [Phase 3](phase-3-vite-app-data-layer.md) — Vite React app scaffolded from the prototype + `supabase-js` typed data layer (camelCase shapes)
- [Phase 4](phase-4-frontend-wiring.md) — wire Home/Week/Eat to Supabase (Reports/Plan stay local for M1)
  - Eat is built per [`eat-unified-search.md`](eat-unified-search.md) (AI search at top + safety layers),
    which **supersedes Phase 4's original "Wire Eat" sub-phase**.

> **Note:** the existing `phase-1..4-*.md` files were written for the old FastAPI/AWS stack and are
> **stale** — they must be regenerated (`/plan-phases`) to the slices above before `/run-phase`.

### M2 — Reports pipeline · M3 — Personalization + Action Plan · M4 — Compliance & launch
_Not yet sliced — run `/plan-phases` after M1 ships._

## Open questions for /plan-phases
1. ~~Frontend target lock~~ → **RESOLVED: React PWA via Vite, hosted on Vercel.** Native wrapper deferred.
2. Reference medical content source: who authors/reviews week + food + range content (licensed dataset
   vs in-house clinician)? Affects M1 data seeding.
3. OCR vendor confirm for M2: AWS Textract vs Google Document AI vs Azure — all HIPAA-eligible.
4. Manual-entry fallback UX depth for M2 if auto-extraction confidence is low.
5. **Supabase Team plan + BAA** + **Anthropic BAA/zero-retention** confirmation before any PHI (M2 gate).
6. Reports worker location for M2: standalone Python worker on Railway vs Supabase Edge Function.
