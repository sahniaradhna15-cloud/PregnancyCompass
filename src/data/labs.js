// Reports data layer — deterministic verdicts + live read/write against Supabase.
// Gemini (via the extract-report Edge Function) only READS the image into raw values;
// everything here — the low/normal/high verdict and the explanations — is deterministic
// (Rule 5): verdict from lab_metrics ranges, explanation text from lab_interpretations.

import { planItemsFromFlagged, planFocus, planQuestions, planFoodsCta } from './planRules.js';

let _refs = null; // { metrics: [...], byKey: {key: metric}, interp: {key: {status: row}} }

export async function loadLabRefs(supabase) {
  if (_refs) return _refs;
  const [m, i] = await Promise.all([
    supabase.from('lab_metrics').select('*'),
    supabase.from('lab_interpretations').select('*'),
  ]);
  if (m.error) throw new Error('lab_metrics: ' + m.error.message);
  if (i.error) throw new Error('lab_interpretations: ' + i.error.message);
  const byKey = Object.fromEntries(m.data.map((r) => [r.key, r]));
  const interp = {};
  for (const row of i.data) {
    (interp[row.metric_key] ||= {})[row.status] = row;
  }
  _refs = { metrics: m.data, byKey, interp };
  return _refs;
}

// Deterministic verdict from the metric's reference range. No model in this path.
export function computeStatus(metric, valueNum) {
  if (metric == null || valueNum == null || Number.isNaN(valueNum)) return 'normal';
  const lo = metric.range_low != null ? Number(metric.range_low) : null;
  const hi = metric.range_high != null ? Number(metric.range_high) : null;
  if (lo != null && valueNum < lo) return 'low';
  if (hi != null && valueNum > hi) return 'high';
  return 'normal';
}

// Pick the best interpretation row for a metric+status (fall back to any non-normal row).
function interpFor(refs, key, status) {
  const set = refs.interp[key];
  if (!set) return null;
  return set[status] || set.low || set.high || set.borderline || null;
}

// Send the image to the Gemini Edge Function. Returns [{key, rawName, value, unit}].
export async function extractFromImage(supabase, imageBase64, mimeType) {
  const refs = await loadLabRefs(supabase);
  const metrics = refs.metrics.map((m) => ({ key: m.key, name: m.name, unit: m.unit }));
  const { data, error } = await supabase.functions.invoke('extract-report', {
    body: { imageBase64, mimeType, metrics },
  });
  if (error) throw new Error('extract-report: ' + (error.message || error));
  if (data?.error) throw new Error(data.error + (data.detail ? ' — ' + data.detail : ''));
  // Attach the resolved metric + a deterministic suggested status for the review screen.
  return (data?.values || []).map((v) => {
    const metric = refs.byKey[v.key] || matchByName(refs, v.rawName);
    const num = parseFloat(String(v.value).replace(/[^0-9.\-]/g, ''));
    return {
      key: metric?.key || null,
      name: metric?.name || v.rawName,
      rawName: v.rawName,
      value: v.value,
      valueNum: Number.isNaN(num) ? null : num,
      unit: v.unit || metric?.unit || '',
      status: metric ? computeStatus(metric, Number.isNaN(num) ? null : num) : 'normal',
      rangeLabel: metric?.range_label || '',
    };
  });
}

// Fallback fuzzy match if Gemini didn't resolve a canonical key.
function matchByName(refs, rawName) {
  if (!rawName) return null;
  const n = rawName.toLowerCase();
  return refs.metrics.find((m) => n.includes(m.name.toLowerCase()) || m.name.toLowerCase().includes(n)) || null;
}

// Persist a confirmed report + its values (status recomputed server-truth-side in code).
export async function saveReport(supabase, { title, lab, reportDate, week, values }) {
  const refs = await loadLabRefs(supabase);
  const { data: userRes } = await supabase.auth.getUser();
  const userId = userRes?.user?.id;
  if (!userId) throw new Error('not signed in');

  const ins = await supabase.from('lab_reports').insert({
    user_id: userId, title, lab, report_date: reportDate, week_at_report: week,
  }).select('id').single();
  if (ins.error) throw new Error('save report: ' + ins.error.message);
  const reportId = ins.data.id;

  const rows = values.filter((v) => v.name && v.value !== '' && v.value != null).map((v) => {
    const metric = v.key ? refs.byKey[v.key] : null;
    const num = v.valueNum != null ? v.valueNum : parseFloat(String(v.value).replace(/[^0-9.\-]/g, ''));
    const status = metric ? computeStatus(metric, Number.isNaN(num) ? null : num) : 'normal';
    return {
      report_id: reportId,
      metric_key: v.key || null,
      name: v.name,
      value_num: Number.isNaN(num) ? null : num,
      value_text: Number.isNaN(num) ? String(v.value) : null,
      unit: v.unit || metric?.unit || null,
      status,
    };
  });
  const vi = await supabase.from('lab_values').insert(rows);
  if (vi.error) throw new Error('save values: ' + vi.error.message);
  return reportId;
}

