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

function Root() {
  const [session, setSession] = React.useState(undefined); // undefined = still checking
  const [recovery, setRecovery] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [err, setErr] = React.useState(null);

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
    h(window.App),
  );
}

createRoot(document.getElementById('root')).render(h(Root));
