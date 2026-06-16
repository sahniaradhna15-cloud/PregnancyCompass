/* Pregnancy Compass — shared UI components. Attaches to window. */

const FRUIT_EMOJI = {
  'Poppy seed':'\u26AB','Sesame seed':'\u26AB','Sweet pea':'\u{1FAD8}','Blueberry':'\u{1FAD0}',
  'Raspberry':'\u{1F353}','Cherry':'\u{1F352}','Kumquat':'\u{1F34A}','Fig':'\u{1FADB}',
  'Lime':'\u{1F34B}','Lemon':'\u{1F34B}','Peach':'\u{1F351}','Apple':'\u{1F34E}',
  'Avocado':'\u{1F951}','Turnip':'\u{1F954}','Bell pepper':'\u{1FAD1}','Mango':'\u{1F96D}',
  'Banana':'\u{1F34C}','Carrot':'\u{1F955}','Papaya':'\u{1F348}','Grapefruit':'\u{1F34A}',
  'Ear of corn':'\u{1F33D}','Cauliflower':'\u{1F966}','Lettuce':'\u{1F96C}','Rutabaga':'\u{1F954}',
  'Eggplant':'\u{1F346}','Butternut squash':'\u{1F383}','Cabbage':'\u{1F96C}','Coconut':'\u{1F965}',
  'Jicama':'\u{1F954}','Pineapple':'\u{1F34D}','Cantaloupe':'\u{1F348}','Honeydew':'\u{1F348}',
  'Romaine':'\u{1F96C}','Chard':'\u{1F96C}','Leek':'\u{1F9C5}','Watermelon':'\u{1F349}',
  'Pumpkin':'\u{1F383}','Growing fast':'\u{1F476}'
};

function bumpPath(b) {
  const belly = 102 + b * 50;
  const bust = 98 + b * 5;
  return `M 80 14
    C 65 14 57 25 57 40
    C 57 52 61 57 61 66
    C 61 75 58 86 58 102
    C 58 124 56 142 59 164
    C 61 180 62 190 63 208
    C 63 222 64 230 66 236
    L 93 236
    C 94 227 95 214 96 198
    C 96 188 96 182 97 176
    C ${belly} 176 ${belly} 100 ${bust} 92
    C ${bust} 83 96 78 94 70
    C 93 63 92 57 92 51
    C 92 43 95 35 91 29
    C 89 20 86 14 80 14 Z`;
}

function BumpFigure({ week = 12, size = 150 }) {
  const b = Math.max(0, Math.min(1, (week - 4) / 34));
  const h = size, w = size * 0.78;
  return (
    React.createElement('svg', { width: w, height: h, viewBox: '0 0 180 250', style: { display: 'block', overflow: 'visible' } },
      React.createElement('defs', null,
        React.createElement('linearGradient', { id: 'bumpgrad', x1: '0', y1: '0', x2: '1', y2: '1' },
          React.createElement('stop', { offset: '0%', stopColor: 'var(--pink-soft)' }),
          React.createElement('stop', { offset: '55%', stopColor: 'var(--blue-soft)' }),
          React.createElement('stop', { offset: '100%', stopColor: 'var(--blue)' })
        )
      ),
      React.createElement('ellipse', { cx: 92, cy: 240, rx: 52, ry: 7, fill: 'var(--ink)', opacity: 0.06 }),
      React.createElement('path', { d: bumpPath(b), fill: 'url(#bumpgrad)' }),
      React.createElement('path', { d: bumpPath(b), fill: 'none', stroke: 'var(--surface)', strokeOpacity: 0.5, strokeWidth: 1 }),
      React.createElement('path', {
        d: 'M0 3 C0 1 -1.6 0 -3 0 C-5 0 -6 1.6 -6 3.2 C-6 5.6 -3 7.6 0 9.6 C3 7.6 6 5.6 6 3.2 C6 1.6 5 0 3 0 C1.6 0 0 1 0 3 Z',
        transform: `translate(${108 + b * 30}, ${128}) scale(1.5)`, fill: 'var(--surface)', opacity: 0.9
      })
    )
  );
}