// Build PC.REPORTS / PC.INSIGHTS / PC.TRENDS from the signed-in user's live data.
export async function buildReportsForPC(supabase) {
  const refs = await loadLabRefs(supabase);
  const reportsRes = await supabase.from('lab_reports').select('*').order('report_date', { ascending: false });
  if (reportsRes.error) throw new Error('lab_reports: ' + reportsRes.error.message);
  const reports = reportsRes.data;
  if (!reports.length) return { REPORTS: [], INSIGHTS: [], TRENDS: {} };

  const valsRes = await supabase.from('lab_values').select('*').in('report_id', reports.map((r) => r.id));
  if (valsRes.error) throw new Error('lab_values: ' + valsRes.error.message);
  const byReport = {};
  for (const v of valsRes.data) (byReport[v.report_id] ||= []).push(v);

  const fmtDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

  const REPORTS = reports.map((r) => {
    const values = (byReport[r.id] || []).map((v) => {
      const metric = v.metric_key ? refs.byKey[v.metric_key] : null;
      const ip = v.status !== 'normal' && v.metric_key ? interpFor(refs, v.metric_key, v.status) : null;
      return {
        name: v.name,
        value: v.value_num != null ? v.value_num : v.value_text,
        unit: v.unit || '',
        range: metric?.range_label || '',
        status: v.status,
        means: ip?.means || '', why: ip?.why || '',
        symptoms: ip?.symptoms || [], foods: ip?.foods || [],
        questions: ip?.questions || [], followup: ip?.followup || '',
      };
    });
    return {
      id: r.id, title: r.title, lab: r.lab || '', date: fmtDate(r.report_date),
      week: r.week_at_report, flagged: values.filter((v) => v.status !== 'normal').length, values,
    };
  });

  // Insights = the flagged values across the latest report
  const latest = REPORTS[0];
  const INSIGHTS = (latest?.values || []).filter((v) => v.status !== 'normal').map((v) => ({
    label: v.name, value: (v.value != null ? v.value : '') + (v.unit ? ' ' + v.unit : ''),
    status: v.status, note: v.means ? v.means.slice(0, 60) : '',
  }));

  // A trend per metric (keyed by display name) across all reports that have a numeric
  // value for it, chronological. Labelled by pregnancy week when set, else by date —
  // so every upload shows up even when the Week field was left blank.
  const shortDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
  const sortedReports = [...reports].sort((a, b) => (a.report_date > b.report_date ? 1 : -1));
  const TRENDS = {};
  for (const m of refs.metrics) {
    const points = [];
    for (const r of sortedReports) {
      const v = (byReport[r.id] || []).find((x) => x.metric_key === m.key && x.value_num != null);
      if (v) points.push({ v: Number(v.value_num), label: r.week_at_report != null ? 'Wk ' + r.week_at_report : shortDate(r.report_date) });
    }
    if (points.length) TRENDS[m.name] = { key: m.key, unit: m.unit, target: m.range_label, points, dir: 'watch' };
  }

  return { REPORTS, INSIGHTS, TRENDS };
}

