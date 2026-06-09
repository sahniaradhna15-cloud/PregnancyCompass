# Reference — Stack Notes (gotchas & things future-you will forget)

**Why this doc exists:** the sharp edges of this specific stack. **Update when:** you hit a gotcha
worth saving the next person.

## Frontend (current prototype)
- `index.html` loads React 18 + **Babel-standalone** and transpiles `app/*.jsx` **in the browser**.
  This means: it must be served over **HTTP (same-origin)**, not opened as `file://` — Babel fetches
  the `.jsx` via `src=` and `file://` fetch is blocked. Run: `python3 -m http.server 8765` → open
  `http://localhost:8765/`.
- CDN `<script>` tags carry **SRI `integrity` hashes**; if you bump a CDN version you must update the
  hash or the script is blocked.
- The baby image is a **plain `<img>`** at `app/assets/baby-realistic.png` (the chat history shows they
  deliberately moved off a web-component image slot because shadow-DOM images don't survive
  screenshots/export). Keep it a plain img.
- Theme is driven by **CSS custom properties in OKLCH**, set at runtime on `.pc-root` by the Tweaks
  panel (`app.jsx` `themeVars()`). See `reference/design-language.md` for the tokens.
- Babel-standalone is a **prototype** technique — fine for the design artifact, **not** for production.
  Production frontend = compiled Expo/RN (or Vite) build; this is part of the M1 frontend decision.

## Backend (FastAPI + Python)
- Pydantic **v2** (not v1) — `model_config`, `alias_generator` for camelCase JSON, `field_validator`.
- Use `alias_generator=to_camel` + `populate_by_name=True` so DB snake_case maps to API camelCase
  cleanly; the prototype's JSON keys (`lengthIn`, `weightDisp`, `doctorQuestions`) must match
  `reference/api-contracts.md`.
- Cognito JWT: validate against the pool's **JWKS** (cache keys); check `iss`, `aud`/`client_id`,
  `token_use`, `exp`. Don't trust unverified claims.
- **Server computes the pregnancy week** from `lmp_date` on every request — never store a mutable
  week integer (the prototype's `t.week` is a tweak only; real week is derived). Watch timezones: use
  the profile `tz` for "today."

## Reports pipeline (Celery)
- Multi-page PDFs need Textract's **async** API (`StartDocumentAnalysis` + SNS/poll), not the sync call.
- Make each stage **idempotent** and checkpoint status on the `reports` row so a retry resumes, not
  restarts OCR (cost).
- **PHI must never hit logs** — easy to leak by logging a task payload. Log IDs only (compliance.md).
- LLM structured output: force tool/JSON-schema and **retry on validation failure**; never regex prose.

## LLM (Anthropic)
- Pin exact model IDs in config; **verify current IDs + pricing via the `claude-api` skill**, don't
  copy numbers from memory.
- Explanations are generated **once per value and stored** (`value_explanations`) — don't regenerate on
  every `GET /reports/{id}` (cost + nondeterminism).
- **BAA gate:** no real lab PHI to the LLM until the BAA/zero-retention arrangement is confirmed; run
  the manual-entry / no-LLM fallback until then.

## AWS / infra
- Everything PHI-touching needs the **BAA signed first** (compliance.md) — treat as a hard dependency.
- S3 uploads via **presigned URLs** (client → S3 directly); the API never proxies file bytes.
- IAM **least privilege per service** (API role ≠ worker role); no static keys in code.

## Versions
Pin versions in `backend/pyproject.toml` / lockfile and the frontend build. Record notable pins here as
they're chosen (FastAPI, Pydantic, SQLAlchemy, Celery, anthropic, pydantic-ai).
