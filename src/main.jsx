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

function Splash({ text }) {
  return React.createElement('div', {
    style: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: PAGE_BG, fontFamily: SANS, color: '#6b5f54', fontSize: 15 },
  }, text);
}

function Login() {
  const [email, setEmail] = React.useState('');
  const [pw, setPw] = React.useState('');
  const [mode, setMode] = React.useState('signin');
  const [msg, setMsg] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg('');
    const { error } = mode === 'signin'
      ? await supabase.auth.signInWithPassword({ email, password: pw })
      : await supabase.auth.signUp({ email, password: pw });
    if (error) setMsg(error.message);
    else if (mode === 'signup') setMsg('Account created. If email confirmation is enabled, confirm via email, then sign in.');
    setBusy(false);
  }

  const input = { width: '100%', boxSizing: 'border-box', padding: '12px 14px', margin: '6px 0',
    borderRadius: 12, border: '1px solid oklch(0.88 0.02 75)', fontSize: 15, fontFamily: SANS,
    background: 'oklch(0.99 0.005 75)' };

  return React.createElement('div', {
    style: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PAGE_BG, fontFamily: SANS, padding: 20 },
  },
    React.createElement('form', {
      onSubmit: submit,
      style: { width: 340, maxWidth: '100%', background: 'oklch(0.996 0.004 75)', borderRadius: 24,
        padding: 28, boxShadow: '0 12px 40px -18px rgba(90,60,60,0.45)' },
    },
      React.createElement('h1', { style: { fontFamily: "'Newsreader', serif", fontWeight: 500, fontSize: 26, margin: '0 0 4px', color: '#3f3a34' } }, 'Pregnancy Compass'),
      React.createElement('p', { style: { margin: '0 0 18px', color: '#8a7f74', fontSize: 14 } }, mode === 'signin' ? 'Sign in to continue' : 'Create your account'),
      React.createElement('input', { style: input, type: 'email', placeholder: 'Email', value: email, onChange: (e) => setEmail(e.target.value), required: true, autoComplete: 'email' }),
      React.createElement('input', { style: input, type: 'password', placeholder: 'Password', value: pw, onChange: (e) => setPw(e.target.value), required: true, minLength: 6, autoComplete: mode === 'signin' ? 'current-password' : 'new-password' }),
      React.createElement('button', {
        type: 'submit', disabled: busy,
        style: { width: '100%', padding: '12px 14px', marginTop: 10, borderRadius: 12, border: 0,
          background: 'oklch(0.66 0.115 256)', color: 'white', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: SANS, opacity: busy ? 0.6 : 1 },
      }, busy ? 'Please wait…' : (mode === 'signin' ? 'Sign in' : 'Create account')),
      msg && React.createElement('p', { style: { color: '#a4543f', fontSize: 13, margin: '12px 0 0' } }, msg),
      React.createElement('p', { style: { textAlign: 'center', margin: '16px 0 0', fontSize: 13, color: '#8a7f74' } },
        mode === 'signin' ? "No account? " : 'Have an account? ',
        React.createElement('button', {
          type: 'button', onClick: () => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMsg(''); },
          style: { border: 0, background: 'none', color: 'oklch(0.66 0.115 256)', fontWeight: 600, cursor: 'pointer', fontSize: 13, fontFamily: SANS },
        }, mode === 'signin' ? 'Create one' : 'Sign in'),
      ),
    ),
  );
}

function Root() {
  const [session, setSession] = React.useState(undefined); // undefined = still checking
  const [ready, setReady] = React.useState(false);
  const [err, setErr] = React.useState(null);

  React.useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    let on = true;
    if (session) {
      setReady(false); setErr(null);
      buildPC(supabase).then(() => { if (on) setReady(true); }).catch((e) => { if (on) setErr(e.message); });
    }
    return () => { on = false; };
  }, [session]);

  if (session === undefined) return React.createElement(Splash, { text: 'Loading…' });
  if (!session) return React.createElement(Login);
  if (err) return React.createElement(Splash, { text: 'Could not load content: ' + err });
  if (!ready) return React.createElement(Splash, { text: 'Loading your content…' });

  return React.createElement(React.Fragment, null,
    React.createElement('button', {
      onClick: () => supabase.auth.signOut(),
      style: { position: 'fixed', top: 10, right: 10, zIndex: 9999, padding: '6px 12px', borderRadius: 10,
        border: '1px solid oklch(0.85 0.02 75)', background: 'oklch(0.99 0.005 75)', color: '#6b5f54',
        fontSize: 12, fontFamily: SANS, cursor: 'pointer' },
    }, 'Sign out'),
    React.createElement(window.App),
  );
}

createRoot(document.getElementById('root')).render(React.createElement(Root));