/* Curled baby — refined fetal-profile silhouette, rim-lit, scales with week */
function babyGroup(s) {
  // facing right: round head, curled back, knees tucked toward the chest
  const bodyD = 'M 74 78 '
    + 'C 54 84 47 108 56 130 '
    + 'C 63 149 82 159 102 154 '
    + 'C 122 149 132 132 127 114 '
    + 'C 123 101 110 97 100 102 '
    + 'C 93 105 86 103 81 97 '
    + 'C 77 91 75 84 74 78 Z';
  const armD = 'M 99 103 C 112 98 123 101 131 110 C 122 109 113 109 105 112 C 102 109 100 106 99 103 Z';
  return React.createElement('g', { transform: `translate(100,103) scale(${s}) translate(-90,-100)`, style: { transition: 'transform .7s cubic-bezier(.2,.7,.2,1)' } },
    // depth shadow
    React.createElement('g', { transform: 'translate(2,3)', opacity: 0.06 },
      React.createElement('circle', { cx: 86, cy: 60, r: 21, fill: 'var(--ink)' }),
      React.createElement('path', { d: bodyD, fill: 'var(--ink)' })
    ),
    // body
    React.createElement('path', { d: bodyD, fill: 'url(#babyFill)' }),
    // reaching arm
    React.createElement('path', { d: armD, fill: 'url(#babyFill)' }),
    // head
    React.createElement('circle', { cx: 86, cy: 60, r: 21, fill: 'url(#babyFill)' }),
    // rim light
    React.createElement('path', { d: bodyD, fill: 'none', stroke: 'var(--surface)', strokeWidth: 1.5, strokeOpacity: 0.65 }),
    React.createElement('circle', { cx: 86, cy: 60, r: 21, fill: 'none', stroke: 'var(--surface)', strokeWidth: 1.5, strokeOpacity: 0.65 }),
    // cheek highlight
    React.createElement('circle', { cx: 79, cy: 54, r: 5, fill: 'var(--surface)', opacity: 0.5 })
  );
}

function WombFigure({ week = 12, size = 150 }) {
  const b = Math.max(0, Math.min(1, (week - 4) / 34));
  const s = 0.5 + b * 0.6;
  const bokeh = [[52,58,5,0.5],[150,52,7,0.4],[60,150,6,0.45],[158,140,4,0.5],[44,104,3,0.5],[166,96,3.5,0.45],[120,40,3,0.4],[36,78,2.4,0.4],[170,118,2.6,0.4],[88,168,3,0.35]];
  return (
    React.createElement('svg', { width: size, height: size, viewBox: '0 0 200 200', style: { display: 'block', overflow: 'visible' } },
      React.createElement('defs', null,
        React.createElement('radialGradient', { id: 'amnioGlow', cx: '58%', cy: '42%', r: '62%' },
          React.createElement('stop', { offset: '0%', stopColor: 'var(--surface)' }),
          React.createElement('stop', { offset: '38%', stopColor: 'var(--pink-tint)' }),
          React.createElement('stop', { offset: '78%', stopColor: 'var(--pink-soft)' }),
          React.createElement('stop', { offset: '100%', stopColor: 'var(--pink)', stopOpacity: 0.5 })
        ),
        React.createElement('radialGradient', { id: 'babyFill', cx: '42%', cy: '34%', r: '75%' },
          React.createElement('stop', { offset: '0%', stopColor: 'var(--pink-soft)' }),
          React.createElement('stop', { offset: '60%', stopColor: 'var(--pink)' }),
          React.createElement('stop', { offset: '100%', stopColor: 'var(--pink)' })
        ),
        React.createElement('clipPath', { id: 'orbClip' },
          React.createElement('circle', { cx: 100, cy: 98, r: 94 })
        )
      ),
      // ground shadow
      React.createElement('ellipse', { cx: 100, cy: 196, rx: 58, ry: 7, fill: 'var(--ink)', opacity: 0.05 }),
      // cradling embrace beneath
      React.createElement('path', { d: 'M 22 122 C 16 174 60 198 100 198 C 140 198 184 174 178 122', fill: 'none', stroke: 'var(--blue-soft)', strokeWidth: 12, strokeLinecap: 'round', opacity: 0.85 }),
      // the glowing amniotic orb
      React.createElement('g', { clipPath: 'url(#orbClip)' },
        React.createElement('circle', { cx: 100, cy: 98, r: 94, fill: 'url(#amnioGlow)' }),
        // soft sac highlight
        React.createElement('ellipse', { cx: 78, cy: 64, rx: 40, ry: 28, fill: 'var(--surface)', opacity: 0.35 }),
        // bokeh particles
        bokeh.map((p, i) => React.createElement('circle', { key: i, cx: p[0], cy: p[1], r: p[2], fill: 'var(--surface)', opacity: p[3] })),
        // umbilical cord toward the wall
        React.createElement('path', { d: 'M 150 120 C 168 110 176 92 180 70', fill: 'none', stroke: 'var(--pink)', strokeWidth: 3, strokeOpacity: 0.4, strokeLinecap: 'round' }),
        // the baby
        babyGroup(s)
      ),
      // crisp sac rim
      React.createElement('circle', { cx: 100, cy: 98, r: 94, fill: 'none', stroke: 'var(--surface)', strokeWidth: 2, strokeOpacity: 0.7 }),
      React.createElement('circle', { cx: 100, cy: 98, r: 94, fill: 'none', stroke: 'var(--pink)', strokeWidth: 1, strokeOpacity: 0.18 })
    )
  );
}

