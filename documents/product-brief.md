# Product Brief — Pregnancy Compass

**Date:** 2026-06-08
**Status:** Active (captured from design handoff + chat transcript; `/cmo` not run — brief supplied directly)

## One-liner
A calm, reassuring pregnancy companion for first-time moms — one place to understand their
week-by-week journey, check what's safe to eat, upload medical reports and get them explained
in plain language, and follow a personalized action plan.

## Who it serves
First-time / new moms who feel overwhelmed by scattered pregnancy information and want a single
trustworthy, gentle portal. Secondary: partners/family who want to follow along.

## The feeling (design north star)
Warm, calm, premium. Beige/cream canvas with soft periwinkle-blue + blush-pink accents (never
loud). Editorial serif (Newsreader) for numbers/headers + humanist sans (Hanken Grotesk) for UI.
Reassuring, not clinical or alarming. Low information density — interactive, not a data dump.

## Scope — 5 areas (all prototyped)
1. **Home dashboard** — reassuring hero (baby visual + fruit-size, current week, progress),
   "Can I eat this?" search entry, this-week summary, health insights, daily tip.
2. **Pregnancy Week journal** — week-by-week (scrubber 4→40): baby size/length/weight,
   development, symptoms, emotions, movement, nutrition, checkable tasks, "when to call provider."
3. **Eat & drink safety** — search any food/drink → Safe / Limit / Caution / Avoid verdict with
   guidance, plus a personalized "Good to eat this week" section tied to the user's labs.
4. **Reports** — upload medical reports (photo / PDF / camera / manual), extract lab values,
   explain each in plain language, flag out-of-range values, trend charts.
5. **Action Plan** — personalized weekly focus + only the items that genuinely need attention
   (e.g. low iron → start iron support, recheck), tests live in the Week journal, doctor questions.

## Demo anchor
Week 12 (NIPT + NT-scan era, first-trimester screening window). Sample lab: CBC with mild anemia
(Hemoglobin 10.4 g/dL, low) and borderline ferritin → drives the iron personalization.

## Current state
Frontend prototype implemented in repo: `index.html` + `app/*.jsx` (React 18 + Babel-standalone),
**all data hardcoded in `app/data.js`**. No backend, no auth, no persistence, no real upload/parse.

## What this brief is asking the CTO to plan
The **backend** to turn the prototype into a real product: data model, APIs, auth, report
upload + OCR + lab-value extraction + plain-language analysis, food-safety database, week content,
personalization engine, and the medical/compliance layer (PHI / HIPAA).

## Riskiest assumption
That we can reliably turn a photographed/PDF lab report into accurate, structured, safely-explained
lab values — accurately enough that explaining them to a pregnant user does not create harm or
false reassurance. This is both a technical (OCR/extraction accuracy) and a safety/liability risk.

## Explicit non-goals (for now)
Telehealth/provider messaging, e-commerce/supplement sales, community/social, wearable sync,
multi-language, insurance/EHR integration. Not a diagnostic device — informational + educational.
