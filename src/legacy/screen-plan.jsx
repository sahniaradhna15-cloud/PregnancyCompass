/* Pregnancy Compass — Personalized Action Plan (only what needs attention) */

function PlanScreen({ t, go }) {
  const attention = PC.PLAN.attention || [];
  const questions = PC.PLAN.questions || [];
  const [checked, setChecked] = React.useState(() => attention.map(it => it.done));
  // Optimistic toggle: flip locally, persist to plan_items, revert that item on failure.
  const toggle = (i) => {
    const next = !checked[i];
    setChecked(c => c.map((v, j) => (j === i ? next : v)));
    const item = attention[i];
    if (item && item.id && window.__pcTogglePlan) {
      window.__pcTogglePlan(item.id, next).catch(() => {
        setChecked(c => c.map((v, j) => (j === i ? !next : v)));
      });
    }
  };
  const doneCount = checked.filter(Boolean).length;

  return (
    React.createElement('div', { className: 'pc-stack' },
      React.createElement('div', { className: 'pc-topbar', style: { marginBottom: 4 } },
        React.createElement('div', null,
          React.createElement('div', { className: 'hi' }, 'Your action plan'),
          React.createElement('div', { className: 'sub' }, 'Just what needs you, week ' + t.week)
        )
      ),

      // weekly focus
      React.createElement('div', { className: 'pc-hero' },
        React.createElement('p', { className: 'pc-eyebrow' }, PC.PLAN.focus.title),
        React.createElement('p', { className: 'pc-h2', style: { margin: '8px 0 10px', fontSize: 24, textWrap: 'pretty' } }, PC.PLAN.focus.text),
        React.createElement('div', { style: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '11px 13px', background: 'var(--surface)', borderRadius: 14 } },
          React.createElement('span', { style: { color: 'var(--blue)', marginTop: 1 } }, Icon.info({ size: 16 })),
          React.createElement('span', { className: 'pc-small', style: { color: 'var(--ink-soft)' } }, PC.PLAN.focus.why)
        )
      ),

      // needs your attention — or an all-clear card when nothing is flagged
      attention.length === 0
        ? React.createElement('div', { className: 'pc-card', style: { borderLeft: '3px solid var(--safe)' } },
            React.createElement('div', { style: { display: 'flex', gap: 11, alignItems: 'flex-start' } },
              React.createElement('span', { style: { color: 'var(--safe)', marginTop: 1 } }, Icon.check({ size: 18, stroke: 2.4 })),
              React.createElement('span', { className: 'pc-body', style: { margin: 0, color: 'var(--ink-soft)' } },
                'Nothing from your reports needs action right now. Upload a new lab report and anything that needs attention will appear here.')
            )
          )
        : React.createElement('div', { className: 'pc-card', style: { borderLeft: '3px solid var(--caution)' } },
            React.createElement('h4', { style: { margin: '0 0 4px', fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 9 } },
              React.createElement('span', { style: { color: 'var(--caution)' } }, Icon.alert({ size: 17 })),
              'Needs your attention',
              React.createElement('span', { style: { marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: 'var(--faint)' } }, doneCount + '/' + checked.length)
            ),
            attention.map((it, i) => {
              const on = checked[i];
              return React.createElement('div', { key: it.id || i, className: 'pc-check' + (on ? ' done' : ''), onClick: () => toggle(i) },
                React.createElement('span', { className: 'pc-box' + (on ? ' on' : '') }, on && Icon.check({ size: 14, color: 'var(--bg)', stroke: 2.6 })),
                React.createElement('span', { style: { flex: 1 } },
                  React.createElement('span', { className: 'ct', style: { display: 'block' } }, it.label),
                  React.createElement('span', { className: 'cm' }, it.meta)
                )
              );
            })
          ),

      // medical tests live in the Week journal
      React.createElement('button', { onClick: () => go.tab('week'), style: { textAlign: 'left', width: '100%', border: 'none', background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 'var(--card-pad)', cursor: 'pointer', fontFamily: 'var(--sans)', display: 'flex', alignItems: 'center', gap: 13, boxShadow: '0 1px 2px rgba(60,50,40,0.04), 0 6px 22px -12px rgba(70,55,40,0.16)' } },
        React.createElement('span', { style: { width: 40, height: 40, borderRadius: 12, background: 'var(--blue-tint)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, Icon.stethoscope({ size: 20 })),
        React.createElement('span', { style: { flex: 1, minWidth: 0 } },
          React.createElement('span', { style: { display: 'block', fontSize: 14.5, fontWeight: 600, color: 'var(--ink)' } }, "This week's tests & scans"),
          React.createElement('span', { style: { display: 'block', fontSize: 12.5, color: 'var(--muted)', marginTop: 1 } }, 'Tick them off in your Week journal')
        ),
        Icon.chevR({ size: 17, color: 'var(--faint)' })
      ),

      // questions to bring to the doctor (reference list, not a tracker)
      questions.length > 0 && React.createElement('div', { className: 'pc-card' },
        React.createElement('h4', { style: { margin: '0 0 12px', fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 9 } },
          React.createElement('span', { style: { color: 'var(--blue)' } }, Icon.chat({ size: 17 })),
          'Questions for your doctor'
        ),
        React.createElement(Bullets, { items: questions })
      ),

      PC.PLAN.foodsCta && React.createElement('button', { onClick: () => go.tab('eat'), style: { border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--ink)', borderRadius: 16, padding: '14px', fontSize: 14.5, fontWeight: 600, fontFamily: 'var(--sans)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 } },
        Icon.leaf({ size: 17, color: 'var(--safe)' }), PC.PLAN.foodsCta
      )
    )
  );
}

window.PlanScreen = PlanScreen;
