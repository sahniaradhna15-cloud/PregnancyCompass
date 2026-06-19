import React from 'react';
import { createRoot } from 'react-dom/client';

// Legacy prototype components reference a global React + attach themselves to window.
window.React = React;

import './legacy/styles.css';
import './legacy/data.js';        // → window.PC (base / fallback content + helpers)
import './legacy/icons.js';       // → window.Icon
import './legacy/ui.jsx';         // → window.BabyVisual, Badge, SectionHead, Bullets, ProgressRing, …
import './legacy/ios-frame.jsx';  // → window.IOSDevice, …
import './legacy/tweaks-panel.jsx'; // → window.useTweaks, TweaksPanel, Tweak*
import './legacy/screen-home.jsx';
import './legacy/screen-week.jsx';
import './legacy/screen-eat.jsx';
import './legacy/screen-reports.jsx';
import './legacy/screen-plan.jsx';
import './legacy/app.jsx';        // → window.App (self-mount removed)

import { supabase } from './lib/supabase';
import { buildPC } from './data/buildPC';
import { extractFromImage, saveReport, loadLabRefs, computeStatus, togglePlanItem } from './data/labs.js';

const PAGE_BG = 'oklch(0.93 0.008 75)';
const SANS = "'Hanken Grotesk', system-ui, sans-serif";
const BLUE = 'oklch(0.66 0.115 256)';
const h = React.createElement;

const input = {
  width: '100%', boxSizing: 'border-box', padding: '12px 14px', margin: '6px 0',
  borderRadius: 12, border: '1px solid oklch(0.88 0.02 75)', fontSize: 15, fontFamily: SANS,
  background: 'oklch(0.99 0.005 75)',
};
const primaryBtn = (busy) => ({
  width: '100%', padding: '12px 14px', marginTop: 10, borderRadius: 12, border: 0,
  background: BLUE, color: 'white', fontSize: 15, fontWeight: 600, cursor: 'pointer',
  fontFamily: SANS, opacity: busy ? 0.6 : 1,
});
const linkBtn = {
  border: 0, background: 'none', color: BLUE, fontWeight: 600, cursor: 'pointer', fontSize: 13, fontFamily: SANS, padding: 0,
};
function Card({ title, subtitle, children }) {
  return h('div', { style: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PAGE_BG, fontFamily: SANS, padding: 20 } },
    h('div', { style: { width: 340, maxWidth: '100%', background: 'oklch(0.996 0.004 75)', borderRadius: 24, padding: 28, boxShadow: '0 12px 40px -18px rgba(90,60,60,0.45)' } },
      h('h1', { style: { fontFamily: "'Newsreader', serif", fontWeight: 500, fontSize: 26, margin: '0 0 4px', color: '#3f3a34' } }, title),
      subtitle && h('p', { style: { margin: '0 0 18px', color: '#8a7f74', fontSize: 14 } }, subtitle),
      children,
    ),
  );
}

function Splash({ text }) {
  return h('div', { style: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PAGE_BG, fontFamily: SANS, color: '#6b5f54', fontSize: 15 } }, text);
}

function Login() {
  const [email, setEmail] = React.useState('');
  const [pw, setPw] = React.useState('');
  const [mode, setMode] = React.useState('signin'); // signin | signup | reset
  const [msg, setMsg] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg('');
    if (mode === 'reset') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      setMsg(error ? error.message : 'If an account exists for that email, a reset link is on its way. Open it on this device to set a new password.');
    } else {
      const { error } = mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email, password: pw })
        : await supabase.auth.signUp({ email, password: pw });
      if (error) setMsg(error.message);
      else if (mode === 'signup') setMsg('Account created — signing you in…');
    }
    setBusy(false);
  }

  const title = mode === 'reset' ? 'Reset password' : 'Pregnancy Compass';
  const subtitle = mode === 'signin' ? 'Sign in to continue' : mode === 'signup' ? 'Create your account' : 'Enter your email and we’ll send a reset link';

  return h(Card, { title, subtitle },
    h('form', { onSubmit: submit },
      h('input', { style: input, type: 'email', placeholder: 'Email', value: email, onChange: (e) => setEmail(e.target.value), required: true, autoComplete: 'email' }),
      mode !== 'reset' && h('input', { style: input, type: 'password', placeholder: 'Password', value: pw, onChange: (e) => setPw(e.target.value), required: true, minLength: 6, autoComplete: mode === 'signin' ? 'current-password' : 'new-password' }),
      h('button', { type: 'submit', disabled: busy, style: primaryBtn(busy) },
        busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'),
      msg && h('p', { style: { color: '#a4543f', fontSize: 13, margin: '12px 0 0' } }, msg),

      mode === 'signin' && h('p', { style: { textAlign: 'center', margin: '14px 0 0', fontSize: 13 } },
        h('button', { type: 'button', onClick: () => { setMode('reset'); setMsg(''); }, style: linkBtn }, 'Forgot password?')),

      h('p', { style: { textAlign: 'center', margin: '12px 0 0', fontSize: 13, color: '#8a7f74' } },
        mode === 'signin' ? 'No account? ' : mode === 'signup' ? 'Have an account? ' : 'Remembered it? ',
        h('button', { type: 'button', onClick: () => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMsg(''); }, style: linkBtn },
          mode === 'signin' ? 'Create one' : 'Sign in')),
    ),
  );
}

