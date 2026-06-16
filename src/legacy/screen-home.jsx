/* Pregnancy Compass — Home dashboard (3 layout directions) */

function HeroCard({ wk, t, compact }) {
  const emoji = (window.FRUIT_EMOJI && window.FRUIT_EMOJI[wk.fruit]) || '\u{1F352}';
  const imgSize = compact ? 104 : 116;
  return (
    React.createElement('div', { className: 'pc-hero pc-fade' },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 16 } },
        // baby image + fruit-size badge, combined
        React.createElement('div', { style: { position: 'relative', flexShrink: 0, width: imgSize, height: imgSize } },
          React.createElement(BabyVisual, { style: t.babyVisual, week: wk.n, fruit: wk.fruit, size: imgSize }),
          React.createElement('div', { style: {
            position: 'absolute', right: -4, bottom: -2, display: 'flex', alignItems: 'center', gap: 5,
            background: 'var(--surface)', borderRadius: 999, padding: '4px 9px 4px 5px',
            boxShadow: '0 3px 10px -3px rgba(80,50,40,0.3)', border: '1px solid var(--line-soft)'
          } },
            React.createElement('span', { style: { fontSize: 16, lineHeight: 1 } }, emoji),
            React.createElement('span', { style: { fontSize: 11.5, fontWeight: 700, color: 'var(--ink)' } }, wk.fruit)
          )
        ),
        // compact info column
        React.createElement('div', { style: { flex: 1, minWidth: 0 } },
          React.createElement('p', { className: 'pc-eyebrow' }, 'You are in'),
          React.createElement('div', { style: { display: 'flex', alignItems: 'baseline', gap: 7, margin: '1px 0 9px' } },
            React.createElement('span', { className: 'wk-num', style: { fontSize: 46 } }, wk.n),
            React.createElement('span', { className: 'wk-lbl', style: { fontSize: 15 } }, 'weeks')
          ),
          React.createElement('div', { style: { display: 'flex', gap: 7, flexWrap: 'wrap' } },
            React.createElement('span', { className: 'pc-chip' }, 'Month ' + wk.month),
            React.createElement('span', { className: 'pc-chip blue' }, 'Trimester ' + wk.trimester)
          )
        )
      ),
      React.createElement('div', { className: 'pc-progress', style: { marginTop: 16 } },
        React.createElement('div', { className: 'bar' }, React.createElement('div', { className: 'fill', style: { width: wk.progress + '%' } })),
        React.createElement('div', { className: 'lbls' },
          React.createElement('span', null, wk.progress + '% of the way'),
          React.createElement('span', null, (40 - wk.n) + ' weeks to go')
        )
      )
    )
  );
}

function FoodSearch({ go }) {
  return (
    React.createElement('div', { className: 'pc-search', onClick: () => go.tab('eat') },
      Icon.search({ size: 19, color: 'var(--faint)' }),
      React.createElement('input', { placeholder: 'Can I eat this? Search foods & drinks\u2026', readOnly: true, style: { cursor: 'pointer' } })
    )
  );
}

function QuickActions({ go }) {
  const A = [
    { ic: 'journal', lbl: 'Week details', cls: '', fn: () => go.tab('week') },
    { ic: 'upload', lbl: 'Upload report', cls: 'pink', fn: () => go.tab('reports') },
    { ic: 'plan', lbl: 'Action plan', cls: '', fn: () => go.tab('plan') }
  ];
  return (
    React.createElement('div', { className: 'pc-qa' },
      A.map((a, i) => React.createElement('button', { key: i, onClick: a.fn },
        React.createElement('div', { className: 'ic ' + a.cls }, Icon[a.ic]({ size: 20 })),
        React.createElement('span', { className: 'lbl' }, a.lbl)
      ))
    )
  );
}

