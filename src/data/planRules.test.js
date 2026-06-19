// Intent tests for the deterministic Plan personalization (Rule 9).
//
// These encode WHY the plan is shaped the way it is, not just what the code does:
//  - the same advice must never be shown twice (iron from two metrics → one item),
//  - the more clinically urgent value must lead the weekly focus,
//  - doctor questions must come from the flagged metrics and not repeat.
// If any of these regress, the personalization is wrong in a way a user would feel.

import { describe, it, expect } from 'vitest';
import { planItemsFromFlagged, planFocus, planQuestions, planFoodsCta } from './planRules.js';

// Minimal stand-in for loadLabRefs() output — just the bits the rules read.
const refs = {
  byKey: {
    hemoglobin: { key: 'hemoglobin', name: 'Hemoglobin', unit: 'g/dL' },
    ferritin: { key: 'ferritin', name: 'Ferritin', unit: 'ng/mL' },
    glucose: { key: 'glucose', name: 'Fasting glucose', unit: 'mg/dL' },
    vitamin_d: { key: 'vitamin_d', name: 'Vitamin D (25-OH)', unit: 'ng/mL' },
    platelets: { key: 'platelets', name: 'Platelets', unit: 'K/µL' },
    alt: { key: 'alt', name: 'ALT (liver)', unit: 'U/L' }, // not in PLAN_ACTIONS — exercises the fallback
  },
  interp: {
    hemoglobin: { low: { note: 'Mild anemia — iron support recommended', why: 'Blood volume expands in pregnancy.', questions: ['Should I start an iron supplement, and which one?', 'Should we repeat this test in a few weeks?'] } },
    ferritin: { low: { note: 'Low iron stores — supplement likely needed', why: 'Stores buffer the baby’s rising iron needs.', questions: ['Should I start an iron supplement, and which one?', 'Should we recheck ferritin and hemoglobin together?'] } },
    glucose: { high: { note: 'Above the pregnancy target', why: 'Steady blood sugar protects the baby’s growth.', questions: ['Can I be referred to a dietitian?'] } },
    vitamin_d: { low: { note: 'Low vitamin D', why: 'Supports the baby’s bones.', questions: ['What vitamin D dose is right for me?'] } },
  },
};

const flag = (metric_key, status, extra = {}) => ({ metric_key, status, name: refs.byKey[metric_key]?.name, ...extra });

describe('action items — the same advice is never shown twice', () => {
  it('low hemoglobin + low ferritin collapse to a single iron action', () => {
    const items = planItemsFromFlagged(refs, [flag('hemoglobin', 'low'), flag('ferritin', 'low')]);
    const ironItems = items.filter((i) => i.label === 'Start iron support as advised');
    // One iron action, not two — nagging the user twice for the same advice is the bug.
    expect(ironItems).toHaveLength(1);
    expect(items).toHaveLength(1);
  });

  it('distinct problems stay as distinct actions', () => {
    const items = planItemsFromFlagged(refs, [flag('hemoglobin', 'low'), flag('glucose', 'high')]);
    const labels = items.map((i) => i.label);
    expect(labels).toContain('Start iron support as advised');
    expect(labels).toContain('Start blood-sugar–friendly eating');
    expect(items).toHaveLength(2);
  });

  it('each item carries a stable source slug for persistence/reconcile', () => {
    const [item] = planItemsFromFlagged(refs, [flag('hemoglobin', 'low')]);
    expect(item.source).toBe('rule:hemoglobin:low');
  });

  it('an unmapped flagged metric still produces a safe follow-up action (fail loud, not silent)', () => {
    const items = planItemsFromFlagged(refs, [flag('alt', 'high')]);
    expect(items).toHaveLength(1);
    expect(items[0].label).toMatch(/follow up on .*liver/i);
  });

  it('falls back to a value-based meta when no note is authored', () => {
    const items = planItemsFromFlagged(refs, [flag('platelets', 'low', { value_num: 120, unit: 'K/µL' })]);
    expect(items[0].meta).toBe('Platelets is low (120 K/µL)');
  });
});

describe('weekly focus — the most urgent value leads', () => {
  it('glucose (high) outranks vitamin D (low) regardless of input order', () => {
    const focus = planFocus(refs, [flag('vitamin_d', 'low'), flag('glucose', 'high')]);
    // Glucose changes care management; a low vitamin D is a routine top-up. Glucose must win.
    expect(focus.text).toBe('Start blood-sugar–friendly eating');
    expect(focus.why).toMatch(/blood sugar/i);
  });

  it('with nothing flagged, focus is a gentle, non-alarming default', () => {
    const focus = planFocus(refs, []);
    expect(focus.text).toMatch(/nothing/i);
    expect(focus.why).toMatch(/upload a new report/i);
  });
});

describe('doctor questions — from the flagged metrics, de-duplicated', () => {
  it('merges questions across metrics and drops the duplicate iron question', () => {
    const qs = planQuestions(refs, [flag('hemoglobin', 'low'), flag('ferritin', 'low')]);
    const ironQ = qs.filter((q) => q === 'Should I start an iron supplement, and which one?');
    expect(ironQ).toHaveLength(1); // asked by both metrics, shown once
    expect(qs).toContain('Should we recheck ferritin and hemoglobin together?');
  });

  it('is empty when nothing is flagged (no stale demo questions)', () => {
    expect(planQuestions(refs, [])).toEqual([]);
  });

  it('respects the cap so the list stays scannable', () => {
    const many = [flag('hemoglobin', 'low'), flag('ferritin', 'low'), flag('glucose', 'high'), flag('vitamin_d', 'low')];
    expect(planQuestions(refs, many, 2)).toHaveLength(2);
  });
});

describe('food CTA', () => {
  it('offers iron-rich foods when an iron-related value is flagged', () => {
    expect(planFoodsCta([flag('hemoglobin', 'low')])).toBe('Find iron-rich foods');
  });
  it('is hidden when nothing is flagged', () => {
    expect(planFoodsCta([])).toBeNull();
  });
});
