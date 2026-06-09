# Master Plan — Pregnancy Compass

**Date:** 2026-06-08
**Source brief:** documents/product-brief.md
**Status:** Active

## Vision (one paragraph)
Pregnancy Compass is a calm, premium mobile companion that gives a first-time mom one trustworthy
place to understand her pregnancy: a week-by-week journal, a food/drink safety checker, plain-language
explanations of her own lab reports, and a personalized action plan. It wins by being *reassuring and
specific to her* — her week, her labs, her next steps — instead of a generic, anxiety-inducing
information dump. The hard, defensible core is the **reports pipeline**: turning a photographed or
PDF lab report into accurate, structured, safely-explained values that then personalize the rest of
the app (e.g. low hemoglobin → iron-supportive food recommendations).

## Tech stack
- **Frontend:** Keep the existing **React** component logic; ship it as **Expo (React Native)** for a
  real iOS app — rationale: the brief is explicitly an iPhone app needing camera capture, push,
  secure local storage and App Store presence; Expo reuses the team's React knowledge and most of the
  prototype's component structure. *Flagged alternative (Rule 7): a React PWA (Vite) if "web-first, no
  App Store" is acceptable — revisit before M1 frontend work. The backend is client-agnostic either way.*
- **Backend:** **Python + FastAPI** (Pydantic v2). Rationale: the heavy lifting — OCR orchestration,
  lab-value extraction/normalization, medical NLP, LLM structured outputs — lives in the Python
  ecosystem, and Pydantic gives one source of truth for typed API contracts. *Flagged alternative:
  Node/NestJS for a TS-everywhere shop — rejected because the extraction pipeline is Python-centric.*
- **Database:** **PostgreSQL** (managed, encryption at rest) for all structured data + reference
  content; **object storage (S3, SSE-KMS)** for uploaded report files. One DB, no premature sharding.
- **Auth:** **AWS Cognito** (HIPAA-eligible under AWS BAA, pairs with AWS hosting). *Flagged alt: Auth0
  (BAA on enterprise tier) if we leave AWS.*
- **Agents / LLM:** **Anthropic Claude** via **Pydantic AI** (typed, FastAPI-native). Used ONLY for
  judgment calls — drafting plain-language explanations, fuzzy mapping of OCR'd lab names to canonical
  analytes, and interpreting free-text food queries. Verdict logic (in-range vs out-of-range, food
  safety status) is deterministic code (Rule 5). Model tiering in `reference/integrations.md`.
- **Jobs:** **Celery + Redis** async worker for the upload→OCR→extract→analyze pipeline (slow, must not
  block the request). *Prod-scale alt noted: SQS + dedicated worker.* No job queue for anything else.
- **Hosting:** **AWS** (ECS Fargate for API + worker, RDS Postgres, S3, Textract, Cognito) under a
  signed **BAA**. Rationale: a single HIPAA-eligible cloud covering every PHI-touching service.
- **Languages:** TypeScript (client), Python (backend + worker).

## Architecture
```
                         ┌──────────────────────────┐
                         │   Mobile client (Expo/RN) │
                         │  Home·Week·Eat·Reports·Plan│
                         └────────────┬──────────────┘
                                      │ HTTPS (JWT from Cognito)
                                      ▼
                         ┌──────────────────────────┐
                         │   FastAPI  (REST/JSON)    │
                         │  auth · profile · content │
                         │  food · reports · plan    │
                         └───┬───────────┬───────┬───┘
            read reference   │           │       │ enqueue upload job
        ┌────────────────────▼──┐   ┌────▼────┐  │
        │     PostgreSQL         │   │   S3    │  │   ┌───────────────────────┐
        │ users·profiles·weeks   │   │ report  │  └──▶│ Celery worker (Redis) │
        │ foods·reports·labs·plan│   │ files   │      │ OCR→extract→normalize │
        └────────────────────────┘   └─────────┘      │ →analyze→explain      │
                    ▲   ▲                              └───┬─────────┬─────────┘
                    │   │ write structured results         │         │
                    │   └──────────────────────────────────┘         │
                    │                          ┌─────────────┐  ┌─────▼──────────┐
                    │ personalization reads    │ AWS Textract│  │ Anthropic Claude│
                    └──────────────────────────│   (OCR)     │  │ (extract map +  │
                                               └─────────────┘  │ plain-language) │
                                                                └────────────────┘
```

## Key design decisions
1. **Reports pipeline is async and isolated.** Upload returns immediately with a `processing` status;
   the worker does OCR → extract → normalize → analyze. *Why:* OCR + LLM take seconds and can fail;
   never block the request or couple parsing into the API process. *Rules out:* synchronous "upload &
   parse in one call."
