# Phase 2: Auth + pregnancy profile

**Milestone:** M1 — Walking skeleton + content API
**Status:** Not started
**Estimated effort:** M

## Goal
A user authenticated via a Cognito JWT can create and read a pregnancy profile, and the server computes
her current week / trimester / month / progress from LMP (never a stored mutable week).

## Sub-phases

### Sub-phase 1: Cognito JWT verification dependency
- **Files touched:** `backend/app/core/auth.py`, `backend/app/core/config.py` (add Cognito pool/JWKS
  settings), `backend/tests/conftest.py` (test RSA keypair + token factory), `backend/tests/test_auth.py`
- **What ships:** a FastAPI dependency `current_user` that fetches+caches JWKS, verifies the JWT
  (`iss`, `aud`/`client_id`, `exp`, `token_use`), and returns the verified `cognito_sub`/claims.
- **Definition of done:** `test_auth` — a token signed by the test key verifies and yields the sub; an
  expired token → 401 with the standard error shape; a wrong-issuer token → 401. (JWKS mocked to the
  test key; no real Cognito call in tests.)
- **Dependencies:** Phase 1 complete

### Sub-phase 2: users model + /auth/exchange + /me  ⚠ irreversible (migration)
- **Files touched:** `backend/app/models/user.py` (`users` 🔒), `backend/migrations/versions/0002_users.py`,
  `backend/app/api/v1/auth.py`, `backend/app/schemas/user.py`, `backend/tests/test_users.py`
- **What ships:** the `users` table (cognito_sub unique, encrypted email), `POST /auth/exchange`
  (upsert user from verified token), `GET /me`.
- **Definition of done:** `POST /auth/exchange` with a valid token creates exactly one `users` row keyed
  by `cognito_sub` and is idempotent on repeat (no duplicate); `GET /me` returns that user; unauthenticated
  → 401. `test_users` asserts the idempotency and the 401.
- **Dependencies:** Sub-phase 1

### Sub-phase 3: pregnancy_profiles model + week-computation service  ⚠ irreversible (migration)
- **Files touched:** `backend/app/models/pregnancy.py` (`pregnancy_profiles` 🔒),
  `backend/migrations/versions/0003_pregnancy_profiles.py`, `backend/app/services/pregnancy.py`,
  `backend/tests/test_pregnancy_service.py`
- **What ships:** the profile table and a pure service computing `current_week`, `trimester`, `month`,
  `progress_pct`, `weeks_to_go` from `lmp_date` (tz-aware "today"), with due_date↔lmp derivation,
  clamped 1–42.
- **Definition of done:** named unit tests — "LMP 84 days ago → currentWeek 12, trimester 1, month 3,
  progress 30"; "due_date given → derives lmp"; clamps at 42 and floors at 1; respects profile `tz`.
  These tests fail if the week math is wrong, not just if it imports (Rule 9).
- **Dependencies:** Sub-phase 2

### Sub-phase 4: profile endpoints (scoped to current_user)
- **Files touched:** `backend/app/api/v1/profile.py`, `backend/app/schemas/pregnancy.py`,
  `backend/tests/test_profile_api.py`
- **What ships:** `POST /me/pregnancy-profile` and `GET /me/pregnancy-profile`, returning the computed
  block, authorized to the authenticated user only.
- **Definition of done:** `POST` with `{lmpDate}` returns `currentWeek` etc.; `GET` returns the same
  computed block; **authz test:** user B cannot read user A's profile (404/403, scoped by `user_id`).
- **Dependencies:** Sub-phase 3

## Phase-level definition of done
With a valid Cognito-style JWT: `POST /auth/exchange` → `POST /me/pregnancy-profile {lmpDate}` →
`GET /me/pregnancy-profile` returns the correct server-computed `currentWeek`; a second user cannot
read the first's profile; full `pytest` green.

## Out of scope
No report/PHI-lab tables (M2). No personalization (M3). No real Cognito hosted-UI integration — backend
verifies tokens; obtaining tokens on the client is a frontend concern (Phase 4 dev stub).

## Open questions
- Email encryption approach (app-side column encryption vs KMS envelope) — pick before Sub-phase 2
  (see `reference/compliance.md`).
- Confirm Cognito User Pool exists / who provisions it (infra) — tests don't need it; a live `/me`
  smoke does.

## Self-critique

**Product lens:** PASS — auth + profile is the precondition for *every* personalized MVP surface (the
brief's "her week, her labs"). No feature outside the brief. Riskiest assumption (M2 reports) correctly
not here. The profile's server-computed week is what makes Home/Week (Phase 3) real rather than a tweak.

**Engineering lens:** PASS — DoDs are concrete and fresh-context-checkable (idempotent row count,
named week-math cases, cross-user authz). Sub-phase 4 (endpoints) intentionally comes after the service
(3) so the HTTP shape wraps already-tested logic and isn't cementing untested behavior. The week math
lives in a pure service (3), separately testable from the endpoint (4) — not the same thing. Stack
matches master plan (Cognito + FastAPI).

**Risk lens:** No two sub-phases edit the same file (each adds its own model/router/migration).
Migrations 0002, 0003 are sequential and reversible. Every DoD has a test; the authz test is the
load-bearing safety check (PHI scoping, `reference/compliance.md`). Simulating 1→2→3→4: 4 needs the
profile model+service from 3, present; order holds.
**Irreversible sub-phases:** Sub-phase 2 (`users` table) and Sub-phase 3 (`pregnancy_profiles` table) —
both create PHI tables; migrations reversible but handle with care, and these introduce PHI so the
compliance checklist applies.
