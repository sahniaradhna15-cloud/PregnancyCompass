# Reference — Compliance (PHI / HIPAA)

**Why this doc exists:** Pregnancy Compass stores and interprets a user's medical reports and health
profile — this is **Protected Health Information (PHI)**. Getting this wrong is a legal/ethical
failure, not a bug. This doc is the standing checklist every PHI-touching phase must satisfy.
**Update when:** a new data type, processor, or data flow is introduced.

> Not legal advice. Engage qualified counsel + a HIPAA compliance review before launch. This captures
> the engineering obligations so we build correctly from day one rather than retrofitting.

## What counts as PHI here (🔒)
Report files, OCR text, extracted lab values + explanations, pregnancy profile (LMP/due date,
multiples), any health-derived personalization (e.g. "low hemoglobin"), and the identifiers tying them
to a person (email, name, user id). Tables marked 🔒 in `reference/data-model.md`.

## Core obligations
1. **BAA with every processor that touches PHI** — AWS (RDS, S3, Textract, Cognito), Anthropic, push
   provider. **No PHI may flow to a vendor before its BAA is signed.** This gates M2 (LLM on labs).
2. **Encryption** — TLS 1.2+ in transit everywhere; at rest: RDS encryption, S3 SSE-KMS, encrypt
   sensitive columns (email) app-side. KMS-managed keys, rotation enabled.
3. **Access control** — least privilege IAM per service; app-level authz so a user can only ever reach
   their own PHI (every report/lab/plan query is scoped by `user_id` from the JWT — enforce in a shared
   data-access layer, not per-endpoint). No broad "admin reads all" without audit + justification.
4. **Audit logging** — append-only `audit_log` row for every PHI read/write (who, what, when, where).
   Tamper-evident, retained per policy.
5. **No PHI in logs / analytics / errors / notifications** — log IDs and stage names, never values,
   names, OCR text, or file contents. Error messages to the client are PHI-free. Scrub before any
   third-party telemetry; prefer privacy-respecting analytics with no PHI at all.
6. **Data lifecycle** — retention policy + user-initiated **export** and **deletion** (soft-delete then
   hard-purge across DB + S3 + backups within the policy window). Expire unprocessed uploads.
7. **Minimum necessary** — only collect/send what a stage needs (e.g. send Textract the file, send the
   LLM the analyte + range + verdict for explanation drafting — not the whole profile).
8. **Breach readiness** — monitoring/alerting on anomalous PHI access; documented incident response.

## Product-safety obligations (medical content)
- **Not a diagnostic/medical device.** Every medical surface (lab explanations, food verdicts, action
  plan, red-flag callouts) carries a clear disclaimer: informational only, confirm with your provider.
- **Provenance** — explanations cite the source reference range; food/week content is versioned and
  **clinician-reviewed before publish** (`published` flag + `reviewed_by`).
- **Fail loud, never falsely reassure** — low-confidence extractions go to review, not shown as fact;
  unknown values are surfaced honestly. The app must never imply "you're fine" from data it didn't
  reliably read (Rule 12).
- **Deterministic verdicts** — safety/normalcy decisions are code against reviewed ranges, never the
  LLM (see `reports-pipeline.md`).

## Engineering checklist (every PHI phase must pass)
- [ ] New PHI path? processor has a signed BAA.
- [ ] Encrypted in transit + at rest; secrets in a manager, not code.
- [ ] Access scoped to `user_id`; authz tested (a user cannot read another's report).
- [ ] `audit_log` written on PHI read/write.
- [ ] No PHI in logs, errors, notifications, or analytics (grep the diff).
- [ ] Disclaimer + provenance on any medical content shown.
- [ ] Deletion/export still correct for the new data.
