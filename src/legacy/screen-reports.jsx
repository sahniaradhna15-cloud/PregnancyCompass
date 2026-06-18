/* Pregnancy Compass — Reports upload & analysis */

function TrendCard() {
  const trends = PC.TRENDS || {};
  const names = Object.keys(trends);
  const [sel, setSel] = React.useState(names.includes('Hemoglobin') ? 'Hemoglobin' : names[0]);
  if (!names.length) return null;
  const tr = trends[sel] || trends[names[0]];
  if (!tr || !tr.points || !tr.points.length) return null;
  const max = Math.max(...tr.points.map(p => p.v)) * 1.12;
  return (
    React.createElement('div', { className: 'pc-card' },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 } },
        React.createElement('div', { style: { flex: 1, minWidth: 0 } },
          names.length > 1
            ? React.createElement('select', {
                value: sel, onChange: e => setSel(e.target.value),
                style: { fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 500, color: 'var(--ink)', border: 'none', background: 'transparent', padding: '1px 2px', marginBottom: 2, cursor: 'pointer', maxWidth: '100%' }
              }, names.map(n => React.createElement('option', { key: n, value: n }, n + ' trend')))
            : React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 2 } }, sel + ' trend'),
          React.createElement('p', { className: 'pc-small', style: { margin: 0 } }, tr.target ? ('Target ' + tr.target) : (tr.unit || ''))
        ),
        React.createElement('span', { className: 'pc-badge b-borderline', style: { fontSize: 11 } }, 'Watching')
      ),
      React.createElement('div', { className: 'pc-trend' },
        tr.points.map((p, i) => React.createElement('div', { key: i, className: 'col' },
          React.createElement('span', { className: 'vlab' }, p.v),
          React.createElement('div', { className: 'barv', style: { height: (p.v / max * 70) + 'px' } }),
          React.createElement('span', { className: 'wlab' }, p.label || ('Wk ' + p.w))
        ))
      )
    )
  );
}

function ValueCard({ v }) {
  const detailed = v.status !== 'normal';
  const [open, setOpen] = React.useState(false);
  const show = detailed || open;
  return (
    React.createElement('div', { className: 'pc-card', style: detailed ? { borderLeft: '3px solid ' + (v.status === 'low' || v.status === 'borderline' ? 'var(--caution)' : 'var(--avoid)') } : null },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 12, cursor: detailed ? 'default' : 'pointer' }, onClick: () => !detailed && setOpen(o => !o) },
        React.createElement('div', { style: { flex: 1 } },
          React.createElement('div', { style: { fontSize: 15, fontWeight: 700, color: 'var(--ink)' } }, v.name),
          React.createElement('div', { className: 'pc-small', style: { marginTop: 1 } }, 'Range ' + v.range + (v.unit ? ' ' + v.unit : ''))
        ),
        React.createElement('div', { style: { textAlign: 'right' } },
          React.createElement('div', { style: { fontFamily: 'var(--serif)', fontSize: 20, fontWeight: 500, color: 'var(--ink)' } }, v.value, v.unit && React.createElement('span', { style: { fontSize: 12, color: 'var(--muted)', marginLeft: 2 } }, v.unit)),
          React.createElement('div', { style: { marginTop: 3 } }, React.createElement(Badge, { status: v.status }))
        )
      ),
      show && (v.means || v.symptoms.length > 0) && React.createElement('div', { style: { marginTop: 14, display: 'flex', flexDirection: 'column', gap: 14 } },
        v.means && React.createElement('div', null,
          React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 5 } }, 'What it means'),
          React.createElement('p', { className: 'pc-body', style: { margin: 0, textWrap: 'pretty' } }, v.means)
        ),
        v.why && React.createElement('div', null,
          React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 5 } }, 'Why it matters'),
          React.createElement('p', { className: 'pc-body', style: { margin: 0, textWrap: 'pretty' } }, v.why)
        ),
        v.symptoms.length > 0 && React.createElement('div', null,
          React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 8 } }, 'Possible symptoms'),
          React.createElement(Bullets, { items: v.symptoms, variant: 'warn' })
        ),
        v.foods.length > 0 && React.createElement('div', null,
          React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 8 } }, 'Supportive foods'),
          React.createElement(TagList, { items: v.foods })
        ),
        v.questions.length > 0 && React.createElement('div', { style: { background: 'var(--blue-tint)', borderRadius: 14, padding: '12px 14px' } },
          React.createElement('p', { className: 'pc-section-title', style: { marginBottom: 8 } }, 'Ask your doctor'),
          React.createElement(Bullets, { items: v.questions })
        ),
        v.followup && v.followup !== '\u2014' && React.createElement('p', { className: 'pc-small', style: { margin: 0, fontStyle: 'italic' } }, '\u21BB ' + v.followup)
      )
    )
  );
}