function SetNewPassword({ onDone }) {
  const [pw, setPw] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg('');
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setMsg(error.message);
    else onDone();
  }
  return h(Card, { title: 'Set a new password', subtitle: 'Choose a new password for your account' },
    h('form', { onSubmit: submit },
      h('input', { style: input, type: 'password', placeholder: 'New password', value: pw, onChange: (e) => setPw(e.target.value), required: true, minLength: 6, autoComplete: 'new-password' }),
      h('button', { type: 'submit', disabled: busy, style: primaryBtn(busy) }, busy ? 'Saving…' : 'Save password'),
      msg && h('p', { style: { color: '#a4543f', fontSize: 13, margin: '12px 0 0' } }, msg),
    ),
  );
}

function readFileBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve({ base64: String(r.result).split(',')[1], mime: file.type || 'image/jpeg' });
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
const todayISO = () => new Date().toISOString().slice(0, 10);

// Upload → Gemini reads it → ASSISTED REVIEW (user confirms) → deterministic save.
function AddReport({ onClose, onSaved }) {
  const [step, setStep] = React.useState('choose'); // choose | reading | review | saving
  const [err, setErr] = React.useState('');
  const [metrics, setMetrics] = React.useState([]);
  const [rows, setRows] = React.useState([]);
  const [title, setTitle] = React.useState('Lab report');
  const [lab, setLab] = React.useState('');
  const [date, setDate] = React.useState(todayISO());
  const [week, setWeek] = React.useState('');

  React.useEffect(() => { loadLabRefs(supabase).then((r) => setMetrics(r.metrics)).catch((e) => setErr(e.message)); }, []);
  const byKey = Object.fromEntries(metrics.map((m) => [m.key, m]));

  function rowStatus(row) {
    const m = row.key ? byKey[row.key] : null;
    if (!m) return null;
    const num = parseFloat(String(row.value).replace(/[^0-9.\-]/g, ''));
    return Number.isNaN(num) ? null : computeStatus(m, num);
  }
  function setRow(i, patch) { setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r))); }
  function pickMetric(i, key) { const m = byKey[key]; setRow(i, { key, name: m ? m.name : '', unit: m ? m.unit : '' }); }

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStep('reading'); setErr('');
    try {
      const { base64, mime } = await readFileBase64(file);
      const detected = await extractFromImage(supabase, base64, mime);
      setRows(detected.length
        ? detected.map((d) => ({ key: d.key || '', name: d.name, value: String(d.value), unit: d.unit || '' }))
        : [{ key: '', name: '', value: '', unit: '' }]);
      setStep('review');
    } catch (e2) { setErr(e2.message || String(e2)); setStep('choose'); }
  }
  function startManual() { setRows([{ key: '', name: '', value: '', unit: '' }, { key: '', name: '', value: '', unit: '' }]); setStep('review'); }

  async function save() {
    const values = rows.filter((r) => r.name && r.value !== '');
    if (!values.length) { setErr('Add at least one value.'); return; }
    setStep('saving'); setErr('');
    try {
      await saveReport(supabase, { title, lab, reportDate: date, week: week ? parseInt(week, 10) : null, values });
      onSaved();
    } catch (e2) { setErr(e2.message || String(e2)); setStep('review'); }
  }

  const overlay = { position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(40,30,30,0.45)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', overflow: 'auto', padding: 20, fontFamily: SANS };
  const sheet = { width: 460, maxWidth: '100%', background: 'oklch(0.996 0.004 75)', borderRadius: 22, padding: 24, margin: 'auto', boxShadow: '0 20px 60px -20px rgba(60,40,40,0.5)' };
  const badge = (s) => ({ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
    background: s === 'high' ? 'oklch(0.92 0.06 25)' : (s === 'low' || s === 'borderline') ? 'oklch(0.93 0.05 70)' : 'oklch(0.93 0.04 150)',
    color: s === 'high' ? 'oklch(0.5 0.12 25)' : (s === 'low' || s === 'borderline') ? 'oklch(0.5 0.1 70)' : 'oklch(0.45 0.08 150)' });
  const half = { ...input, margin: 0 };

  return h('div', { style: overlay, onClick: (e) => { if (e.target === e.currentTarget) onClose(); } },
    h('div', { style: sheet },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 } },
        h('h2', { style: { fontFamily: "'Newsreader', serif", fontWeight: 500, fontSize: 22, margin: 0, color: '#3f3a34' } }, 'Add a report'),
        h('button', { onClick: onClose, style: { ...linkBtn, color: '#8a7f74', fontSize: 18 } }, '✕')),

      step === 'choose' && h('div', null,
        h('p', { style: { color: '#8a7f74', fontSize: 14, margin: '0 0 14px' } }, "Upload a photo or PDF of your report — we'll read it, then you confirm every value before it's saved."),
        h('label', { style: { ...primaryBtn(false), display: 'block', textAlign: 'center', cursor: 'pointer' } }, 'Choose photo or PDF',
          h('input', { type: 'file', accept: 'image/*,application/pdf', onChange: onFile, style: { display: 'none' } })),
        h('button', { onClick: startManual, style: { ...primaryBtn(false), background: 'transparent', color: BLUE, border: '1px solid ' + BLUE } }, 'Enter values manually'),
        err && h('p', { style: { color: '#a4543f', fontSize: 13 } }, err)),

      step === 'reading' && h('p', { style: { color: '#6b5f54', fontSize: 15, padding: '28px 0', textAlign: 'center' } }, 'Reading your report with AI…'),
      step === 'saving' && h('p', { style: { color: '#6b5f54', fontSize: 15, padding: '28px 0', textAlign: 'center' } }, 'Saving…'),

      step === 'review' && h('div', null,
        h('p', { style: { color: '#8a7f74', fontSize: 13, margin: '0 0 12px' } }, 'Check each value before saving. Fix anything misread, or add one we missed.'),
        h('div', { style: { display: 'flex', gap: 8, marginBottom: 8 } },
          h('input', { style: { ...half, flex: 2 }, placeholder: 'Title', value: title, onChange: (e) => setTitle(e.target.value) }),
          h('input', { style: { ...half, flex: 1 }, type: 'date', value: date, onChange: (e) => setDate(e.target.value) })),
        h('div', { style: { display: 'flex', gap: 8, marginBottom: 12 } },
          h('input', { style: { ...half, flex: 2 }, placeholder: 'Lab name (optional)', value: lab, onChange: (e) => setLab(e.target.value) }),
          h('input', { style: { ...half, flex: 1 }, type: 'number', placeholder: 'Week', value: week, onChange: (e) => setWeek(e.target.value) })),
        rows.map((row, i) => {
          const st = rowStatus(row);
          return h('div', { key: i, style: { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 } },
            h('select', { style: { ...half, flex: 2 }, value: row.key, onChange: (e) => pickMetric(i, e.target.value) },
              h('option', { value: '' }, row.name && !row.key ? row.name + ' (unmatched)' : 'Select metric…'),
              metrics.map((m) => h('option', { key: m.key, value: m.key }, m.name))),
            h('input', { style: { ...half, flex: 1, minWidth: 56 }, placeholder: 'Value', value: row.value, onChange: (e) => setRow(i, { value: e.target.value }) }),
            h('span', { style: { fontSize: 12, color: '#8a7f74', width: 40 } }, row.unit || ''),
            st && h('span', { style: badge(st) }, st),
            h('button', { onClick: () => setRows((rs) => rs.filter((_, j) => j !== i)), style: { ...linkBtn, color: '#b15', fontSize: 18, width: 18 } }, '−'));
        }),
        h('button', { onClick: () => setRows((rs) => [...rs, { key: '', name: '', value: '', unit: '' }]), style: { ...linkBtn, marginTop: 2 } }, '+ Add a value'),
        err && h('p', { style: { color: '#a4543f', fontSize: 13 } }, err),
        h('button', { onClick: save, style: primaryBtn(false) }, 'Looks good — save report')),
    ));
}

