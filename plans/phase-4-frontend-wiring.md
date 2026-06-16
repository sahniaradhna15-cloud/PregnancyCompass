# Phase 4: Wire Home / Week / Eat to live Supabase data

**Milestone:** M1 — Walking skeleton + content data (Supabase + Vite + Vercel)
**Status:** Not started
**Estimated effort:** M

## Goal
The Home, Week-journal, and Eat screens render entirely from Supabase via the Phase 3 data layer — no
hardcoded `data.js` for these three. Reports and Plan remain on local mock data (M2/M3).

## Sub-phases

### Sub-phase 1: Wire Home dashboard
- **Files touched:** `src/screens/Home.tsx`
- **What ships:** Home replaces `PC.INSIGHTS` / `PC.MILESTONES` / `PC.TIPS` / `PC.week()` reads with data-layer calls (`getWeek(currentWeek)`, `getMilestones()`, `getTips()`), with loading + error states.
- **Definition of done:** for the demo user (week 12), Home shows the Lime hero + week-12 progress, a milestones list, and a daily tip — all sourced from Supabase; a loading state renders before data; no `PC.*` references remain in `Home.tsx`.
- **Dependencies:** none (Phase 3 complete)

### Sub-phase 2: Wire Week journal
- **Files touched:** `src/screens/Week.tsx`
- **What ships:** the week scrubber (4→40) pulls `WeekDetail` from `getWeek(n)`; baby size/length/weight, development, symptoms, emotions, movement, nutrition, redflags, tasks, and doctor questions render from Supabase content.
- **Definition of done:** scrubbing to week 20 shows `Banana` with the seeded length/weight; week 12 matches the Home hero; the rendered shape matches `reference/api-contracts.md` WeekDetail; no `PC.*` in `Week.tsx`.
- **Dependencies:** Sub-phase 1

### Sub-phase 3: Wire Eat & drink safety
- **Files touched:** `src/screens/Eat.tsx`
- **What ships:** the food list + search use `getFoods({q,category})` (Postgres FTS), and food detail uses `getFood(slug)`; Safe/Limit/Caution/Avoid badges + guidance render from Supabase.
- **Definition of done:** the food list renders seeded foods with correct status badges; typing a query returns FTS matches; opening a food shows its guidance/why/serving from the DB; no `PC.*` in `Eat.tsx`.
- **Dependencies:** Sub-phase 1

### Sub-phase 4: Retire `data.js` for wired screens + guard
- **Files touched:** `src/data/local-mock.ts` (Reports/Plan only), `src/screens/Reports.tsx`, `src/screens/Plan.tsx` (point at the explicit mock), remove the ported content copy used by Home/Week/Eat
- **What ships:** Home/Week/Eat have zero dependence on the local content copy; Reports/Plan read from a clearly-named `local-mock.ts` with a `TODO(M2/M3)` marker; a guard prevents accidental reintroduction.
- **Definition of done:** `grep -r "PC\.\|local-mock" src/screens/{Home,Week,Eat}.tsx` returns nothing; the app runs end-to-end on Supabase for Home/Week/Eat; Reports/Plan still render (from mock); `npm run build` passes.
- **Dependencies:** Sub-phase 1, 2, 3

## Phase-level definition of done
With the demo user signed in, Home + Week + Eat are fully served by Supabase (no `data.js`), the M1
"done when" from the master plan is met, and Reports/Plan still render from explicit local mock. Build
passes and a manual smoke of all three wired screens is clean.

## Out of scope
Reports upload/OCR (M2), Plan personalization (M3), Vercel production deploy, offline caching, push.

## Open questions
- `EAT_RECO` ("Good to eat this week") is rule-derived (M3), not seeded — for M1 the Eat screen shows the
  food catalog + search only; confirm the personalized strip is deferred (assumed yes per master plan).

## Self-critique

**Product lens:** PASS — ends M1 with 3 of the brief's 5 areas live on real data (the master plan's M1
"done when"). Reports (the riskiest area) is correctly deferred to M2, not faked as done. No scope creep —
personalized Eat strip explicitly deferred.

**Engineering lens:** PASS — each screen is its own sub-phase with a tight file boundary and a concrete,
verifiable DoD (week 20 = Banana; grep shows no `PC.*`). Sub-phase 4 is the cleanup/lock and correctly
runs last, depending on 1–3.

**Risk lens:** No migrations / irreversible changes. **Finding (addressed):** sub-phases 2 and 3 both
formally depend only on 1 (they touch different screen files, no shared file), so they could run in
parallel — dependencies are marked to reflect that, avoiding a false serialization. Removing the content
copy (sub-phase 4) is guarded by grep + retained in git history. Manual smoke is flagged for UI per the
skill's allowance; data correctness is asserted via the Phase 3 data-layer tests.
**Irreversible sub-phases:** none.
