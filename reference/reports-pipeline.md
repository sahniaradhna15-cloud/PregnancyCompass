# Reference — Reports Pipeline (the riskiest core)

**Why this doc exists:** turning a photo/PDF lab report into accurate, safely-explained structured
values is the product's hard, defensible core and its biggest safety risk. This is the canonical design
of that async pipeline (M2). **Update when:** a stage, model, confidence gate, or the
deterministic/LLM boundary changes.

## Hard rule (Rule 5 — model only for judgment)
| Stage | Who decides | Why |
|---|---|---|
| OCR (image/PDF → text + layout) | **Textract** (deterministic service) | not a language task |
| Map raw label → canonical analyte | **LLM-assisted**, validated against `lab_analytes.aliases` | fuzzy, but constrained to a closed set |
| Parse value/unit/range from text | **Code** (regex/units lib) + LLM fallback | deterministic where possible |
| Verdict: low / normal / high / borderline | **Code** vs `reference_ranges` | safety, auditable, reproducible |
| Plain-language explanation | **LLM** (drafting), optional clinician review | this is genuinely a drafting task |
The model **never** decides whether a value is normal, and **never** invents a value it didn't read.

## Pipeline stages (Celery worker)
```
submit → [1 OCR] → [2 segment] → [3 map analytes] → [4 parse values] →
         [5 normalize units] → [6 verdict] → [7 explain] → [8 gate] → analyzed | needs_review
```
1. **OCR** — pull file from S3, run Textract (`AnalyzeDocument` / tables). Store raw text + blocks.
2. **Segment** — isolate the results table rows (name | value | unit | reference range).
3. **Map analytes** — for each row, resolve `raw_name` → `lab_analytes` via alias match; LLM only for
   unmatched rows, **constrained to return a code from the dictionary or `unknown`**. Record confidence.
4. **Parse values** — extract numeric/text value, unit, printed range with code; LLM fallback for
   messy cells.
5. **Normalize units** — convert to the analyte's canonical unit; flag mismatches for review.
6. **Verdict** — compare to `reference_ranges` for the user's trimester → `low/normal/high/borderline`.
   Pure code.
7. **Explain** — LLM drafts `means / why / symptoms / foods / questions / followup` per flagged value,
   grounded in the canonical analyte + range + verdict (not free-form). Versioned prompt.
8. **Gate** — if any value has `confidence < THRESHOLD` or unit mismatch or `analyte=unknown` →
   `report.status = needs_review`, surface assisted-manual-entry (OCR pre-fills, user confirms).
   Else `analyzed`. Push-notify the client either way.

## Confidence & safety gates
- Per-value `extraction_confidence` (0–1). Below threshold → `needs_review`, not silently shown.
- A value shown to the user as a verdict must be either high-confidence auto-extracted **or**
  user-confirmed. **Never present a low-confidence guess as fact** (Rule 12 — fail loud).
- Unknown analytes are stored and shown as "we couldn't interpret this one — ask your provider," never
  dropped silently.
- Every shown explanation carries provenance (source range citation) + the standing disclaimer.

## Fallback when accuracy is low (de-risks the riskiest assumption)
If auto-extraction accuracy on the labeled corpus is below bar, ship **assisted manual entry first**:
Textract pre-fills fields, the user confirms/edits, then normalize→verdict→explain run on confirmed
data. Same downstream; only stages 3–4 become human-in-the-loop. This is the safe MVP of Reports.

## Accuracy measurement (build this alongside the pipeline)
- Labeled corpus starting from the demo CBC + urinalysis; expand with synthetic + (consented) real
  reports. Metrics: per-analyte extraction precision/recall, unit-normalization error rate,
  verdict agreement vs ground truth. Gate M2 "done" on hitting an agreed bar on the demo set.

## PHI handling in the pipeline
Report files and OCR text are PHI. Textract + Anthropic must be under BAA / zero-retention. Worker logs
record IDs and stage timings only — **never** OCR text, values, or file contents. See
`reference/compliance.md`.
