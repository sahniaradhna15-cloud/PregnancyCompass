# Phase 4: Frontend wiring to live backend

**Milestone:** M1 — Walking skeleton + content API
**Status:** Not started
**Estimated effort:** M

## Goal
The existing prototype renders Home, Week, and Eat from the live backend instead of hardcoded
`app/data.js`; Reports and Plan stay on local data until M2/M3. (Wires the prototype as-is — the Expo/RN
migration is a later decision, master-plan open Q1.)

## Sub-phases

### Sub-phase 1: API client + config + dev auth token
- **Files touched:** `app/api.js`, `app/config.js`, `index.html` (load the two new scripts before the
  babel components)
- **What ships:** a small fetch wrapper (base URL from config, attaches `Authorization: Bearer`,
  maps the standard error shape, JSON helpers) and a dev mechanism to obtain/paste a token for local use.
- **Definition of done:** from the running web app, `await api.get('/health')` resolves `{status:"ok"}`
  against the local backend and an authed call sends the bearer header (verified in the network panel /
  a console smoke). Manual smoke (browser) — flagged as UI verification.
- **Dependencies:** Phase 3 complete

### Sub-phase 2: Wire Week + Home to the week API
- **Files touched:** `app/screen-home.jsx`, `app/screen-week.jsx`
- **What ships:** Home and Week fetch `GET /home` and `GET /weeks/{n}` (loading + error states); the
  Tweaks week scrubber drives `/weeks/{n}`; these two screens no longer read `PC.week()`/home data from
  `data.js`.
- **Definition of done:** Home + Week render week-12 content from the backend; scrubbing to week 32
  fetches `/weeks/32` and updates size/dev/tasks; toggling a task PATCHes and persists across reload.
  Verified by a Puppeteer/headless screenshot pass (same method used in design verification) showing
  live data.
- **Dependencies:** Sub-phase 1

### Sub-phase 3: Wire Eat search + foods + recommendations
- **Files touched:** `app/screen-eat.jsx`
- **What ships:** Eat uses `GET /foods` (debounced search + category pills), `GET /foods/{slug}` for the
  detail sheet, and `GET /eat/recommendations` for "Good to eat this week."
- **Definition of done:** Eat list, search (type "papaya" → result), detail (Wine → Avoid + guidance),
  and the recommendation block all come from the backend. Headless screenshot confirms parity with the
  prototype's Eat tab.
- **Dependencies:** Sub-phase 1 (independent of Sub-phase 2)

### Sub-phase 4: Retire data.js for migrated screens + loading polish
- **Files touched:** `app/data.js` (remove/guard the week/food/home content now served by API; keep
  ONLY Reports/Plan data with a clear "still local until M2/M3" comment), `app/screen-home.jsx`,
  `app/screen-week.jsx`, `app/screen-eat.jsx` (remove local fallbacks, add loading skeletons)
- **What ships:** Home/Week/Eat depend solely on the API; Reports/Plan still render from the trimmed
  local data; consistent loading/empty states.
- **Definition of done:** grep shows Home/Week/Eat no longer reference the removed `data.js` content;
  with the backend running, **all five tabs still load** (Home/Week/Eat live, Reports/Plan local) —
  confirmed by the 5-tab headless screenshot pass; with the backend stopped, migrated screens show an
  error state (not a crash).
- **Dependencies:** Sub-phases 2, 3

## Phase-level definition of done
With the backend + DB running and a valid token, the prototype renders Home, Week, and Eat from live
APIs (no `data.js` for those), task ticks persist server-side, and all five tabs load without crashing
— verified by a headless screenshot pass across the tabs.

## Out of scope
Reports and Plan stay on local `data.js` (Reports = M2, personalized Plan = M3). No Expo/React Native
migration (master-plan open Q1). No production auth/login UX — dev token mechanism only.

## Open questions
- Dev auth: simplest local token source (Cognito hosted UI vs a backend dev-only `/auth/dev-token`
  endpoint guarded by env) — pick before Sub-phase 1. Recommendation: env-guarded dev-token endpoint.
- Confirm we wire the existing web prototype now and defer Expo (master-plan Q1) — assumed yes for M1.

## Self-critique

**Product lens:** PASS — completes the M1 MVP: the brief's Home/Week/Eat experiences now run on real,
server-owned content, proving the end-to-end product loop minus Reports/Plan (correctly deferred). No
out-of-brief features. Riskiest assumption (reports) is M2; this phase deliberately leaves Reports local
rather than half-building it.

**Engineering lens:** Mostly PASS with one accepted deviation — DoDs lean on **manual/headless-screenshot
smoke** rather than unit tests, because these are prototype UI changes (React+Babel in-browser, no test
runner). Flagged per the skill (UI smoke acceptable). The screenshot pass is concrete and repeatable
(the exact method used in the design-verification step). No new backend stack introduced; this wires the
existing prototype, consistent with master-plan M1 ("the prototype runs against the live backend").

**Risk lens:** Sub-phase 4 edits the same screen files as Sub-phases 2 & 3 and trims `data.js` — this is
the one real file-boundary overlap, handled by making 4 depend on 2 + 3 (strictly sequential, runs last).
Removing `data.js` content is reversible (git) and guarded (Reports/Plan data retained). Simulating
1→2→3→4: 4 removes fallbacks only after 2+3 have moved Home/Week/Eat onto the API, so nothing it deletes
is still in use — order holds. ⚠ Sub-phase 4 deletes code other screens *could* import, so its DoD
explicitly checks all five tabs still load.
**Irreversible sub-phases:** none (all changes are git-reversible; no DB/migration in this phase).
