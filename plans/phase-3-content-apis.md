# Phase 3: Content APIs (Home, Week, Eat)

**Milestone:** M1 — Walking skeleton + content API
**Status:** Not started
**Estimated effort:** M

## Goal
Real REST endpoints serve the Week journal, Eat safety search, and the composed Home dashboard from the
seeded DB, with JSON shapes matching `reference/api-contracts.md` and the prototype's existing keys.

## Sub-phases

### Sub-phase 1: Week journal API
- **Files touched:** `backend/app/api/v1/weeks.py`, `backend/app/schemas/week.py`,
  `backend/app/services/content.py`, `backend/app/models/user_status.py`
  (`user_task_status` 🔒 + migration `0004_user_task_status.py`), `backend/tests/test_weeks_api.py`
- **What ships:** `GET /weeks/{week}` (WeekDetail = week_content + trimester_content + tasks +
  doctorQuestions + derived lengthIn/weightDisp/progress), `PATCH /me/tasks/{taskId}`, `GET /milestones`
  with per-user computed status.
- **Definition of done:** `GET /weeks/12` returns `fruit:"Lime"`, `lengthIn:2.1`, `weightDisp:"0.5 oz"`,
  `trimester:1`, and a task list including the NIPT test; `PATCH /me/tasks/{id} {done:true}` persists in
  `user_task_status` and the next `GET` reflects it. Tests assert these exact values.
- **Dependencies:** Phase 1 + Phase 2 complete

### Sub-phase 2: Eat / foods API
- **Files touched:** `backend/app/api/v1/foods.py`, `backend/app/schemas/food.py`,
  `backend/app/services/food.py`, `backend/tests/test_foods_api.py`
- **What ships:** `GET /foods?category=&q=&limit=&cursor=` (category filter + Postgres FTS search) and
  `GET /foods/{slug}` (FoodDetail).
- **Definition of done:** `GET /foods?category=Beverages` includes Wine and Coffee; `GET /foods/wine`
  returns `status:"avoid"` with guidance text; `GET /foods?q=papaya` returns Papaya via FTS;
  pagination returns `nextCursor`. Tests assert the verdict strings match `app/data.js` exactly.
- **Dependencies:** Phase 1 + Phase 2 complete (independent of Sub-phase 1)

### Sub-phase 3: Home composed endpoint + eat recommendations (non-personalized M1)
- **Files touched:** `backend/app/api/v1/home.py`, `backend/app/api/v1/eat.py`,
  `backend/app/schemas/home.py`, `backend/tests/test_home_api.py`
- **What ships:** `GET /home` (greeting + WeekSummary + insights + milestones + tip + attentionCount)
  and `GET /eat/recommendations` (the "Good to eat this week" block). **M1 = static iron-focused
  recommendation from `EAT_RECO` with `attentionCount:0`**; lab-driven personalization is M3 (flagged in
  code with a TODO referencing M3, not silently faked).
- **Definition of done:** `GET /home` for a week-12 profile returns the week block + a tip +
  upcoming milestones; `GET /eat/recommendations` returns the 5 iron items with tags. Test asserts the
  payload shape and that a code comment + response field marks recommendations as not-yet-personalized.
- **Dependencies:** Sub-phase 1 (reuses WeekSummary/`services/content.py`)

### Sub-phase 4: Contract test suite + OpenAPI
- **Files touched:** `backend/tests/test_contracts.py`, `backend/tests/contracts/data_js_keys.json`
  (extracted expected keys), `backend/app/main.py` (ensure OpenAPI metadata)
- **What ships:** a contract test asserting every response's JSON keys match `reference/api-contracts.md`
  / the prototype's `data.js` keys (e.g. `lengthIn`, `weightDisp`, `doctorQuestions`, `movement.state`),
  via the camelCase Pydantic aliases authored in Sub-phases 1–3. **This verifies, it does not define,
  the shapes.**
- **Definition of done:** contract tests pass with an empty key-name diff against `data_js_keys.json`;
  `GET /openapi.json` documents all M1 endpoints. A deliberately renamed field makes the test fail (proves
  it bites — Rule 9).
- **Dependencies:** Sub-phases 1, 2, 3

## Phase-level definition of done
A week-12 authenticated user can drive Home + Week + Eat entirely from the API: `GET /home`,
`GET /weeks/12`, `GET /foods`, `GET /foods/wine`, `GET /eat/recommendations` all return contract-valid
payloads matching the prototype's keys; full `pytest` green.

## Out of scope
No reports endpoints (M2). No lab-driven personalization of recommendations/insights/attention (M3) —
M1 returns honest static/zero values with TODO markers. No frontend changes (Phase 4).

## Open questions
- `insights`/`attentionCount` on `/home` have no real labs in M1 — confirm returning `[]`/`0` (honest)
  vs hiding the section. Recommendation: return empty + let the client hide; revisit in M3.

## Self-critique

**Product lens:** PASS — these three endpoints deliver the Week, Eat, and Home MVP capabilities from the
brief, sourced from real content (no more `data.js`). Scope is held: recommendations are explicitly
*not* faked as personalized — they return honest static data with an M3 TODO (Rule 12), avoiding the
trap of implying personalization that isn't built. Riskiest assumption (reports) remains M2.

**Engineering lens:** PASS — original draft put schema *definition* in Sub-phase 4 (late cementing,
flagged by the lens); fixed by authoring schemas inside Sub-phases 1–3 and making Sub-phase 4 a pure
*contract verification* step. DoDs are concrete value assertions a fresh agent can run. Sub-phases 1
(weeks) and 2 (foods) are genuinely distinct resources, not duplicates. Stack matches master plan.

**Risk lens:** Sub-phase 3 reuses `services/content.py` from Sub-phase 1 → dependency marked. No two
sub-phases write the same file (separate routers/schemas; Sub-phase 4 only adds tests + main.py
metadata). `user_task_status` migration (0004) is the only schema change, reversible. Each DoD has a
biting test, including a negative contract test. Simulating 1→2→3→4: 4 needs 1–3's endpoints present —
order holds.
**Irreversible sub-phases:** Sub-phase 1 (adds `user_task_status` table, migration reversible).