// Build PC.PLAN from the signed-in user's latest report. The action items are
// generated deterministically from the flagged values (planRules.js) and reconciled
// into the plan_items table so a ticked-off item survives reload and a value that
// has since normalised stops nagging. Runs inside buildPC, which re-runs after every
// report save — so the Plan tab refreshes the moment a report changes (Reports→Plan loop).
export async function buildPlanForPC(supabase) {
  const refs = await loadLabRefs(supabase);
  const { data: userRes } = await supabase.auth.getUser();
  const userId = userRes?.user?.id;
  if (!userId) throw new Error('not signed in');

  const repRes = await supabase.from('lab_reports').select('id, report_date, created_at');
  if (repRes.error) throw new Error('lab_reports: ' + repRes.error.message);
  const reports = repRes.data;

  // Flag the most-recent value PER metric across all reports — not a single "latest
  // report". Reports can share a date, and a partial upload can omit a metric; taking
  // each metric's newest reading (report_date then created_at as tiebreak) is
  // deterministic and means a value that was re-measured as normal correctly resolves.
  let flagged = [];
  if (reports.length) {
    const recency = Object.fromEntries(reports.map((r) => [r.id, (r.report_date || '') + '|' + (r.created_at || '')]));
    const valsRes = await supabase.from('lab_values').select('*').in('report_id', reports.map((r) => r.id));
    if (valsRes.error) throw new Error('lab_values: ' + valsRes.error.message);
    const latestByMetric = {};
    for (const v of valsRes.data) {
      if (!v.metric_key) continue;
      const cur = latestByMetric[v.metric_key];
      if (!cur || recency[v.report_id] > recency[cur.report_id]) latestByMetric[v.metric_key] = v;
    }
    flagged = Object.values(latestByMetric).filter((v) => v.status && v.status !== 'normal');
  }

  const desired = planItemsFromFlagged(refs, flagged);
  const attention = await reconcilePlanItems(supabase, userId, desired);

  return {
    PLAN: {
      focus: planFocus(refs, flagged),
      attention,
      questions: planQuestions(refs, flagged),
      foodsCta: planFoodsCta(flagged),
    },
  };
}

// Make the persisted rule items in plan_items match the freshly-computed `desired` set,
// preserving each item's done state across regenerations. Keyed by the stable `source`
// slug. Writes only what actually changed — a returning user with an unchanged report
// triggers a single read and zero writes. Manual (non-rule) items are left untouched.
async function reconcilePlanItems(supabase, userId, desired) {
  const exRes = await supabase.from('plan_items').select('*').eq('user_id', userId).like('source', 'rule:%');
  if (exRes.error) throw new Error('plan_items read: ' + exRes.error.message);
  const existing = exRes.data;
  const bySource = Object.fromEntries(existing.map((r) => [r.source, r]));
  const desiredSources = new Set(desired.map((d) => d.source));

  // Insert rule items that don't exist yet; keep the returned rows for the response.
  const toInsert = desired
    .filter((d) => !bySource[d.source])
    .map((d) => ({ user_id: userId, source: d.source, label: d.label, meta: d.meta, done: false, resolved: false }));
  if (toInsert.length) {
    const r = await supabase.from('plan_items').insert(toInsert).select('*');
    if (r.error) throw new Error('plan_items insert: ' + r.error.message);
    for (const row of r.data) bySource[row.source] = row;
  }

  // Update drifted label/meta; re-surface an item whose value is flagged again
  // (and reset its done — it's a fresh occurrence, not the one they already handled).
  for (const d of desired) {
    const ex = bySource[d.source];
    if (!ex) continue;
    const patch = {};
    if (ex.label !== d.label) patch.label = d.label;
    if ((ex.meta || '') !== (d.meta || '')) patch.meta = d.meta;
    if (ex.resolved) { patch.resolved = false; patch.done = false; }
    if (Object.keys(patch).length) {
      const r = await supabase.from('plan_items').update(patch).eq('id', ex.id);
      if (r.error) throw new Error('plan_items update: ' + r.error.message);
      Object.assign(ex, patch);
    }
  }

  // Resolve rule items that no longer apply (value normalised or dropped from the latest report).
  const toResolve = existing.filter((r) => !r.resolved && !desiredSources.has(r.source)).map((r) => r.id);
  if (toResolve.length) {
    const r = await supabase.from('plan_items').update({ resolved: true }).in('id', toResolve);
    if (r.error) throw new Error('plan_items resolve: ' + r.error.message);
  }

  // Return the live rows in the deterministic priority order of `desired`.
  return desired.map((d) => {
    const row = bySource[d.source];
    return { id: row.id, label: row.label, meta: row.meta, done: !!row.done, source: row.source };
  });
}

// Persist a single item's done state (called from the Plan tab checkbox toggle).
export async function togglePlanItem(supabase, id, done) {
  const r = await supabase.from('plan_items').update({ done }).eq('id', id);
  if (r.error) throw new Error('plan_items toggle: ' + r.error.message);
}