function ProgressRing({ value = 0, size = 150, stroke = 9, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - value / 100);
  return (
    React.createElement('div', { style: { position: 'relative', width: size, height: size } },
      React.createElement('svg', { width: size, height: size, style: { transform: 'rotate(-90deg)' } },
        React.createElement('defs', null,
          React.createElement('linearGradient', { id: 'ringgrad', x1: '0', y1: '0', x2: '1', y2: '1' },
            React.createElement('stop', { offset: '0%', stopColor: 'var(--blue)' }),
            React.createElement('stop', { offset: '100%', stopColor: 'var(--pink)' })
          )
        ),
        React.createElement('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: 'var(--surface-2)', strokeWidth: stroke }),
        React.createElement('circle', {
          cx: size / 2, cy: size / 2, r, fill: 'none', stroke: 'url(#ringgrad)', strokeWidth: stroke,
          strokeLinecap: 'round', strokeDasharray: c, strokeDashoffset: off,
          style: { transition: 'stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)' }
        })
      ),
      React.createElement('div', { style: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' } }, children)
    )
  );
}

function FruitVisual({ fruit, size = 150 }) {
  const emoji = FRUIT_EMOJI[fruit] || '\u{1F476}';
  return (
    React.createElement('div', { style: {
      width: size, height: size, borderRadius: '50%',
      background: 'radial-gradient(circle at 38% 32%, var(--pink-tint), var(--blue-tint))',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.6)'
    } },
      React.createElement('span', { style: { fontSize: size * 0.5, lineHeight: 1, filter: 'drop-shadow(0 6px 10px rgba(60,50,40,0.18))' } }, emoji)
    )
  );
}

/* Default 'photo' = a real image framed inside a soft glowing sac.
   'fruit' = size comparison. (SVG illustration kept available as 'illustration'.) */
function BabyVisual({ style = 'photo', week = 12, fruit = 'Lime', size = 150, slotId = 'baby' }) {
  if (style === 'fruit') return React.createElement(FruitVisual, { fruit, size });
  if (style === 'illustration' || style === 'baby' || style === 'bump') {
    return React.createElement(WombFigure, { week, size: size * 1.12 });
  }
  // 'photo' — realistic image framed in a glowing amniotic sac (plain img: renders everywhere, survives export)
  const ring = size, inner = Math.round(size * 0.84);
  return (
    React.createElement('div', { style: { position: 'relative', width: ring, height: ring, display: 'flex', alignItems: 'center', justifyContent: 'center' } },
      React.createElement('div', { style: {
        position: 'absolute', inset: 0, borderRadius: '50%',
        background: 'radial-gradient(circle at 42% 36%, var(--surface), var(--pink-soft) 64%, var(--blue-soft) 100%)',
        boxShadow: 'inset 0 2px 10px rgba(255,255,255,0.6), 0 8px 22px -12px rgba(120,70,70,0.4)'
      } }),
      React.createElement('div', { style: {
        width: inner, height: inner, borderRadius: '50%', overflow: 'hidden', position: 'relative',
        border: '3px solid var(--surface)', boxSizing: 'border-box',
        boxShadow: '0 5px 16px -7px rgba(90,50,50,0.5)'
      } },
        React.createElement('img', {
          src: 'app/assets/baby-realistic.png', alt: 'Baby developing in the womb',
          style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' }
        }),
        // soft warm vignette so it melts into the glow
        React.createElement('div', { style: { position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: 'inset 0 0 22px 6px rgba(150,70,70,0.25)', pointerEvents: 'none' } })
      )
    )
  );
}

function Badge({ status }) {
  const map = {
    safe: ['b-safe', 'Safe'], moderation: ['b-moderate', 'In moderation'],
    caution: ['b-caution', 'Use caution'], avoid: ['b-avoid', 'Not recommended'],
    normal: ['b-normal', 'Normal'], low: ['b-low', 'Low'], high: ['b-high', 'High'],
    borderline: ['b-borderline', 'Borderline']
  };
  const [cls, lbl] = map[status] || ['b-normal', status];
  return React.createElement('span', { className: 'pc-badge ' + cls }, lbl);
}

function SectionHead({ title, action, onAction }) {
  return React.createElement('div', { className: 'pc-sec-head' },
    React.createElement('p', { className: 'pc-section-title' }, title),
    action && React.createElement('button', { className: 'more', onClick: onAction }, action)
  );
}

function Bullets({ items, variant }) {
  return React.createElement('ul', { className: 'pc-bul' + (variant ? ' ' + variant : '') },
    items.map((it, i) => React.createElement('li', { key: i }, it))
  );
}

Object.assign(window, { BumpFigure, WombFigure, ProgressRing, FruitVisual, BabyVisual, Badge, SectionHead, Bullets, FRUIT_EMOJI });
