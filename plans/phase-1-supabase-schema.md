# Phase 1: Supabase schema + reference content seed

**Milestone:** M1 — Walking skeleton + content data (Supabase + Vite + Vercel)
**Status:** Not started
**Estimated effort:** M

## Goal
A Supabase Postgres project holds every M1 reference table (weeks, trimesters, tasks, milestones, tips,
foods, lab dictionary + ranges), with public-read RLS, seeded from `app/data.js` — readable by the anon
client, not writable by it.

> **Stack note:** no local Postgres/Docker. Migrations are authored as SQL files and applied to the
> **cloud** Supabase project via `supabase db push`. Verification runs against the cloud project using
> the anon key. This phase needs the user's Supabase **project ref + URL + anon key** before it can run.

## Sub-phases

### Sub-phase 1: Scaffold Supabase project config + link
- **Files touched:** `supabase/config.toml`, `package.json` (add `supabase` CLI as devDependency + scripts), `.env.local` (gitignored), `.env.example` (document `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_PROJECT_REF`), `.gitignore`
- **What ships:** the repo can link to the cloud Supabase project and run CLI commands against it.
- **Definition of done:** `npx supabase link --project-ref <ref>` succeeds; `npx supabase --version` runs; `.env.local` holds the URL + anon key and is gitignored (`git check-ignore .env.local` passes); `.env.example` lists the keys with empty values.
- **Dependencies:** none

### Sub-phase 2: Reference content migration  ⚠ irreversible (migration)
- **Files touched:** `supabase/migrations/0001_reference_content.sql`
- **What ships:** tables `week_content`, `trimester_content`, `week_tasks`, `milestones`, `tips`, `foods` (with a `search_tsv` tsvector + GIN index), `lab_analytes`, `reference_ranges`; the `food_status`/`food_category`/`task_type`/`range_population` enums; `id` UUID PKs, `created_at`/`updated_at` timestamptz with an update trigger, `version` columns. Mirrors `reference/data-model.md` (non-PHI section).
- **Definition of done:** `npx supabase db push` applies cleanly; querying `information_schema` confirms each table exists; `food_status` enum includes `avoid`; `reference_ranges` has `low`, `high`, `population`; `week_content` has a unique `(week, version)`.
- **Dependencies:** Sub-phase 1

### Sub-phase 3: Public-read RLS for reference content
- **Files touched:** `supabase/migrations/0002_reference_rls.sql`
- **What ships:** RLS enabled on all eight reference tables; a `SELECT` policy granting `anon` + `authenticated`; **no** insert/update/delete policy for `anon` (writes only via service-role/seed).
- **Definition of done:** with the **anon** key, `select` on `foods` returns rows; an anon `insert` into `foods` is rejected by RLS; `pg_policies` shows a select policy on each reference table.
- **Dependencies:** Sub-phase 2

### Sub-phase 4: Seed reference tables from `app/data.js`
- **Files touched:** `supabase/seed/seed-reference.mjs`, `package.json` (script `seed:reference`)
- **What ships:** a Node script that reads the content values out of `app/data.js` (`FRUIT`, `LEN_CM`, `WT_G`, `WEEK_TEXT`, `TRIM`, `weekTasks()`, `MILESTONES`, `TIPS`, `FOODS`) and upserts them into the reference tables using the **service-role** key (idempotent).
- **Definition of done:** `npm run seed:reference` populates the tables; `week_content` covers weeks 4–40 (week 12 → `Lime`, `length_cm` 5.4); `foods` has every `FOODS` entry with its authored `status`; a `lab_analytes` row `HGB` (Hemoglobin) + a `reference_ranges` pregnancy row (low ≈ 11.0) exist; re-running the seed does **not** duplicate rows (upsert on natural key).
- **Dependencies:** Sub-phase 3

## Phase-level definition of done
Using only the **anon** key against the cloud project: `select` returns seeded reference content
(week 12 = Lime; non-empty `foods` with status badges; HGB analyte + pregnancy range present), and an
anon write is denied by RLS. Migrations are committed and replayable via `supabase db push` on a fresh project.

## Out of scope
PHI tables (`reports`, `lab_values`, profiles), auth, the Vite app, personalization rules, `EAT_RECO`
(it's rule-derived, not seeded). No M2 reports schema.

## Open questions
- The user must provide **project ref + URL + anon key** (and the service-role key must be available to
  the seed step via env, never committed) before this phase runs.
- `reference/data-model.md` / `api-contracts.md` / `conventions.md` still describe the **old**
  FastAPI/Cognito/S3 stack. This phase follows the *data* in data-model.md but the Supabase/RLS
  mechanics override the FastAPI mechanics. Those docs should be refreshed (separate task).

## Self-critique

**Product lens:** PASS — reference content (weeks/foods/tips/milestones) is the data backbone for Home,
Week, and Eat (3 of the 5 brief areas). The riskiest assumption (reports OCR) is M2, correctly not here;
M1's job is the walking skeleton, and seeding the lab dictionary (HGB + pregnancy range) lays the
groundwork the M2 risk test will need. No scope creep — Reports/Plan tables excluded.

**Engineering lens:** PASS — each DoD is checkable by a fresh-context agent via `supabase db push` +
anon-key queries (concrete: enum has `avoid`, week 12 = Lime). Stack-aligned (Supabase only, no FastAPI).
Sub-phase 4 (seed) is data, not a schema lock-in, so it doesn't cement choices prematurely.

**Risk lens:** Sub-phase 2 is a `⚠ irreversible` migration — marked. File boundaries are disjoint (each
sub-phase owns distinct files). RLS write-denial has an explicit negative test (anon insert rejected),
satisfying Rule 9 (a test that fails if security logic regresses). Seed idempotency is tested. **Finding
(addressed):** without local Docker, verification depends on the live project — noted in the stack note
so `/run-phase` won't assume a local DB.
**Irreversible sub-phases:** Sub-phase 2.