2. **Deterministic verdicts, LLM only for language/fuzzy-mapping (Rule 5).** Whether a value is
   low/normal/high comes from canonical reference ranges in the DB, not the model. Food
   Safe/Limit/Caution/Avoid is a DB column. The LLM drafts *explanations* and maps messy OCR names to
   canonical analytes. *Why:* safety, reproducibility, auditability. *Rules out:* "ask the LLM if this
   lab is normal."
3. **Reference content (weeks, foods, ranges) is server-owned data, not hardcoded.** Migrate
   `app/data.js` into DB-backed, versioned content served via API. *Why:* clinicians must be able to
   review/update copy without an app release; personalization needs to query it. *Rules out:* shipping
   medical content baked into the client binary.
4. **Personalization is a deterministic rules layer over the user's structured labs + week.** e.g.
   `hemoglobin < range.low → surface iron-support actions + iron-rich foods`. Rules are data, testable.
   *Why:* explainable, clinician-reviewable, no hallucinated medical advice. *Rules out:* free-form LLM
   "what should she do."
5. **PHI is fenced (Rule 8, compliance).** All lab data, report files, and profile health facts are
   PHI. Encrypt at rest + in transit, BAA with every processor (AWS, Anthropic), audit logging, least
   privilege, no PHI in logs/analytics. See `reference/compliance.md`. *Rules out:* third-party
   services without a BAA touching report data.
6. **Every medical surface carries a disclaimer + provenance.** Explanations cite source ranges and
   say "informational, confirm with your provider." *Why:* not a diagnostic device; manages liability.

## Milestones (coarse — slicing happens in /plan-phases)
- **M1 — Walking skeleton + content API.** Auth (Cognito), user + pregnancy profile (LMP/due date →
  current week server-side), and the Week + Eat + Home screens served by real APIs backed by
  DB-migrated reference content. *Done when:* the prototype runs against the live backend for
  everything except Reports, with no hardcoded `data.js`.
- **M2 — Reports pipeline (the riskiest core).** Upload (S3) → Textract OCR → LLM-assisted extraction →
  normalize to canonical analytes → deterministic in-range analysis → plain-language explanations →
  Reports screen + trends. *Done when:* a photo of the demo CBC produces the correct flagged
  Hemoglobin 10.4 (low) with a reviewed explanation, end to end.
- **M3 — Personalization + Action Plan.** Rules engine joining labs + week → "Needs your attention,"
  iron-food recommendations, doctor questions; Plan screen live. *Done when:* the low-hemoglobin demo
  user automatically gets the iron action plan + iron-rich "Good to eat this week."
- **M4 — Compliance, hardening, launch readiness.** Audit logs, encryption review, BAAs signed, rate
  limits, disclaimers, clinician content review workflow, observability. *Done when:* a compliance
  checklist passes and the app is App Store / TestFlight submittable.

## Riskiest assumption and how we test it
*Can we turn a photographed/PDF lab report into accurate, safely-explained structured values?* M2 is
designed to de-risk this directly and early: build the pipeline against a small labeled corpus
(starting with the demo CBC + urinalysis), measure extraction accuracy per analyte, and require a
human-review/confidence gate before any value is shown as a verdict. If accuracy is too low,
fall back to **assisted manual entry** (OCR pre-fills, user confirms) rather than fully automatic.

## Out of scope
Telehealth/provider chat, supplement e-commerce, community/social feed, wearable sync, multi-language,
EHR/insurance integration, Android (phase-2 once Expo iOS is proven). Not a diagnostic/medical device.

## Phases

### M1 — Walking skeleton + content API
- [Phase 1](phase-1-backend-foundation.md) — FastAPI + Postgres + reference schema seeded from `app/data.js`
- [Phase 2](phase-2-auth-profile.md) — Cognito JWT auth, users + pregnancy profile, server-computed week
- [Phase 3](phase-3-content-apis.md) — Home / Week / Eat REST endpoints matching the prototype's JSON
- [Phase 4](phase-4-frontend-wiring.md) — wire the prototype's Home/Week/Eat to the live backend (Reports/Plan stay local)

### M2 — Reports pipeline · M3 — Personalization + Action Plan · M4 — Compliance & launch
_Not yet sliced — run `/plan-phases` after M1 ships._

## Open questions for /plan-phases
1. Frontend target lock: Expo (React Native) vs React PWA — decide before any M1 client work.
2. Reference medical content source: who authors/reviews week + food + range content (licensed dataset
   vs in-house clinician)? Affects M1 data seeding.
3. OCR vendor confirm: AWS Textract vs Google Document AI vs Azure — all HIPAA-eligible; pick in M2.
4. Manual-entry fallback UX depth for M2 if auto-extraction confidence is low.
5. Anthropic BAA / zero-retention confirmation before any PHI reaches the LLM (compliance gate for M2).
