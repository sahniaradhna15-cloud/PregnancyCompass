// Rebuild window.PC's reference content from Supabase so the existing prototype
// components render LIVE data instead of hardcoded app/data.js.
//   Wired to Supabase (M1): week(), FOODS, MILESTONES, TIPS  → Home / Week / Eat.
//   Still prototype demo data (M2/M3): INSIGHTS, REPORTS, TRENDS, PLAN, EAT_RECO.
// The shape returned is identical to app/data.js, so no screen needs changing.

import { buildReportsForPC, buildPlanForPC } from './labs.js';

export async function buildPC(supabase, currentWeek = 12) {
  const base = window.PC;                 // original PC from legacy/data.js (kept for fallbacks + helpers)
  const origWeek = base.week.bind(base);  // for doctorQs + default tasks fallback
  const { inches, ozLb, monthOf, trimester: trimOf } = base;

  const [weeks, trims, tasks, foods, miles, tips] = await Promise.all([
    supabase.from('week_content').select('*'),
    supabase.from('trimester_content').select('*'),
    supabase.from('week_tasks_tpl').select('*'),
    supabase.from('foods').select('*'),
    supabase.from('milestone_templates').select('*'),
    supabase.from('tips').select('*'),
  ]);
  for (const r of [weeks, trims, tasks, foods, miles, tips]) {
    if (r.error) throw new Error('Supabase read failed: ' + r.error.message);
  }
  if (!weeks.data.length) {
    throw new Error('No reference content returned — are you signed in? (reference tables require an authenticated session)');
  }

  const weekBy = Object.fromEntries(weeks.data.map((w) => [w.week, w]));
  const trimBy = Object.fromEntries(trims.data.map((t) => [t.trimester, t]));
  const taskRows = tasks.data;

  function week(w) {
    w = Math.max(4, Math.min(40, w | 0));
    const row = weekBy[w] || {};
    const t = row.trimester || trimOf(w);
    const tc = trimBy[t] || {};
    let wkTasks = taskRows
      .filter((r) => (r.week_from == null || w >= r.week_from) && (r.week_to == null || w <= r.week_to))
      .sort((a, b) => (a.sort || 0) - (b.sort || 0))
      .map((r) => ({ type: r.type, label: r.label, note: r.note, done: !!r.default_done }));
    if (!wkTasks.length) wkTasks = origWeek(w).tasks;  // prototype default for weeks outside seeded ranges
    const lc = row.length_cm != null ? Number(row.length_cm) : null;
    const wg = row.weight_g != null ? Number(row.weight_g) : null;
    return {
      n: w, month: monthOf(w), trimester: t,
      fruit: row.fruit || 'Growing fast',
      lengthCm: lc, lengthIn: lc != null ? inches(lc) : null,
      weightG: wg, weightDisp: wg != null ? ozLb(wg) : null,
      progress: Math.round((w / 40) * 100),
      summary: row.summary || `Your baby keeps growing and maturing this week — about the size of a ${(row.fruit || 'small fruit').toLowerCase()}.`,
      dev: row.dev || [],
      symptoms: tc.symptoms || [], emotions: tc.emotions || [],
      movement: tc.movement || {}, nutrition: tc.nutrition || {},
      redflags: tc.redflags || [],
      tasks: wkTasks,
      doctorQs: origWeek(w).doctorQs,
    };
  }

  const FOODS = foods.data.map((f) => ({
    name: f.name, cat: f.category, emoji: f.emoji, status: f.status,
    short: f.short, guidance: f.guidance, why: f.why, serving: f.serving,
    trimester: f.trimester, alts: f.alts || [], benefits: f.benefits || [], slug: f.slug,
    aliases: f.aliases || [],
  }));

  const msStatus = (m) => {
    if (m.week_to != null && currentWeek > m.week_to) return 'done';
    if ((m.week_from == null || currentWeek >= m.week_from) && (m.week_to == null || currentWeek <= m.week_to)) return 'due';
    return 'upcoming';
  };
  const MILESTONES = [...miles.data]
    .sort((a, b) => (a.sort || 0) - (b.sort || 0))
    .map((m) => ({ trim: m.trimester, label: m.label, weeks: m.weeks_label, status: msStatus(m) }));

  const TIPS = [...tips.data].sort((a, b) => (a.id || 0) - (b.id || 0)).map((t) => t.body);

  // Reports/Insights/Trends come live from the user's lab_* rows (Gemini-extracted, user-confirmed).
  // Empty for a user with no reports yet — that's correct. Fall back to demo data only on error.
  let reports = { REPORTS: base.REPORTS, INSIGHTS: base.INSIGHTS, TRENDS: base.TRENDS };
  try {
    reports = await buildReportsForPC(supabase);
  } catch (e) {
    console.warn('reports load failed; keeping demo data:', e?.message || e);
  }

  // PLAN comes live from the user's flagged labs (deterministic rules → plan_items).
  // Fall back to the demo plan only on error.
  let plan = { PLAN: base.PLAN };
  try {
    plan = await buildPlanForPC(supabase);
  } catch (e) {
    console.warn('plan load failed; keeping demo data:', e?.message || e);
  }

  // Override the reference parts; keep everything else (EAT_RECO/FOOD_CATS/helpers).
  window.PC = Object.assign({}, base, { week, FOODS, MILESTONES, TIPS, ...reports, ...plan });
  return window.PC;
}
