/* Pregnancy Compass — line icons. Attaches to window.Icon. */
(function () {
  const s = (paths, vb = 24) => ({ size = 22, color = 'currentColor', stroke = 1.8, fill = false, style } = {}) =>
    React.createElement('svg', { width: size, height: size, viewBox: `0 0 ${vb} ${vb}`, fill: 'none', style },
      paths.map((d, i) => React.createElement('path', {
        key: i, d, stroke: color, strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round',
        fill: fill ? color : 'none'
      }))
    );

  const Icon = {
    home:    s(['M3 11.5 12 4l9 7.5', 'M5 10v9.5a.5.5 0 0 0 .5.5H9v-6h6v6h3.5a.5.5 0 0 0 .5-.5V10']),
    journal: s(['M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2V4Z', 'M6 4a2 2 0 0 0-2 2v12', 'M10 9h6', 'M10 13h4']),
    eat:     s(['M6 3v8a2 2 0 0 0 4 0V3', 'M8 11v10', 'M16 3c-1.5 0-2.5 2-2.5 5s1 4 2.5 4 2.5-1 2.5-4-1-5-2.5-5Z', 'M16 12v9']),
    report:  s(['M7 3h7l4 4v14H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z', 'M14 3v4h4', 'M9.5 13l2 2 3.5-4']),
    plan:    s(['M9 4h6', 'M9 4a2 2 0 0 0-2 2v0H5.5A1.5 1.5 0 0 0 4 7.5v11A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 18.5 6H17a2 2 0 0 0-2-2', 'M8.5 12l1.5 1.5L13 10', 'M8.5 16.5h7']),
    search:  s(['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'm21 21-4.3-4.3']),
    chevR:   s(['m9 5 7 7-7 7']),
    chevL:   s(['m15 5-7 7 7 7']),
    plus:    s(['M12 5v14', 'M5 12h14']),
    camera:  s(['M4 8a2 2 0 0 1 2-2h1l1.2-1.6a1 1 0 0 1 .8-.4h6a1 1 0 0 1 .8.4L18 6h0a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z', 'M12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z']),
    image:   s(['M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z', 'M9 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z', 'm5 18 5-5 3 3 3-3 3 4']),
    pdf:     s(['M7 3h7l4 4v14H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z', 'M14 3v4h4', 'M9 13h1.5a1 1 0 0 1 0 3H9v-3Zm0 0v5']),
    pencil:  s(['M4 20h4L19 9a2 2 0 0 0-3-3L5 17v3Z', 'M14 7l3 3']),
    heart:   s(['M12 20s-7-4.3-9.2-8.5C1.3 8.3 2.8 5 6 5c2 0 3.2 1.4 3.9 2.5C10.6 6.4 12 5 14 5c3.2 0 4.7 3.3 3.2 6.5C19 15.7 12 20 12 20Z']),
    leaf:    s(['M5 19C4 11 9 5 19 5c0 10-6 15-14 14Z', 'M5 19c3.5-4.5 7-7 11-9']),
    stethoscope: s(['M6 3v5a4 4 0 0 0 8 0V3', 'M6 3H4.5M14 3h1.5', 'M10 16v1a4 4 0 0 0 8 0v-2', 'M18 13a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z']),
    chat:    s(['M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-4 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z']),
    drop:    s(['M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11Z']),
    bell:    s(['M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z', 'M10 19a2 2 0 0 0 4 0']),
    sparkle: s(['M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6L12 4Z', 'M18 15l.7 1.8L20.5 17l-1.8.7L18 19l-.7-1.3L15.5 17l1.8-.2L18 15Z']),
    info:    s(['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 11v5', 'M12 8h.01']),
    alert:   s(['M12 3 2 20h20L12 3Z', 'M12 10v4', 'M12 17h.01']),
    flame:   s(['M12 3c1 4 4 5 4 9a4 4 0 0 1-8 0c0-1 .5-2 1-2.5C9.5 11 12 8 12 3Z']),
    moon:    s(['M20 14a8 8 0 1 1-9-11 6 6 0 0 0 9 11Z']),
    clock:   s(['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7v5l3 2']),
    calendar:s(['M5 6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1Z', 'M5 9h14', 'M9 3v4M15 3v4']),
    upload:  s(['M12 16V4', 'm7 9 5-5 5 5', 'M5 20h14']),
    check:   s(['m5 12 4.5 4.5L19 7']),
    bottle:  s(['M10 3h4', 'M10 5h4l1 3v11a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V8l1-3Z', 'M9 11h6']),
  };

  window.Icon = Icon;
})();
