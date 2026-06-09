# Reference — Conventions

**Why this doc exists:** so every phase writes code that looks like it came from one team. Pulled from
`CLAUDE.md` and specialized for this stack. **Update when:** a convention is added or changes.

## Repo layout (target)
```
index.html, app/            # existing frontend prototype (React + Babel-standalone)
                            #   → migrates to an Expo/RN app (frontend target TBD, master-plan Q1)
backend/                    # FastAPI app
  app/
    api/v1/                 # routers, one module per resource (auth, home, weeks, foods, reports, plan)
    models/                 # SQLAlchemy models (mirror reference/data-model.md)
    schemas/                # Pydantic request/response (mirror reference/api-contracts.md)
    services/               # business logic (personalization rules, content, reports)
    workers/                # Celery tasks (reports pipeline stages)
    core/                   # config, auth (Cognito JWT), db, logging, audit
  migrations/               # Alembic
  seeds/                    # app/data.js → DB seed scripts + labeled report corpus
  tests/
```

## Naming
- Python: `snake_case` functions/vars, `PascalCase` classes, modules `snake_case.py`.
- DB: `snake_case` tables (plural) + columns; PKs `id`; FKs `<entity>_id`.
- JSON API: `camelCase` (Pydantic `alias_generator`); enums are lowercase strings.
- Routes: plural nouns, kebab where multiword (`/pregnancy-profile`).

## Error handling (Rule 12 — fail loud)
- One exception→response mapper producing the `reference/api-contracts.md` error shape.
- Never swallow errors; never return a success-shaped body on partial failure.
- Worker stages raise typed errors; the pipeline records `failed` with a user-safe message, never
  silently drops a value.

## Logging
- Structured JSON logs with `requestId`/`taskId`. **Never log PHI** (see `compliance.md`) — IDs and
  stage names only. No secrets.

## The deterministic/LLM boundary (Rule 5)
Verdicts, routing, retries, unit math, range comparison = **code**. Drafting, summarizing, fuzzy
extraction-mapping, free-text interpretation = **model**, always with validated structured output. If
code can answer, code answers.

## Testing (Rule 9 — tests encode intent)
- Personalization rules, verdict logic, unit normalization: deterministic unit tests with named
  business cases ("hemoglobin 10.4 at T1 → low → emits iron actions"), not just shape checks.
- Authz tests: a user cannot read another user's report (PHI scoping).
- Reports pipeline: accuracy tests against the labeled corpus; a confidence-gate test that a
  low-confidence value goes to `needs_review`, not shown.
- A test that can't fail when the medical logic changes is wrong.

## Migrations & content
- Schema changes via Alembic, reviewed. Reference content is versioned data (`version` columns) — roll
  content forward without an app release; never bake medical content into the client.

## Security defaults
- All PHI endpoints `Cache-Control: no-store`; reference endpoints ETag-cacheable.
- Secrets via env/secret manager (`.env.example` documents keys; never commit real values).
- Input validation at the Pydantic boundary; rate limits on upload + free-text endpoints.
