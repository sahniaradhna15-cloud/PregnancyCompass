/* Pregnancy Compass — app shell, navigation, tweaks
   (ported from app/app.jsx; only change: self-mount removed → exposes window.App,
    so the Vite bootstrap in src/main.jsx mounts it after auth + Supabase data load) */

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "week": 12,
  "homeLayout": "focus",
  "babyVisual": "photo",
  "density": "regular",
  "warmth": 35,
  "accent": "balanced"
}/*EDITMODE-END*/;

const ACCENTS = {
  soft:     { b:'0.70 0.075 256', bs:'0.94 0.035 252', bt:'0.972 0.018 252', p:'0.79 0.06 14', ps:'0.945 0.032 16', pt:'0.978 0.014 18' },
  balanced: { b:'0.66 0.115 256', bs:'0.93 0.05 252',  bt:'0.965 0.024 252', p:'0.74 0.10 12', ps:'0.93 0.05 14',   pt:'0.97 0.022 16' },
  vivid:    { b:'0.61 0.16 256',  bs:'0.915 0.07 252', bt:'0.958 0.032 252', p:'0.69 0.15 12', ps:'0.918 0.07 14',  pt:'0.962 0.03 16' },
};
const DENSITY = {
  cozy:    { gap:'12px', pad:'16px', cp:'15px', r:'20px' },
  regular: { gap:'18px', pad:'20px', cp:'18px', r:'24px' },
  roomy:   { gap:'23px', pad:'22px', cp:'22px', r:'28px' },
};

function themeVars(t) {
  const w = t.warmth / 100;
  const hue = (76 + w * 5).toFixed(1);
  const bgC = (0.004 + w * 0.020).toFixed(4);
  const sfC = (0.002 + w * 0.011).toFixed(4);
  const s2C = (0.006 + w * 0.022).toFixed(4);
  const a = ACCENTS[t.accent] || ACCENTS.balanced;
  const d = DENSITY[t.density] || DENSITY.regular;
  return {
    '--bg': `oklch(0.969 ${bgC} ${hue})`,
    '--surface': `oklch(0.996 ${sfC} ${hue})`,
    '--surface-2': `oklch(0.944 ${s2C} ${hue - 2})`,
    '--line': `oklch(0.90 ${(+s2C * 0.6).toFixed(4)} ${hue})`,
    '--line-soft': `oklch(0.93 ${(+s2C * 0.5).toFixed(4)} ${hue})`,
    '--blue': `oklch(${a.b})`, '--blue-soft': `oklch(${a.bs})`, '--blue-tint': `oklch(${a.bt})`,
    '--pink': `oklch(${a.p})`, '--pink-soft': `oklch(${a.ps})`, '--pink-tint': `oklch(${a.pt})`,
    '--gap': d.gap, '--pad': d.pad, '--card-pad': d.cp, '--radius': d.r,
  };
}

const TABS = [
  { key: 'home', icon: 'home', label: 'Home' },
  { key: 'week', icon: 'journal', label: 'Week' },
  { key: 'eat', icon: 'eat', label: 'Eat' },
  { key: 'reports', icon: 'report', label: 'Reports' },
  { key: 'plan', icon: 'plan', label: 'Plan' },
];

function TabBar({ active, onChange }) {
  return (
    React.createElement('div', { className: 'pc-tabbar' },
      TABS.map(tb => React.createElement('button', {
        key: tb.key, className: 'pc-tab' + (active === tb.key ? ' active' : ''),
        onClick: () => onChange(tb.key)
      },
        Icon[tb.icon]({ size: 23, fill: active === tb.key, color: active === tb.key ? 'var(--blue)' : 'var(--faint)', stroke: active === tb.key ? 0 : 1.8 }),
        React.createElement('span', { className: 'lbl' }, tb.label)
      ))
    )
  );
}

function Stage({ children }) {
  const [scale, setScale] = React.useState(1);
  React.useEffect(() => {
    const fit = () => {
      const s = Math.min((window.innerWidth - 24) / 402, (window.innerHeight - 24) / 874, 1.15);
      setScale(s);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return (
    React.createElement('div', { style: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'oklch(0.93 0.008 75)' } },
      React.createElement('div', { style: { transform: `scale(${scale})`, transformOrigin: 'center' } }, children)
    )
  );
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [tab, setTab] = React.useState('home');
  const [eatSel, setEatSel] = React.useState(null);
  const [repSel, setRepSel] = React.useState(null);

  const go = {
    tab: (k) => { setTab(k); },
    food: (n) => { setEatSel(n); setTab('eat'); },
    report: (id) => { setRepSel(id); setTab('reports'); },
  };

  const screen = () => {
    switch (tab) {
      case 'week': return React.createElement(WeekScreen, { t, go });
      case 'eat': return React.createElement(EatScreen, { t, go, selected: eatSel, setSelected: setEatSel });
      case 'reports': return React.createElement(ReportsScreen, { t, go, selected: repSel, setSelected: setRepSel });
      case 'plan': return React.createElement(PlanScreen, { t, go });
      default: return React.createElement(HomeScreen, { t, go });
    }
  };

  const scrollKey = tab + ':' + (eatSel || '') + ':' + (repSel || '');

  return (
    React.createElement(React.Fragment, null,
      React.createElement(Stage, null,
        React.createElement(IOSDevice, { width: 402, height: 874 },
          React.createElement('div', { className: 'pc-root', style: themeVars(t) },
            React.createElement('div', { className: 'pc-scroll', key: scrollKey, 'data-screen-label': tab }, screen()),
            React.createElement(TabBar, { active: tab, onChange: (k) => setTab(k) })
          )
        )
      ),
      React.createElement(TweaksPanel, { title: 'Tweaks' },
        React.createElement(TweakSection, { label: 'Pregnancy' }),
        React.createElement(TweakSlider, { label: 'Current week', value: t.week, min: 4, max: 40, unit: '', onChange: v => setTweak('week', v) }),
        React.createElement(TweakRadio, {
          label: 'Baby visual', value: t.babyVisual,
          options: [{ value: 'photo', label: 'Image' }, { value: 'fruit', label: 'Fruit' }, { value: 'illustration', label: 'Drawing' }],
          onChange: v => setTweak('babyVisual', v)
        }),
        React.createElement(TweakSection, { label: 'Dashboard' }),
        React.createElement(TweakRadio, {
          label: 'Layout', value: t.homeLayout,
          options: [{ value: 'focus', label: 'Focus' }, { value: 'cards', label: 'Cards' }, { value: 'timeline', label: 'Timeline' }],
          onChange: v => { setTweak('homeLayout', v); setTab('home'); }
        }),
        React.createElement(TweakRadio, {
          label: 'Density', value: t.density,
          options: [{ value: 'cozy', label: 'Cozy' }, { value: 'regular', label: 'Regular' }, { value: 'roomy', label: 'Roomy' }],
          onChange: v => setTweak('density', v)
        }),
        React.createElement(TweakSection, { label: 'Look & feel' }),
        React.createElement(TweakSlider, { label: 'Beige warmth', value: t.warmth, min: 0, max: 100, unit: '%', onChange: v => setTweak('warmth', v) }),
        React.createElement(TweakRadio, {
          label: 'Accent', value: t.accent,
          options: [{ value: 'soft', label: 'Soft' }, { value: 'balanced', label: 'Balanced' }, { value: 'vivid', label: 'Vivid' }],
          onChange: v => setTweak('accent', v)
        })
      )
    )
  );
}

window.App = App;