function Root() {
  const [session, setSession] = React.useState(undefined); // undefined = still checking
  const [recovery, setRecovery] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [err, setErr] = React.useState(null);
  const [adding, setAdding] = React.useState(false);
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    window.__pcAddReport = () => setAdding(true);
    // Plan tab persists a checked-off action item straight to plan_items.
    window.__pcTogglePlan = (id, done) => togglePlanItem(supabase, id, done);
    return () => { delete window.__pcAddReport; delete window.__pcTogglePlan; };
  }, []);

  async function handleSaved() {
    try { await buildPC(supabase); } catch { /* keep prior data */ }
    setReloadKey((k) => k + 1);
    setAdding(false);
  }

  React.useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    let on = true;
    if (session && !recovery) {
      setReady(false); setErr(null);
      buildPC(supabase).then(() => { if (on) setReady(true); }).catch((e) => { if (on) setErr(e.message); });
    }
    return () => { on = false; };
  }, [session, recovery]);

  if (recovery) return h(SetNewPassword, { onDone: () => setRecovery(false) });
  if (session === undefined) return h(Splash, { text: 'Loading…' });
  if (!session) return h(Login);
  if (err) return h(Splash, { text: 'Could not load content: ' + err });
  if (!ready) return h(Splash, { text: 'Loading your content…' });

  return h(React.Fragment, null,
    h('button', {
      onClick: () => supabase.auth.signOut(),
      style: { position: 'fixed', top: 10, right: 10, zIndex: 9999, padding: '6px 12px', borderRadius: 10,
        border: '1px solid oklch(0.85 0.02 75)', background: 'oklch(0.99 0.005 75)', color: '#6b5f54', fontSize: 12, fontFamily: SANS, cursor: 'pointer' },
    }, 'Sign out'),
    h(window.App, { key: reloadKey }),
    adding && h(AddReport, { onClose: () => setAdding(false), onSaved: handleSaved }),
  );
}

createRoot(document.getElementById('root')).render(h(Root));
