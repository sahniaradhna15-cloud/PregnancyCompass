# Phase 3: Vite app scaffold + supabase-js data layer

**Milestone:** M1 — Walking skeleton + content data (Supabase + Vite + Vercel)
**Status:** Not started
**Estimated effort:** L

## Goal
The prototype runs as a real compiled **Vite + React + TypeScript** PWA (no in-browser Babel), with a
typed `supabase-js` data layer that fetches reference content and exposes the signed-in session — but
screens still render as before (wiring happens in Phase 4).

> **Stack note:** reuse the existing component logic in `app/*.jsx`; port it into `src/` as compiled
> TSX. Keep the OKLCH theme tokens and the plain `<img>` baby image (see `reference/stack-notes.md`).

## Sub-phases

### Sub-phase 1: Vite + React + TS scaffold (port prototype)
- **Files touched:** `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` (new Vite entry), `src/main.tsx`, `src/App.tsx`, `src/screens/*.tsx`, `src/components/*.tsx`, `src/styles.css` (ported from `app/`)
- **What ships:** the prototype UI (Home/Week/Eat/Reports/Plan tabs + iOS frame) rendering from a Vite dev server, still fed by a ported local copy of the `data.js` content (not Supabase yet).
- **Definition of done:** `npm run dev` serves the app; `npm run build` succeeds with no type errors; Home renders the week-12 hero with no console errors; the old `index.html`/babel-standalone path is replaced.
- **Dependencies:** none

### Sub-phase 2: supabase-js client + env
- **Files touched:** `src/lib/supabase.ts`, `.env.local`, `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), `src/lib/types.ts`
- **What ships:** a singleton Supabase browser client built from `VITE_` env vars, with generated/handwritten DB types.
- **Definition of done:** the client initializes from env; a smoke query `supabase.from('foods').select('id').limit(1)` returns data (not an auth/config error) against the seeded project; missing env throws a clear startup error (fail loud, Rule 12).
- **Dependencies:** Sub-phase 1 (and Phase 1 seeded data)

### Sub-phase 3: Typed data layer (camelCase mappers)
- **Files touched:** `src/data/content.ts`, `src/data/mappers.ts`, `src/data/content.test.ts`
- **What ships:** async fetchers `getWeek(n)`, `getFoods({q,category})`, `getFood(slug)`, `getMilestones()`, `getTips()`, `getTrimester(t)` that query Supabase and map `snake_case` → the prototype's `camelCase` JSON shapes (`lengthIn`, `weightDisp`, `doctorQuestions`) per `reference/api-contracts.md`; derived fields (inches, oz, progress) computed client-side as in `data.js`.
- **Definition of done:** vitest: `getWeek(12)` resolves `{ fruit:'Lime', lengthCm:5.4, lengthIn:2.1, trimester:1 }`; `getFoods({q:'...'})` hits Postgres FTS and returns `{status}` badges; a mapper test fails if a snake→camel key is dropped (Rule 9 — encodes the contract, not just shape).
- **Dependencies:** Sub-phase 2

### Sub-phase 4: Auth/session context + login gate
- **Files touched:** `src/auth/SessionProvider.tsx`, `src/auth/useSession.ts`, `src/screens/Login.tsx`, `src/App.tsx` (wrap in provider + gate)
- **What ships:** a session context over `supabase.auth` (email OTP), a minimal login screen, and `currentWeek` resolved from the `pregnancy_status` RPC for the signed-in user.
- **Definition of done:** unauthenticated → Login screen; after OTP sign-in as the demo user, the session populates and `useSession().currentWeek === 12`; sign-out returns to Login. (Manual smoke for the UI; the RPC value is asserted in a test.)
- **Dependencies:** Sub-phase 3

## Phase-level definition of done
`npm run build` passes; the Vite app boots; the demo user signs in via OTP; the data layer fetches
week 12 = Lime from Supabase (test green). Screens still show data (Phase 4 swaps each screen's source).

## Out of scope
Wiring individual screens to the data layer (Phase 4), Reports upload, Plan personalization, Vercel
deploy config, push notifications, native wrapper.

## Open questions
- Confirm the prototype's `React.createElement` components port cleanly to TSX (they should — same React).
  If any web-component bits (`image-slot.js`) resist, keep the plain `<img>` per stack-notes and drop the
  custom element.

## Self-critique

**Product lens:** PASS — this stands up the actual product shell (the brief's 5 areas) on a real
build toolchain and real auth. No new features; it's the skeleton the brief asks for. The calm/premium
design (OKLCH tokens, serif numerals) is explicitly preserved.

**Engineering lens:** Finding (addressed) — original draft folded "scaffold" and "data layer" into one
sub-phase; split so the data layer (3) is independently testable and auth (4) builds on it. DoDs are
fresh-context-checkable (`npm run build`, `getWeek(12).fruit === 'Lime'`). Stack-aligned: Vite + supabase-js
only, no FastAPI client.

**Risk lens:** No irreversible changes (no migrations here). File boundaries disjoint per sub-phase. Rule-9
tests live in the data layer (mapper drop-detection) and auth (currentWeek === 12). Replacing `index.html`
is the one destructive edit — the old prototype remains in git history and `app/*.jsx` is the port source,
so it's recoverable. Mental replay 1→2→3→4: scaffold → client → fetchers → session compose cleanly.
**Irreversible sub-phases:** none.