function ThisWeekCard({ wk, go }) {
  const opts = wk.tasks.slice(0, 2);
  return (
    React.createElement('div', { className: 'pc-card' },
      React.createElement('h4', { style: { margin: '0 0 8px', fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 18 } }, 'This week'),
      React.createElement('p', { className: 'pc-body', style: { marginTop: 0, textWrap: 'pretty' } }, wk.summary),
      React.createElement('div', { style: { marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 } },
        React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 2 } }, 'A few things to consider'),
        opts.map((o, i) => React.createElement('button', {
          key: i, onClick: () => go.tab('plan'),
          style: { display: 'flex', alignItems: 'center', gap: 11, background: 'var(--surface-2)', border: 'none', borderRadius: 14, padding: '11px 13px', cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--sans)' }
        },
          React.createElement('span', { style: { width: 30, height: 30, borderRadius: 9, background: 'var(--blue-tint)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } },
            Icon[o.type === 'Test' || o.type === 'Labs' ? 'drop' : o.type === 'Scan' ? 'image' : 'chat']({ size: 16 })),
          React.createElement('span', { style: { flex: 1, minWidth: 0 } },
            React.createElement('span', { style: { display: 'block', fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' } }, o.label),
            o.note && React.createElement('span', { style: { display: 'block', fontSize: 11.5, color: 'var(--muted)', marginTop: 1 } }, o.note)
          ),
          Icon.chevR({ size: 16, color: 'var(--faint)' })
        ))
      )
    )
  );
}

function InsightsCard({ go }) {
  return (
    React.createElement('div', { className: 'pc-card' },
      React.createElement(SectionHead, { title: 'Health insights', action: 'Reports', onAction: () => go.tab('reports') }),
      PC.INSIGHTS.map((it, i) => React.createElement('div', { key: i, className: 'pc-listrow' },
        React.createElement('span', { className: 'pc-dot dot-' + it.status }),
        React.createElement('span', { style: { flex: 1 } },
          React.createElement('span', { className: 'title' }, it.label),
          React.createElement('span', { className: 'meta', style: { display: 'block' } }, it.note)
        ),
        React.createElement('span', { style: { fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' } }, it.value)
      ))
    )
  );
}

function MilestonesCard({ go }) {
  const up = PC.MILESTONES.filter(m => m.status !== 'done').slice(0, 4);
  return (
    React.createElement('div', { className: 'pc-card' },
      React.createElement(SectionHead, { title: 'Upcoming milestones' }),
      React.createElement('div', { className: 'pc-time' },
        up.map((m, i) => React.createElement('div', { key: i, className: 'pc-tnode ' + m.status },
          React.createElement('span', { className: 'pt' }),
          React.createElement('div', { className: 'tl' }, m.label),
          React.createElement('div', { className: 'tm' }, m.weeks + (m.status === 'due' ? '  \u00B7  Due now' : ''))
        ))
      )
    )
  );
}

function TipCard() {
  const tip = PC.TIPS[1];
  return (
    React.createElement('div', { className: 'pc-card', style: { background: 'var(--blue-tint)', boxShadow: 'none' } },
      React.createElement('div', { style: { display: 'flex', gap: 12, alignItems: 'flex-start' } },
        React.createElement('span', { style: { width: 34, height: 34, borderRadius: 10, background: 'var(--surface)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, Icon.sparkle({ size: 19 })),
        React.createElement('div', null,
          React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 4 } }, 'Daily tip'),
          React.createElement('p', { className: 'pc-body', style: { margin: 0, color: 'var(--ink)' } }, tip)
        )
      )
    )
  );
}

function HomeScreen({ t, go }) {
  const wk = PC.week(t.week);
  const greeting = React.createElement('div', { className: 'pc-topbar' },
    React.createElement('div', null,
      React.createElement('div', { className: 'hi' }, 'Good morning, Maya'),
      React.createElement('div', { className: 'sub' }, 'Friday, June 6  \u00B7  feeling supported')
    ),
    React.createElement('div', { className: 'pc-avatar' }, 'M')
  );

  if (t.homeLayout === 'cards') {
    return React.createElement('div', { className: 'pc-stack' },
      greeting,
      React.createElement(HeroCard, { wk, t, compact: true }),
      React.createElement(FoodSearch, { go }),
      React.createElement(QuickActions, { go }),
      React.createElement(InsightsCard, { go }),
      React.createElement(MilestonesCard, { go }),
      React.createElement(TipCard, null)
    );
  }

  if (t.homeLayout === 'timeline') {
    return React.createElement('div', { className: 'pc-stack' },
      greeting,
      React.createElement(HeroCard, { wk, t, compact: true }),
      React.createElement(FoodSearch, { go }),
      React.createElement(ThisWeekCard, { wk, go }),
      React.createElement(MilestonesCard, { go }),
      React.createElement(InsightsCard, { go }),
      React.createElement(TipCard, null)
    );
  }

  // 'focus' (default) — calm, minimal
  return React.createElement('div', { className: 'pc-stack' },
    greeting,
    React.createElement(HeroCard, { wk, t }),
    React.createElement(FoodSearch, { go }),
    React.createElement(ThisWeekCard, { wk, go }),
    React.createElement(InsightsCard, { go }),
    React.createElement(TipCard, null)
  );
}

window.HomeScreen = HomeScreen;
