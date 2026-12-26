{
  const $ = id => document.getElementById(id), N = Numeric;
  /* ---- 1. Descent: Rosenbrock, three classical methods ---- */
  {
    const f = x => 100 * (x[1] - x[0] ** 2) ** 2 + (1 - x[0]) ** 2;
    const grad = x => [-400 * x[0] * (x[1] - x[0] ** 2) - 2 * (1 - x[0]), 200 * (x[1] - x[0] ** 2)];
    const hess = x => [[1200 * x[0] ** 2 - 400 * x[1] + 2, -400 * x[0]], [-400 * x[0], 200]];
    const METHODS = [['newton', 'Newton', 'var(--model)'], ['bfgs', 'BFGS', 'var(--point)'], ['grad', 'Steepest descent', 'var(--ink)']];
    let start = [-1.2, 1], runs = {};
    const go = () => { runs = {}; for (const [m] of METHODS) runs[m] = N.descend(m, f, grad, hess, start); };
    go();
    const redraw = Chart.fit($('descent'), w => Math.min(430, Math.max(330, w * 0.62)), (w, h) => {
      const svg = $('descent'), p = Chart.panel(svg, { box: [38, 30, w - 10, h - 30], x: [-1.7, 2.1], y: [-0.6, 3], title: 'Rosenbrock’s valley', unit: 'the classic hard test', xt: [-1, 0, 1, 2], yt: [0, 1, 2, 3] });
      for (const v of [2, 20, 100, 400, 1200]) {        /* contour f = v, drawn as two branches */
        for (const s of [1, -1]) {
          const xs = [], ys = [];
          for (let a = -1.7; a <= 2.1; a += 0.01) { const d = v - (1 - a) ** 2; if (d < 0) { xs.push(a); ys.push(null); continue; } xs.push(a); ys.push(a * a + s * Math.sqrt(d / 100)); }
          p.line(xs, ys, { stroke: 'var(--rule)', 'stroke-width': 1.2 });
        }
      }
      Chart.el(svg, 'circle', { cx: p.x(1), cy: p.y(1), r: 7, fill: 'none', stroke: 'var(--soft)', 'stroke-width': 2 });
      for (const [m, , colour] of METHODS) {
        const path = runs[m].path.filter((_, i, a) => a.length < 400 || i % Math.ceil(a.length / 400) === 0);
        p.line(path.map(q => q[0]), path.map(q => q[1]), { stroke: colour, 'stroke-width': m === 'grad' ? 1.6 : 2.6 });
      }
      Chart.el(svg, 'circle', { cx: p.x(start[0]), cy: p.y(start[1]), r: 6, fill: 'var(--ink)', stroke: 'var(--tint)', 'stroke-width': 2 });
      $('counts').innerHTML = METHODS.map(([m, name, colour]) => `<div><strong style="color:${colour}">${runs[m].done ? runs[m].n : 'over ' + runs[m].n}</strong><span>${name}</span></div>`).join('');
      $('startV').textContent = `(${start[0].toFixed(1)}, ${start[1].toFixed(1)})`;
    });
    $('descent').addEventListener('click', e => {
      const b = $('descent').getBoundingClientRect(), w = b.width, hh = b.height;
      start = [(e.clientX - b.left - 38) / (w - 48) * 3.8 - 1.7, 3 - (e.clientY - b.top - 30) / (hh - 60) * 3.6];
      start = [Math.max(-1.7, Math.min(2.1, start[0])), Math.max(-0.6, Math.min(3, start[1]))];
      go(); redraw();
    });
    $('reset').addEventListener('click', () => { start = [-1.2, 1]; go(); redraw(); });
  }
  /* ---- 2. The KKT conditions ---- */
  {
    let t = [1.6, 1.4], show = 'kkt';
    const redraw = Chart.fit($('kkt'), w => Math.min(430, Math.max(330, w * 0.72)), (w, h) => {
      const svg = $('kkt'), s = KKT.solveAt(t), p = Chart.panel(svg, { box: [38, 30, w - 10, h - 30], x: [-0.45, 2.1], y: [-0.45, 2.1], title: 'Feasible set and the closest point in it', xt: [0, 1, 2], yt: [0, 1, 2] });
      Chart.el(svg, 'path', { d: `M${p.x(0)} ${p.y(0)}L${p.x(1)} ${p.y(0)}L${p.x(0)} ${p.y(1)}Z`, fill: 'var(--model)', 'fill-opacity': 0.18, stroke: 'var(--model)', 'stroke-width': 2 });
      const r = Math.hypot(s.p[0] - t[0], s.p[1] - t[1]);
      const defs0 = Chart.el(svg, 'defs'), cp = Chart.el(defs0, 'clipPath', { id: 'box' });
      Chart.el(cp, 'rect', { x: 38, y: 30, width: Math.max(0, w - 48), height: Math.max(0, h - 60) });
      const inside = Chart.el(svg, 'g', { 'clip-path': 'url(#box)' });
      Chart.el(inside, 'circle', { cx: p.x(t[0]), cy: p.y(t[1]), r: Math.abs(p.x(r) - p.x(0)), fill: 'none', stroke: 'var(--soft)', 'stroke-dasharray': '4 4' });
      if (show === 'kkt' && s.set.length) {      /* gradient of f balanced by the active constraints */
        const g = [2 * (s.p[0] - t[0]), 2 * (s.p[1] - t[1])], k = 0.16;
        const arrow = (dx, dy, colour, wide) => Chart.el(svg, 'line', { x1: p.x(s.p[0]), y1: p.y(s.p[1]), x2: p.x(s.p[0] + dx * k), y2: p.y(s.p[1] + dy * k), stroke: colour, 'stroke-width': wide, 'marker-end': 'url(#tip)' });
        const defs = Chart.el(svg, 'defs'), mk = Chart.el(defs, 'marker', { id: 'tip', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' });
        Chart.el(mk, 'path', { d: 'M0 0L10 5L0 10Z', fill: 'context-stroke' });
        arrow(-g[0], -g[1], 'var(--point)', 3.5);
        for (let i = 0; i < 3; i++) if (s.mu[i] > 1e-9) arrow(s.mu[i] * KKT.A[i][0], s.mu[i] * KKT.A[i][1], 'var(--ink)', 2.5);
      }
      Chart.el(inside, 'line', { x1: p.x(t[0]), y1: p.y(t[1]), x2: p.x(s.p[0]), y2: p.y(s.p[1]), stroke: 'var(--soft)', 'stroke-width': 1.5 });
      Chart.el(inside, 'circle', { cx: p.x(t[0]), cy: p.y(t[1]), r: 6, fill: 'var(--soft)' });
      Chart.el(svg, 'circle', { cx: p.x(s.p[0]), cy: p.y(s.p[1]), r: 8, fill: 'var(--point)', stroke: 'var(--tint)', 'stroke-width': 2.5 });
      $('active').textContent = s.set.length ? s.set.map(i => KKT.names[i]).join(' and ') : 'none';
      $('mus').innerHTML = KKT.names.map((n, i) => `<div><strong>${s.mu[i].toFixed(2)}</strong><span>${n}</span></div>`).join('');
      $('kktSay').textContent = s.set.length === 0 ? 'The target is already feasible, so no constraint is doing any work and every multiplier is zero.'
        : 'The orange arrow is the direction the objective wants to go. The dark arrows are the active constraints pushing back. At the solution they cancel exactly: that is the KKT condition.';
    });
    const move = e => { const b = $('kkt').getBoundingClientRect(); t = [Math.max(-0.4, Math.min(2.05, (e.clientX - b.left - 38) / (b.width - 48) * 2.55 - 0.45)), Math.max(-0.4, Math.min(2.05, 2.1 - (e.clientY - b.top - 30) / (b.height - 60) * 2.55))]; redraw(); };
    $('kkt').addEventListener('pointerdown', e => { $('kkt').setPointerCapture(e.pointerId); move(e); });
    $('kkt').addEventListener('pointermove', e => { if (e.buttons) move(e); });
  }
  /* ---- 3. The interior point path ---- */
  {
    const t = [1.6, 1.4];
    let k = 10;
    const redraw = Chart.fit($('barrier'), w => Math.min(400, Math.max(300, w * 0.66)), (w, h) => {
      const svg = $('barrier'), road = KKT.path(t), exact = KKT.solveAt(t);
      const p = Chart.panel(svg, { box: [38, 30, w - 10, h - 30], x: [-0.15, 1.15], y: [-0.15, 1.15], title: 'The central path', unit: 'as the barrier is relaxed', xt: [0, 0.5, 1], yt: [0, 0.5, 1] });
      Chart.el(svg, 'path', { d: `M${p.x(0)} ${p.y(0)}L${p.x(1)} ${p.y(0)}L${p.x(0)} ${p.y(1)}Z`, fill: 'var(--model)', 'fill-opacity': 0.18, stroke: 'var(--model)', 'stroke-width': 2 });
      p.line(road.map(q => q.p[0]), road.map(q => q.p[1]), { stroke: 'var(--ink)', 'stroke-width': 2, 'stroke-dasharray': '3 3' });
      road.slice(0, k + 1).forEach((q, i) => Chart.el(svg, 'circle', { cx: p.x(q.p[0]), cy: p.y(q.p[1]), r: i === k ? 8 : 3.5, fill: i === k ? 'var(--point)' : 'var(--ink)', stroke: i === k ? 'var(--tint)' : 'none', 'stroke-width': 2.5 }));
      Chart.el(svg, 'circle', { cx: p.x(exact.p[0]), cy: p.y(exact.p[1]), r: 7, fill: 'none', stroke: 'var(--soft)', 'stroke-width': 2 });
      const q = road[k];
      $('muV').textContent = q.mu < 0.001 ? q.mu.toExponential(0) : q.mu.toPrecision(2);
      $('gap').textContent = Math.hypot(q.p[0] - exact.p[0], q.p[1] - exact.p[1]).toExponential(1);
    });
    $('mu').addEventListener('input', e => { k = +e.target.value; redraw(); });
  }
  let wide = 0;
  new ResizeObserver(() => { const w = document.querySelector('.demo').clientWidth; if (w !== wide) { wide = w; dispatchEvent(new Event('resize')); } }).observe(document.querySelector('.demo'));
}
