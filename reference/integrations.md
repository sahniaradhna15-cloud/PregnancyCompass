# Reference — Integrations

**Why this doc exists:** every third-party the backend depends on, with its auth pattern, PHI status,
and the BAA requirement. **Update when:** a vendor, model, or auth pattern changes. A vendor that
touches PHI without a signed BAA is a compliance blocker, not a config detail.

## Anthropic Claude (LLM — judgment calls only)
- **Used for:** drafting plain-language lab explanations, fuzzy mapping of OCR'd lab names to canonical
  analytes (constrained to the dictionary), interpreting free-text food queries. **Never** for verdicts.
- **SDK:** `anthropic` (Python), called through Pydantic AI for typed/validated structured outputs.
- **Models (verify current IDs/pricing in the `claude-api` skill before wiring — do not hardcode from
  memory):** default to the latest Claude family. Tiering plan: a **Haiku**-class model for
  high-volume cheap mapping/classification, a **Sonnet**-class model for explanation drafting, escalate
  to **Opus** only for low-confidence/hard cases. Pin exact model IDs in code config, not in prose.
- **Structured output:** force tool-use / JSON schema so the model returns validated objects; reject &
  retry on schema mismatch (don't post-parse prose).
- **🔒 PHI / compliance gate:** explanations and analyte mapping send lab data (PHI) to Anthropic.
  **Before any PHI is sent:** confirm a BAA + zero-retention / no-training arrangement. Until then, the
  pipeline must run in the no-PHI fallback (manual entry, no LLM on real values). Set `prompt_version`
  on every stored explanation for auditability.
- **Cost control:** cache reference-content prompts; explanations are generated once per value and
  stored (`value_explanations`), not regenerated per view.

## AWS Textract (OCR)
- **Used for:** image/PDF lab report → text + table structure (`AnalyzeDocument`, FORMS+TABLES).
- **Auth:** IAM role on the worker (no static keys). **🔒 HIPAA-eligible under the AWS BAA.**
- **Notes:** async API for multi-page PDFs (`StartDocumentAnalysis` → poll/SNS). Feed it the S3 object
  directly. Strip/avoid storing raw OCR text longer than needed.
- *Alternatives (all HIPAA-eligible): Google Document AI, Azure Document Intelligence — pick in M2.*

## AWS Cognito (auth)
- **Used for:** user sign-up/in, JWT issuance. FastAPI validates the JWT (JWKS) per request → `users`.
- **Auth pattern:** Authorization Code + PKCE from the mobile client; backend verifies access/ID tokens.
- **🔒 HIPAA-eligible under AWS BAA.** Store only `cognito_sub` linkage app-side; email encrypted.
- *Alternative: Auth0 (BAA on enterprise) if we leave AWS.*

## AWS S3 (report file storage) 🔒
- **Used for:** uploaded report files. Presigned PUT for upload, presigned GET (short TTL) for review.
- **Config:** SSE-KMS encryption, bucket private (no public access), versioning on, lifecycle to expire
  unprocessed uploads, access logging. IAM least-privilege per service.

## Push notifications
- **Used for:** "your report is ready," gentle week/tip nudges. Expo Push (dev) → APNs (prod).
- **Rule:** notification copy **never contains PHI** (no values/diagnoses) — "Your report is ready,"
  not "Your hemoglobin is low."

## Reference medical content source (open question)
Week-by-week, food-safety, and reference-range content must be authored/reviewed by a clinician or
sourced from a licensed dataset (see master-plan open question #2). The seed from `app/data.js` is
**illustrative only** and must be clinician-reviewed before launch (Rule 12 — don't ship unreviewed
medical copy as fact).

## Rate limits & resilience
- Per-user + per-IP rate limits on API (especially upload + `/eat/ask`).
- Worker: idempotent stages, retries with backoff on Textract/Anthropic transient errors, dead-letter
  for repeated failures → `report.status = failed` with a user-safe message.
