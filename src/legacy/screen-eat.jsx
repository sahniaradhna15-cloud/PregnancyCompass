/* Pregnancy Compass — Food & Drink Safety Assistant */

function statusAccent(s) {
  return { safe: 'var(--safe)', moderation: 'oklch(0.6 0.12 80)', caution: 'var(--caution)', avoid: 'var(--avoid)' }[s] || 'var(--ink)';
}

function FoodResult({ food, onBack }) {
  const personal = food.benefits.some(b => /iron/i.test(b)) ? { tone: 'safe', text: 'Great pick for you \u2014 supports your iron levels, which were a little low.' }
    : food.name === 'Mango' ? { tone: 'moderate', text: 'Heads-up: naturally high in sugar. Keep portions modest if glucose is a concern.' }
    : null;
  return (
    React.createElement('div', { className: 'pc-stack pc-fade' },
      React.createElement('div', { className: 'pc-sheet-head' },
        React.createElement('button', { className: 'pc-back', onClick: onBack }, Icon.chevL({ size: 18 })),
        React.createElement('span', { className: 'pc-section-title' }, 'Food check')
      ),
      React.createElement('div', { className: 'pc-card' },
        React.createElement('div', { className: 'pc-foodhero' },
          React.createElement('div', { className: 'emoji' }, food.emoji),
          React.createElement('div', { style: { flex: 1 } },
            React.createElement('div', { className: 'pc-h2', style: { marginBottom: 8 } }, food.name),
            React.createElement(Badge, { status: food.status })
          )
        ),
        React.createElement('p', { className: 'pc-body', style: { margin: '16px 0 0', textWrap: 'pretty' } }, food.guidance)
      ),
      personal && React.createElement('div', { className: 'pc-card', style: { background: personal.tone === 'safe' ? 'var(--safe-bg)' : 'var(--moderate-bg)', boxShadow: 'none', padding: '14px 16px' } },
        React.createElement('div', { style: { display: 'flex', gap: 10, alignItems: 'flex-start' } },
          React.createElement('span', { style: { color: personal.tone === 'safe' ? 'var(--safe)' : 'oklch(0.55 0.12 80)', marginTop: 1 } }, Icon.sparkle({ size: 18 })),
          React.createElement('div', null,
            React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 3 } }, 'Personalized for you'),
            React.createElement('p', { className: 'pc-body', style: { margin: 0, color: 'var(--ink)', fontWeight: 500 } }, personal.text)
          )
        )
      ),
      food.why && food.why !== '\u2014' && React.createElement('div', { className: 'pc-card' },
        React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 6 } }, 'Why it matters'),
        React.createElement('p', { className: 'pc-body', style: { margin: 0, textWrap: 'pretty' } }, food.why)
      ),
      React.createElement('div', { className: 'pc-row', style: { gap: 12 } },
        React.createElement('div', { className: 'pc-card', style: { flex: 1 } },
          React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 6 } }, 'Serving'),
          React.createElement('p', { className: 'pc-body', style: { margin: 0, fontSize: 13.5 } }, food.serving)
        ),
        React.createElement('div', { className: 'pc-card', style: { flex: 1 } },
          React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 6 } }, 'By trimester'),
          React.createElement('p', { className: 'pc-body', style: { margin: 0, fontSize: 13.5 } }, food.trimester)
        )
      ),
      food.benefits.length > 0 && React.createElement('div', { className: 'pc-card' },
        React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 10 } }, 'Good for'),
        React.createElement(TagList, { items: food.benefits })
      ),
      food.alts.length > 0 && React.createElement('div', { className: 'pc-card' },
        React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 10 } }, food.status === 'avoid' || food.status === 'caution' ? 'Safer alternatives' : 'You might also like'),
        React.createElement(TagList, { items: food.alts })
      )
    )
  );
}

function RowStatus({ status }) {
  const map = {
    safe: ['b-safe', 'Safe', 'check'],
    moderation: ['b-moderate', 'Limit', 'clock'],
    caution: ['b-caution', 'Caution', 'info'],
    avoid: ['b-avoid', 'Avoid', 'alert'],
  };
  const [cls, lbl, ic] = map[status] || map.safe;
  return React.createElement('span', { className: 'pc-badge ' + cls, style: { fontSize: 11, padding: '5px 9px', flexShrink: 0 } },
    Icon[ic]({ size: 12, stroke: 2.2 }), lbl
  );
}

