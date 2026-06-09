/* Pregnancy Compass — Pregnancy Week journal */

function InfoBlock({ icon, title, children, accent }) {
  return (
    React.createElement('div', { className: 'pc-card' },
      React.createElement('h4', { className: null, style: { margin: '0 0 12px', fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 9 } },
        React.createElement('span', { style: { color: accent || 'var(--blue)' } }, icon),
        title
      ),
      children
    )
  );
}

function TagList({ items, tone }) {
  return React.createElement('div', { className: 'pc-tags' },
    items.map((it, i) => React.createElement('span', { key: i, className: 'pc-tag', style: tone === 'pink' ? { background: 'var(--pink-tint)', color: 'var(--pink)' } : null }, it))
  );
}

function WeekScreen({ t, go }) {
  const [week, setWeek] = React.useState(t.week);
  React.useEffect(() => { setWeek(t.week); }, [t.week]);
  const wk = PC.week(week);
  const step = (d) => setWeek(w => Math.max(4, Math.min(40, w + d)));

  // tasks can be ticked off (struck through) right here in the journal
  const [taskDone, setTaskDone] = React.useState({});
  const tkKey = (i) => week + '-' + i;
  const tkOn = (tk, i) => { const k = tkKey(i); return k in taskDone ? taskDone[k] : !!tk.done; };
  const tkToggle = (tk, i) => { const k = tkKey(i), cur = tkOn(tk, i); setTaskDone(d => ({ ...d, [k]: !cur })); };

  return (
    React.createElement('div', { className: 'pc-stack' },
      React.createElement('div', { className: 'pc-topbar', style: { marginBottom: 4 } },
        React.createElement('div', null,
          React.createElement('div', { className: 'hi' }, 'Pregnancy journal'),
          React.createElement('div', { className: 'sub' }, 'Week by week, together')
        )
      ),

      // scrubber
      React.createElement('div', { className: 'pc-card flat', style: { padding: '14px 16px' } },
        React.createElement('div', { className: 'pc-scrub' },
          React.createElement('button', { className: 'wbtn', onClick: () => step(-1) }, Icon.chevL({ size: 16 })),
          React.createElement('input', { type: 'range', min: 4, max: 40, value: week, onChange: e => setWeek(+e.target.value) }),
          React.createElement('button', { className: 'wbtn', onClick: () => step(1) }, Icon.chevR({ size: 16 }))
        ),
        React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: 'var(--muted)' } },
          React.createElement('span', null, 'Week 4'),
          React.createElement('span', { style: { fontWeight: 700, color: 'var(--ink)' } }, 'Week ' + week),
          React.createElement('span', null, 'Week 40')
        )
      ),

      // hero
      React.createElement('div', { className: 'pc-hero', key: week + '-' + t.babyVisual },
        React.createElement('div', { className: 'pc-fade', style: { display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 6 } },
          React.createElement(BabyVisual, { style: t.babyVisual, week: wk.n, fruit: wk.fruit, size: 150, slotId: 'week' }),
          React.createElement('p', { className: 'pc-eyebrow', style: { marginTop: 4 } }, 'Trimester ' + wk.trimester + '  \u00B7  Month ' + wk.month),
          React.createElement('div', { className: 'wk-num', style: { fontSize: 44 } }, 'Week ' + wk.n),
          React.createElement('p', { className: 'pc-body', style: { margin: '2px 4px 0', maxWidth: 300, textWrap: 'pretty' } }, wk.summary)
        )
      ),

      // size trio
      wk.lengthIn != null && React.createElement('div', { className: 'pc-trio' },
        React.createElement('div', { className: 'cell' },
          React.createElement('div', { className: 'v' }, wk.fruit.split(' ')[0]),
          React.createElement('div', { className: 'k' }, 'Size')
        ),
        React.createElement('div', { className: 'cell' },
          React.createElement('div', { className: 'v' }, wk.lengthIn + '\u2033'),
          React.createElement('div', { className: 'k' }, 'Length')
        ),
        React.createElement('div', { className: 'cell' },
          React.createElement('div', { className: 'v' }, wk.weightDisp),
          React.createElement('div', { className: 'k' }, 'Weight')
        )
      ),

      React.createElement(InfoBlock, { icon: Icon.heart({ size: 17 }), title: 'Baby development' },
        React.createElement(Bullets, { items: wk.dev })
      ),

      React.createElement(InfoBlock, { icon: Icon.flame({ size: 17 }), title: 'How you may feel' },
        React.createElement('p', { className: 'pc-section-title', style: { margin: '0 0 8px', textTransform: 'none', fontWeight: 600, color: 'var(--ink-soft)' } }, 'Common symptoms'),
        React.createElement(TagList, { items: wk.symptoms }),
        React.createElement('p', { className: 'pc-section-title', style: { margin: '16px 0 8px', textTransform: 'none', fontWeight: 600, color: 'var(--ink-soft)' } }, 'Emotional changes'),
        React.createElement(TagList, { items: wk.emotions, tone: 'pink' })
      ),

      React.createElement(InfoBlock, { icon: Icon.sparkle({ size: 17 }), title: 'Baby movement', accent: 'var(--pink)' },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 } },
          React.createElement('span', { className: 'pc-chip pink' }, wk.movement.state)
        ),
        React.createElement('p', { className: 'pc-body', style: { margin: 0, textWrap: 'pretty' } }, wk.movement.note)
      ),

      React.createElement(InfoBlock, { icon: Icon.leaf({ size: 17 }), title: 'Nutrition focus', accent: 'var(--safe)' },
        React.createElement('p', { className: 'pc-section-title', style: { margin: '0 0 8px', textTransform: 'none', fontWeight: 600, color: 'var(--ink-soft)' } }, 'Prioritize'),
        React.createElement(TagList, { items: wk.nutrition.nutrients }),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, margin: '14px 0', padding: '11px 13px', background: 'var(--blue-tint)', borderRadius: 13 } },
          React.createElement('span', { style: { color: 'var(--blue)' } }, Icon.drop({ size: 18 })),
          React.createElement('span', { className: 'pc-body', style: { margin: 0, color: 'var(--ink)', fontWeight: 600, fontSize: 13.5 } }, 'Hydration: ' + wk.nutrition.hydration)
        ),
        React.createElement('p', { className: 'pc-section-title', style: { margin: '0 0 8px', textTransform: 'none', fontWeight: 600, color: 'var(--ink-soft)' } }, 'Foods to enjoy'),
        React.createElement(TagList, { items: wk.nutrition.foods })
      ),

      React.createElement(InfoBlock, { icon: Icon.check({ size: 17 }), title: "This week's tasks", accent: 'var(--blue)' },
        wk.tasks.map((tk, i) => {
          const on = tkOn(tk, i);
          return React.createElement('div', { key: i, className: 'pc-check' + (on ? ' done' : ''), onClick: () => tkToggle(tk, i), style: { alignItems: 'center' } },
            React.createElement('span', { className: 'pc-box' + (on ? ' on' : '') }, on && Icon.check({ size: 14, color: 'var(--bg)', stroke: 2.6 })),
            React.createElement('span', { style: { flex: 1, minWidth: 0 } },
              React.createElement('span', { className: 'ct', style: { display: 'block' } }, tk.label),
              tk.note && React.createElement('span', { className: 'cm' }, tk.note)
            ),
            React.createElement('span', { className: 'pc-badge ' + (on ? 'b-safe' : 'b-borderline'), style: { fontSize: 11, flexShrink: 0 } }, on ? 'Done' : tk.type)
          );
        })
      ),

      React.createElement('div', { className: 'pc-flag' },
        React.createElement('h4', { style: { margin: '0 0 10px', fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--avoid)', display: 'flex', alignItems: 'center', gap: 9 } },
          Icon.alert({ size: 17 }), 'When to call your provider'),
        React.createElement(Bullets, { items: wk.redflags, variant: 'warn' })
      ),

      React.createElement('button', { onClick: () => go.tab('plan'), style: { border: 'none', background: 'var(--ink)', color: 'var(--bg)', borderRadius: 16, padding: '15px', fontSize: 15, fontWeight: 600, fontFamily: 'var(--sans)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 } },
        'See my action plan', Icon.chevR({ size: 17 })
      )
    )
  );
}

window.WeekScreen = WeekScreen;
