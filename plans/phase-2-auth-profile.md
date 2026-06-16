# Phase 2: Supabase Auth + pregnancy profile + derived week

**Milestone:** M1 — Walking skeleton + content data (Supabase + Vite + Vercel)
**Status:** Not started
**Estimated effort:** M

## Goal
A signed-in user has a pregnancy profile (LMP/due date) fenced by per-user RLS, and the current
pregnancy week is derived **server-side** in Postgres (never a mutable stored integer).

> **Stack note:** identity is **Supabase Auth** (`auth.users`), not Cognito. App-side profile rows key
> off `auth.uid()`. Migrations apply to the cloud project via `supabase db push`.

## Sub-phases

### Sub-phase 1: Profile tables migration  ⚠ irreversible (migration)
- **Files touched:** `supabase/migrations/0003_profiles.sql`
- **What ships:** `profiles` (PK = `id` referencing `auth.users(id)` on delete cascade; `email`, `created_at`, `updated_at`, `deleted_at`) and `pregnancy_profiles` (`user_id` FK → `auth.users(id)`, `lmp_date` **or** `due_date`, `cycle_length_days` default 28, `multiples` bool, `display_name`, `tz`, soft-delete). A check constraint requires at least one of `lmp_date`/`due_date`.
- **Definition of done:** `supabase db push` applies; FKs to `auth.users` exist; the at-least-one-date check rejects a row with both null; columns/defaults match `reference/data-model.md` (minus `cognito_sub`, which is replaced by the `auth.users` link).
- **Dependencies:** none (Phase 1 may already be applied; this is an additive migration)

### Sub-phase 2: Per-user RLS on profile tables
- **Files touched:** `supabase/migrations/0004_profile_rls.sql`
- **What ships:** RLS on `profiles` + `pregnancy_profiles` with `select/insert/update` policies scoped to `auth.uid() = user_id` (and `id` for `profiles`); a trigger so a new `auth.users` signup gets a `profiles` row.
- **Definition of done:** signed in as user A, `select`/`update` on A's own profile works; the same query for user B's `user_id` returns **zero rows** (RLS scoping test, Rule 9); anon access is denied.
- **Dependencies:** Sub-phase 1

### Sub-phase 3: Server-derived current week (SQL)
- **Files touched:** `supabase/migrations/0005_current_week.sql`
- **What ships:** a Postgres function `pregnancy_status(p_lmp date, p_due date, p_tz text)` returning `current_week`, `trimester`, `month`, `progress_pct`, `weeks_to_go` — deterministic, `current_week = floor((today_in_tz - lmp)/7)` clamped 1–42, trimester from week (≤13 T1, ≤27 T2, else T3). Exposed as an RPC.
- **Definition of done:** calling the function with `lmp = today − 84 days` returns `current_week = 12`, `trimester = 1`; an out-of-range LMP clamps to 1 or 42; result matches the prototype's `trimester()`/week math in `app/data.js`.
- **Dependencies:** Sub-phase 1

### Sub-phase 4: Auth config + demo user seed
- **Files touched:** `supabase/config.toml` (enable email OTP / magic-link auth), `supabase/seed/seed-demo-user.mjs`, `package.json` (script `seed:demo`)
- **What ships:** email-OTP auth enabled on the project, plus a seed that creates the **week-12 demo user** (LMP = 84 days before a fixed seed date) with a `pregnancy_profiles` row, anchoring the brief's demo.
- **Definition of done:** `npm run seed:demo` creates the demo user + profile; calling `pregnancy_status` RPC as that user returns `current_week = 12`; the OTP sign-in flow is enabled in `config.toml`.
- **Dependencies:** Sub-phase 2, Sub-phase 3

## Phase-level definition of done
The week-12 demo user can authenticate, and the `pregnancy_status` RPC returns `currentWeek = 12` for
them; RLS provably blocks one user from reading another's profile (negative test green).

## Out of scope
The Vite client auth UI (Phase 3), reports/PHI tables, personalization, password auth (OTP only for M1),
profile edit screens.

## Open questions
- Confirm **email OTP / magic-link** as the M1 auth method (vs password). Assumed OTP per the calm/simple UX.
- `reference/api-contracts.md` describes a FastAPI `POST /auth/exchange` + `/me/pregnancy-profile`; under
  Supabase these become `supabase.auth` + a `pregnancy_status` RPC. Contracts doc needs refresh (separate task).

## Self-critique

**Product lens:** PASS — the brief's personalization hinges on "her week, her labs"; server-derived week
is the foundation, and the week-12 demo user makes the brief's anchor reproducible. No features beyond
auth + profile + week.

**Engineering lens:** PASS — week derivation is **code/SQL, not the LLM** (Rule 5). DoDs are concrete
(week=12 for LMP−84d). Sub-phase 4 depends on 2+3 and only *uses* their outputs (no premature lock-in).
The `cognito_sub` → `auth.users` substitution is called out so the agent doesn't blindly follow the stale
data-model column.

**Risk lens:** Sub-phase 1 is `⚠ irreversible`. RLS cross-user denial is an explicit Rule-9 test that
fails if authz logic regresses. Timezone handling in week math is flagged in the function (today computed
in profile `tz`). Mental replay 1→2→3→4: tables → policies → function → demo user all compose; no corner.
**Irreversible sub-phases:** Sub-phase 1.
