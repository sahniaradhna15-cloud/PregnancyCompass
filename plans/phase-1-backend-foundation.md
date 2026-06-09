# Phase 1: Backend foundation + reference data layer

**Milestone:** M1 — Walking skeleton + content API
**Status:** Not started
**Estimated effort:** M

## Goal
A FastAPI backend boots, connects to Postgres, and has all non-PHI reference content (weeks, foods,
tasks, milestones, tips, lab dictionary + ranges) modeled, migrated, and seeded from `app/data.js`.

## Sub-phases

### Sub-phase 1: Scaffold FastAPI app + config + health
- **Files touched:** `backend/pyproject.toml`, `backend/app/main.py`, `backend/app/core/config.py`,
  `backend/app/core/logging.py`, `backend/app/core/errors.py`, `backend/app/api/v1/health.py`,
  `backend/tests/test_health.py`, `backend/.env.example`
- **What ships:** a runnable FastAPI app with structured JSON logging, the standard error→response
  mapper (`reference/api-contracts.md` shape), and `GET /api/v1/health`.
- **Definition of done:** `uvicorn` boots; `GET /api/v1/health` returns 200 `{"status":"ok"}`; a forced
  exception returns the standard error body with a `requestId` and no stack trace; `pytest test_health` green.
- **Dependencies:** none

### Sub-phase 2: Wire Postgres + SQLAlchemy + Alembic
- **Files touched:** `backend/app/core/db.py`, `backend/app/models/base.py`, `backend/alembic.ini`,
  `backend/migrations/env.py`, `backend/docker-compose.yml`, `backend/tests/test_db.py`
- **What ships:** async SQLAlchemy session, a `Base` mixin (`id` UUID, `created_at`/`updated_at`,
  `deleted_at`), Alembic configured, and local Postgres via docker-compose.
- **Definition of done:** `docker compose up -d db` + `alembic upgrade head` succeed; `test_db` opens a
  session and runs `SELECT 1`; the base mixin defaults populate on insert of a throwaway model.
- **Dependencies:** Sub-phase 1

### Sub-phase 3: Define reference content schema + migration  ⚠ irreversible (migration)
- **Files touched:** `backend/app/models/content.py` (week_content, trimester_content, week_tasks,
  milestones, tips, foods), `backend/app/models/labs.py` (lab_analytes, reference_ranges),
  `backend/migrations/versions/0001_reference_content.py`, `backend/tests/test_schema.py`
- **What ships:** SQLAlchemy models for all non-PHI reference tables in `reference/data-model.md`, plus
  the migration that creates them (FTS `search_tsv` on foods, `version` columns).
- **Definition of done:** `alembic upgrade head` then `downgrade` both succeed; `test_schema` asserts
  each table + key columns/enums exist (e.g. `foods.status` enum has `avoid`; `reference_ranges` has
  `low/high/population`).
- **Dependencies:** Sub-phase 2

### Sub-phase 4: Seed reference content from app/data.js
- **Files touched:** `backend/seeds/seed_reference.py`, `backend/seeds/data_source.md` (provenance note),
  `backend/tests/test_seed.py`
- **What ships:** an idempotent seed script porting `FRUIT/LEN_CM/WT_G/WEEK_TEXT`→`week_content`,
  `TRIM`→`trimester_content`, `weekTasks()`→`week_tasks`, `MILESTONES`→`milestones`, `TIPS`→`tips`,
  `FOODS`→`foods`, plus `lab_analytes` + `reference_ranges` for the demo analytes (HGB, ferritin, etc.).
- **Definition of done:** seed runs twice with no duplicates (idempotent); `test_seed` asserts week 12
  → fruit `Lime`, `length_cm` 5.4, `weight_g` 14; `foods` has `wine` → `avoid` and `salmon` → `safe`;
  `reference_ranges` has Hemoglobin pregnancy low ≈ 11.0 g/dL. Provenance note states content is
  illustrative and **clinician-review-required** before launch (Rule 12).
- **Dependencies:** Sub-phase 3

## Phase-level definition of done
Fresh checkout → `docker compose up -d db` → `alembic upgrade head` → `python -m seeds.seed_reference`
→ `pytest` all green; the DB contains queryable week/food/range content matching `app/data.js`.

## Out of scope
No PHI tables (users/profiles/reports — Phase 2+). No HTTP endpoints serving content yet (Phase 3).
No auth. No personalization rules.

## Open questions
- Confirm async vs sync SQLAlchemy (master-plan/conventions assume async) — lock before Sub-phase 2.
- Reference content remains illustrative until clinician review (master-plan open Q2); seed proceeds
  with that caveat recorded.

## Self-critique

**Product lens:** PASS — Phase 1 ships no user-facing capability by itself, but it is the unavoidable
data foundation for the Week/Eat/Home MVP capabilities (delivered Phase 3). No scope creep: only
content the prototype already shows is modeled. The riskiest assumption (report extraction) is M2, not
M1 — correctly out of this phase; the lab dictionary/ranges seeded here are the groundwork M2 needs.

**Engineering lens:** PASS — every DoD is fresh-context verifiable (a specific command + a pytest
assertion on concrete values). Sub-phase 4 does not cement an API shape (no HTTP yet); it only loads
data. No two sub-phases are secretly the same: schema-definition (3) vs data-loading (4) are distinct.
Stack matches master plan (FastAPI/Postgres/SQLAlchemy/Alembic).

**Risk lens:** File boundaries are clean — each sub-phase owns new files; migrations 0001 is the only
shared lineage and is sequential. Each DoD includes a test (Rule 9), asserting business values (Lime,
wine=avoid, HGB low≈11) not just compilation. Mentally simulating 1→2→3→4: 4 needs the tables from 3
which need the session from 2 which needs the app from 1 — order holds.
**Irreversible sub-phases:** Sub-phase 3 (creates DB schema; migration is reversible via `downgrade`
but flagged for care).
