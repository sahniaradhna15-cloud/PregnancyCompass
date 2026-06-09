# Reference — Data Model

**Why this doc exists:** the backend's job is to replace the hardcoded `app/data.js` with real,
queryable, personalized data. This is the canonical schema every API and the reports pipeline read/write.
**Update when:** a table/column/enum changes, or a new content type is added. Keep in lockstep with
`reference/api-contracts.md`.

## Conventions
- Postgres. `snake_case` tables/columns. UUID v7 PKs (`id`). `created_at`/`updated_at` timestamptz on
  every table. Soft-delete (`deleted_at`) on user-owned rows. All timestamps UTC.
- **PHI tables** are marked 🔒 — see `reference/compliance.md` for handling (encryption, audit, access).
- Reference/content tables are non-PHI, versioned, read-mostly, clinician-editable.

## Entities

### Identity & profile
- **`users`** 🔒 — `id`, `cognito_sub` (unique), `email` (encrypted), `created_at`, `deleted_at`.
  Auth lives in Cognito; this row is the app-side identity + link.
- **`pregnancy_profiles`** 🔒 — `id`, `user_id` FK, `lmp_date` (last menstrual period) **or**
  `due_date` (one is source of truth; the other derived), `cycle_length_days` (default 28),
  `multiples` bool, `display_name`, `tz`. **Current week is computed server-side** from `lmp_date`,
  never stored as a mutable number (avoids drift). `current_week = floor((today - lmp_date)/7)`,
  clamped 1–42.

### Reference content (non-PHI, versioned)
- **`week_content`** — `week` (4–40, unique per `version`), `summary`, `dev_bullets` jsonb,
  `fruit_name`, `length_cm`, `weight_g`, `version`, `published` bool. Mirrors `FRUIT`/`LEN_CM`/`WT_G`/
  `WEEK_TEXT` from `data.js`. Client derives inches/oz + progress; or API returns both.
- **`trimester_content`** — `trimester` (1–3), `symptoms` jsonb, `emotions` jsonb, `movement` jsonb,
  `nutrition` jsonb, `redflags` jsonb, `version`. Mirrors `TRIM`.
- **`week_tasks`** — `id`, `week_range` int4range, `type` enum(`test`,`scan`,`labs`,`ask`,`visit`),
  `label`, `note`, `default_done` bool, `version`. Mirrors `weekTasks()`. (Per-user completion is
  `user_task_status`.)
- **`milestones`** — `id`, `trimester`, `label`, `week_range`, `order`, `version`. Mirrors `MILESTONES`.
  Per-user status (done/due/upcoming) computed from profile week + `user_milestone_status`.
- **`tips`** — `id`, `text`, `trimester` (nullable = any), `version`.
- **`foods`** — `id`, `name`, `slug` (unique), `category` enum, `emoji`, `status`
  enum(`safe`,`moderation`,`caution`,`avoid`), `short`, `guidance`, `why`, `serving`, `trimester_note`,
  `alts` jsonb, `benefits` jsonb, `search_tsv` tsvector (FTS), `version`. Mirrors `FOODS`. **`status`
  is authored data, never LLM-derived.**
- **`lab_analytes`** — canonical lab dictionary. `id`, `code` (e.g. `HGB`), `name` (`Hemoglobin`),
  `unit`, `aliases` jsonb (OCR/lab name variants → for fuzzy mapping), `category`. The extraction
  pipeline maps messy report text to one of these.
- **`reference_ranges`** — `id`, `analyte_id` FK, `population` enum(`pregnancy_t1`,`pregnancy_t2`,
  `pregnancy_t3`,`general`), `low`, `high`, `unit`, `source` (citation), `version`. Drives the
  deterministic low/normal/high verdict. (Demo: HGB pregnancy low ~11.0.)

### User health data (PHI 🔒)
- **`reports`** 🔒 — `id`, `user_id`, `title`, `lab_name`, `report_date`, `week_at_report`,
  `source` enum(`photo`,`pdf`,`camera`,`manual`), `file_key` (S3, nullable for manual),
  `status` enum(`uploaded`,`processing`,`extracted`,`needs_review`,`analyzed`,`failed`),
  `flagged_count`, `error`. One row per uploaded document.
- **`lab_values`** 🔒 — `id`, `report_id` FK, `analyte_id` FK (nullable until mapped), `raw_name`
  (as OCR'd), `value_num`, `value_text`, `unit`, `range_low`, `range_high`,
  `status` enum(`normal`,`low`,`high`,`borderline`), `extraction_confidence` float,
  `needs_review` bool, `explanation_id` FK. The structured output of the pipeline.
- **`value_explanations`** 🔒 — `id`, `lab_value_id`, `means`, `why`, `symptoms` jsonb, `foods` jsonb,
  `questions` jsonb, `followup`, `model`, `prompt_version`, `reviewed_by` (nullable). LLM-drafted,
  optionally clinician-reviewed. Separated so re-generation never mutates the measured value.
- **`user_task_status`** 🔒 — `user_id`, `week_task_id`, `done`, `done_at`. Per-user week-journal ticks.
- **`user_milestone_status`** 🔒 — `user_id`, `milestone_id`, `status`, `completed_at`.
- **`action_items`** 🔒 — `id`, `user_id`, `kind` enum(`attention`,`question`), `label`, `meta`,
  `source` (e.g. `rule:low_hemoglobin`), `done`, `week_generated`. Output of the personalization rules.

### Personalization (rules as data)
- **`personalization_rules`** — `id`, `slug` (e.g. `low_hemoglobin`), `condition` jsonb (e.g.
  `{analyte:"HGB", op:"<", ref:"low"}`), `emits` jsonb (action_items + food slugs + focus text),
  `priority`, `enabled`. Deterministic engine evaluates these against a user's latest `lab_values` +
  week. **No model in this path.**

## Key relationships
```
users 1─1 pregnancy_profiles
users 1─N reports 1─N lab_values N─1 lab_analytes 1─N reference_ranges
lab_values 1─1 value_explanations
users 1─N action_items   (generated by personalization_rules from lab_values + week)
foods, week_content, trimester_content, milestones, tips  = shared reference content
```

## Audit (PHI access)
- **`audit_log`** 🔒 — `id`, `actor_user_id`, `action`, `resource_type`, `resource_id`, `ip`, `at`.
  Append-only. Every read/write of PHI (reports, lab_values, profile) writes one row. See compliance doc.

## Migrating `app/data.js` → DB (M1 seed)
`FRUIT/LEN_CM/WT_G/WEEK_TEXT`→`week_content`; `TRIM`→`trimester_content`; `weekTasks()`→`week_tasks`;
`MILESTONES`→`milestones`; `TIPS`→`tips`; `FOODS`→`foods`; `EAT_RECO`→derived by rules, not stored;
`INSIGHTS/REPORTS/TRENDS`→ become real per-user `reports`/`lab_values`; `PLAN`→ rules + `action_items`.
Build a seed script + a small labeled report corpus for M2 accuracy testing.