function ReportDetail({ report, onBack }) {
  return (
    React.createElement('div', { className: 'pc-stack pc-fade' },
      React.createElement('div', { className: 'pc-sheet-head' },
        React.createElement('button', { className: 'pc-back', onClick: onBack }, Icon.chevL({ size: 18 })),
        React.createElement('span', { className: 'pc-section-title' }, 'Report analysis')
      ),
      React.createElement('div', { className: 'pc-card' },
        React.createElement('div', { className: 'pc-h2', style: { marginBottom: 8 } }, report.title),
        React.createElement('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
          React.createElement('span', { className: 'pc-chip' }, report.date),
          React.createElement('span', { className: 'pc-chip' }, 'Week ' + report.week),
          React.createElement('span', { className: 'pc-chip ' + (report.flagged ? 'pink' : 'blue') }, report.flagged ? report.flagged + ' to review' : 'All normal')
        ),
        React.createElement('p', { className: 'pc-small', style: { margin: '10px 0 0' } }, report.lab)
      ),
      React.createElement('p', { className: 'pc-body', style: { margin: '0 4px', fontSize: 13.5 } }, 'We translated each value into plain language. Flagged results are explained in full \u2014 tap a normal value to read more.'),
      report.values.map((v, i) => React.createElement(ValueCard, { key: i, v }))
    )
  );
}

function ReportsScreen({ t, go, selected, setSelected }) {
  if (selected) {
    const r = PC.REPORTS.find(x => x.id === selected);
    if (r) return React.createElement(ReportDetail, { report: r, onBack: () => setSelected(null) });
  }
  const methods = [
    { ic: 'image', t: 'Photo' }, { ic: 'pdf', t: 'PDF' }, { ic: 'pencil', t: 'Manual' }
  ];
  return (
    React.createElement('div', { className: 'pc-stack' },
      React.createElement('div', { className: 'pc-topbar', style: { marginBottom: 4 } },
        React.createElement('div', null,
          React.createElement('div', { className: 'hi' }, 'Reports'),
          React.createElement('div', { className: 'sub' }, 'Your labs, in plain language')
        )
      ),
      React.createElement('div', { className: 'pc-card', style: { background: 'var(--blue-tint)', boxShadow: 'none', cursor: 'pointer' }, onClick: () => window.__pcAddReport && window.__pcAddReport() },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 13 } },
          React.createElement('span', { style: { width: 44, height: 44, borderRadius: 13, background: 'var(--surface)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, Icon.upload({ size: 22 })),
          React.createElement('div', { style: { flex: 1 } },
            React.createElement('div', { style: { fontFamily: 'var(--serif)', fontSize: 17, fontWeight: 500 } }, 'Upload a new report'),
            React.createElement('div', { className: 'pc-small' }, "We'll read it and explain every value")
          )
        ),
        React.createElement('div', { className: 'pc-upload', style: { marginTop: 14, gridTemplateColumns: 'repeat(3,1fr)' } },
          methods.map((m, i) => React.createElement('button', { key: i, style: { padding: '14px 6px' }, onClick: (e) => { e.stopPropagation(); window.__pcAddReport && window.__pcAddReport(); } },
            React.createElement('span', { className: 'ic', style: { width: 36, height: 36 } }, Icon[m.ic]({ size: 18 })),
            React.createElement('span', { className: 't', style: { fontSize: 12 } }, m.t)
          ))
        )
      ),
      React.createElement('div', { className: 'pc-card' },
        React.createElement(SectionHead, { title: 'Needs your attention' }),
        PC.INSIGHTS.filter(i => i.status !== 'normal').map((it, i) => React.createElement('div', { key: i, className: 'pc-listrow' },
          React.createElement('span', { className: 'pc-dot dot-' + it.status }),
          React.createElement('span', { style: { flex: 1 } },
            React.createElement('span', { className: 'title' }, it.label),
            React.createElement('span', { className: 'meta', style: { display: 'block' } }, it.note)
          ),
          React.createElement('span', { style: { fontSize: 13.5, fontWeight: 700, color: 'var(--ink)' } }, it.value)
        ))
      ),
      React.createElement(TrendCard, null),
      React.createElement('div', null,
        React.createElement(SectionHead, { title: 'Your reports' }),
        React.createElement('div', { className: 'pc-card' },
          PC.REPORTS.map((r, i) => React.createElement('div', { key: i, className: 'pc-listrow', style: { cursor: 'pointer' }, onClick: () => setSelected(r.id) },
            React.createElement('span', { className: 'lead', style: { background: 'var(--surface-2)', color: 'var(--ink-soft)' } }, Icon.report({ size: 20 })),
            React.createElement('span', { style: { flex: 1 } },
              React.createElement('span', { className: 'title' }, r.title),
              React.createElement('span', { className: 'meta', style: { display: 'block' } }, r.date + '  \u00B7  ' + (r.flagged ? r.flagged + ' to review' : 'All normal'))
            ),
            Icon.chevR({ size: 17, color: 'var(--faint)' })
          ))
        )
      )
    )
  );
}

window.ReportsScreen = ReportsScreen;