function FoodRow({ food, onClick }) {
  return (
    React.createElement('div', { className: 'pc-listrow', style: { cursor: 'pointer' }, onClick },
      React.createElement('span', { className: 'lead', style: { background: 'var(--surface-2)', fontSize: 22 } }, food.emoji),
      React.createElement('span', { style: { flex: 1, minWidth: 0 } },
        React.createElement('span', { className: 'title' }, food.name),
        React.createElement('span', { className: 'meta', style: { display: 'block' } }, food.short)
      ),
      React.createElement(RowStatus, { status: food.status })
    )
  );
}

function RecoSection({ go }) {
  const reco = PC.EAT_RECO;
  return (
    React.createElement('div', { className: 'pc-card', style: { background: 'var(--safe-bg)', boxShadow: 'none' } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 } },
        React.createElement('span', { style: { color: 'var(--safe)', flexShrink: 0, display: 'flex' } }, Icon.leaf({ size: 18 })),
        React.createElement('h4', { style: { margin: 0, fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 18, color: 'var(--ink)', whiteSpace: 'nowrap' } }, 'Good to eat this week')
      ),
      React.createElement('p', { className: 'pc-body', style: { margin: '0 0 12px', fontSize: 13.5, textWrap: 'pretty' } }, reco.reason),
      React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
        reco.items.map((it, i) => React.createElement('div', { key: i, style: { display: 'flex', alignItems: 'center', gap: 12, background: 'var(--surface)', borderRadius: 14, padding: '11px 13px' } },
          React.createElement('span', { style: { width: 38, height: 38, borderRadius: 11, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 21, flexShrink: 0 } }, it.emoji),
          React.createElement('span', { style: { flex: 1, minWidth: 0 } },
            React.createElement('span', { style: { display: 'block', fontSize: 14.5, fontWeight: 600, color: 'var(--ink)' } }, it.name),
            React.createElement('span', { style: { display: 'block', fontSize: 12.5, color: 'var(--muted)', marginTop: 1 } }, it.why)
          ),
          React.createElement('span', { className: 'pc-badge b-safe', style: { fontSize: 10.5, padding: '4px 9px', flexShrink: 0 } }, it.tag)
        ))
      )
    )
  );
}

function EatScreen({ t, go, selected, setSelected }) {
  const [q, setQ] = React.useState('');
  const [cat, setCat] = React.useState('Popular');

  if (selected) {
    const food = PC.FOODS.find(f => f.name === selected);
    if (food) return React.createElement(FoodResult, { food, onBack: () => setSelected(null) });
  }

  let list = PC.FOODS;
  if (q.trim()) list = list.filter(f => f.name.toLowerCase().includes(q.toLowerCase()));
  else if (cat !== 'Popular') list = list.filter(f => f.cat === cat);

  return (
    React.createElement('div', { className: 'pc-stack' },
      React.createElement('div', { className: 'pc-topbar', style: { marginBottom: 4 } },
        React.createElement('div', null,
          React.createElement('div', { className: 'hi' }, 'Eat & drink'),
          React.createElement('div', { className: 'sub' }, 'Is it safe? Check before you bite.')
        )
      ),
      React.createElement('div', { className: 'pc-search' },
        Icon.search({ size: 19, color: 'var(--faint)' }),
        React.createElement('input', { autoFocus: false, value: q, placeholder: 'Search foods, drinks, ingredients\u2026', onChange: e => setQ(e.target.value) })
      ),
      !q && React.createElement('p', { className: 'pc-small', style: { margin: '2px 2px 0' } }, 'Search any food, drink or ingredient to see if it’s safe to have during pregnancy.'),
      !q && React.createElement('div', { className: 'pc-scroller' },
        PC.FOOD_CATS.map(c => React.createElement('button', { key: c, className: 'pc-pill' + (cat === c ? ' active' : ''), onClick: () => setCat(c) }, c))
      ),
      React.createElement('div', { className: 'pc-card' },
        list.length === 0
          ? React.createElement('p', { className: 'pc-body', style: { textAlign: 'center', padding: '20px 0', margin: 0 } }, 'No matches yet \u2014 try another search, or ask the assistant.')
          : list.map((f, i) => React.createElement(FoodRow, { key: i, food: f, onClick: () => setSelected(f.name) }))
      ),
      !q && React.createElement(RecoSection, { go }),
      React.createElement('button', {
        style: { border: 'none', background: 'var(--blue-tint)', color: 'var(--blue)', borderRadius: 16, padding: '15px', fontSize: 14.5, fontWeight: 600, fontFamily: 'var(--sans)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }
      }, Icon.chat({ size: 18 }), 'Ask: \u201CCan I eat this at ' + t.week + ' weeks?\u201D')
    )
  );
}

window.EatScreen = EatScreen;
