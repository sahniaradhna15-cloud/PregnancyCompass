// Deterministic Plan-tab personalization (Rule 5 — no model in this path).
//
// Input: the loaded lab refs ({ byKey, interp }) + the flagged lab_values from the
// user's latest report (status !== 'normal'). Output: the action items, weekly focus,
// doctor questions and food CTA that the Plan tab renders. All of the *content* is
// already authored in lab_interpretations; these functions just decide WHICH of it to
// show, in what order, and the short imperative action label per flagged metric.

// Clinical-attention order — what we surface first when several values are flagged.
// Glucose/thyroid lead because they change care management; iron stores next; the
// vitamin/folate "top up your supplement" items are lowest urgency.
const METRIC_PRIORITY = [
  'glucose', 'tsh', 'platelets', 'wbc', 'hemoglobin', 'ferritin', 'hematocrit', 'folate', 'vitamin_d',
];

// The one deterministic rule layer: a clean imperative label per metric+status.
// Everything else (meta, why, questions, foods) comes from the authored interpretation.
const PLAN_ACTIONS = {
  hemoglobin: { low: 'Start iron support as advised', borderline: 'Boost iron-rich foods' },
  ferritin: { low: 'Start iron support as advised', borderline: 'Boost iron-rich foods' },
  hematocrit: { low: 'Start iron support as advised' },
  folate: { low: 'Start folic acid as advised' },
  vitamin_d: { low: 'Start a daily vitamin D supplement' },
  glucose: { high: 'Start blood-sugar–friendly eating', borderline: 'Watch carbs and portion sizes' },
  tsh: { high: 'Follow up on your thyroid with your doctor', low: 'Follow up on your thyroid with your doctor' },
  platelets: { low: 'Ask your doctor about your platelet count', high: 'Ask your doctor about your platelet count' },
  wbc: { high: 'Ask your doctor about your white-cell count', low: 'Ask your doctor about your white-cell count' },
};

function priorityIndex(key) {
  const i = METRIC_PRIORITY.indexOf(key);
  return i === -1 ? METRIC_PRIORITY.length : i;
}

// Stable, deterministic ordering for a set of flagged values.
function orderByPriority(flagged) {
  return [...flagged].sort((a, b) => {
    const d = priorityIndex(a.metric_key) - priorityIndex(b.metric_key);
    return d !== 0 ? d : String(a.metric_key).localeCompare(String(b.metric_key));
  });
}

// Best interpretation row for a metric+status (fall back to any non-normal row).
function interpFor(refs, key, status) {
  const set = refs.interp[key];
  if (!set) return null;
  return set[status] || set.low || set.high || set.borderline || null;
}

function actionLabel(key, status, metric) {
  return PLAN_ACTIONS[key]?.[status] || `Follow up on ${(metric?.name || key)} with your doctor`;
}

// "Your hemoglobin is low (10.4 g/dL)" — used as item meta when the interpretation
// has no short note authored.
function valueMeta(metric, v, status) {
  const name = metric?.name || v.name || 'This value';
  const num = v.value_num != null ? v.value_num : v.value_text;
  const unit = v.unit || metric?.unit || '';
  const reading = num != null && num !== '' ? ` (${num}${unit ? ' ' + unit : ''})` : '';
  return `${name} is ${status}${reading}`;
}

// Desired rule-sourced action items, in priority order. Duplicate action labels are
// collapsed so "low hemoglobin" + "low ferritin" → ONE "Start iron support" item
// (don't make the user tick the same advice twice). The first (highest-priority)
// metric to claim a label wins; `source` is a stable slug for persistence/reconcile.
export function planItemsFromFlagged(refs, flagged) {
  const items = [];
  const seenLabel = new Set();
  for (const v of orderByPriority(flagged)) {
    const metric = refs.byKey[v.metric_key];
    if (!metric) continue;
    const label = actionLabel(v.metric_key, v.status, metric);
    if (seenLabel.has(label)) continue;
    seenLabel.add(label);
    const interp = interpFor(refs, v.metric_key, v.status);
    items.push({
      source: `rule:${v.metric_key}:${v.status}`,
      label,
      meta: interp?.note || valueMeta(metric, v, v.status),
      key: v.metric_key,
      status: v.status,
    });
  }
  return items;
}

// This week's focus = the single highest-priority flagged value, expressed as the
// action to take + the authored "why". Gentle default when nothing is flagged.
export function planFocus(refs, flagged) {
  const top = orderByPriority(flagged)[0];
  if (!top) {
    return {
      title: "This week's focus",
      text: 'Nothing from your reports needs action right now.',
      why: 'When you upload a new report, anything that needs your attention will show up here automatically.',
    };
  }
  const metric = refs.byKey[top.metric_key];
  const interp = interpFor(refs, top.metric_key, top.status);
  return {
    title: "This week's focus",
    text: actionLabel(top.metric_key, top.status, metric),
    why: interp?.why || interp?.means || `${metric?.name || 'This value'} is outside the usual pregnancy range — worth following up.`,
  };
}

// Doctor questions = union of the authored questions across flagged metrics, in
// priority order, de-duplicated, capped so the list stays scannable.
export function planQuestions(refs, flagged, cap = 5) {
  const out = [];
  const seen = new Set();
  for (const v of orderByPriority(flagged)) {
    const interp = interpFor(refs, v.metric_key, v.status);
    for (const q of interp?.questions || []) {
      const k = String(q).trim().toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(q);
      if (out.length >= cap) return out;
    }
  }
  return out;
}

// Label for the "find foods" shortcut, or null to hide it when nothing is flagged.
export function planFoodsCta(flagged) {
  const keys = new Set(flagged.map((v) => v.metric_key));
  if (keys.has('hemoglobin') || keys.has('ferritin') || keys.has('hematocrit')) return 'Find iron-rich foods';
  return flagged.length ? 'Find foods that can help' : null;
}
