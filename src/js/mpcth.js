{
  const $ = id => document.getElementById(id), STEPS = 60, DT = OCP.DT;
  /* ---- 1. Horizon and the terminal cost ---- */
  {
    let log = [], at = 20;
    function run() {
      const N = +$('N').value, term = $('term').getAttribute('aria-pressed') === 'true' ? 10 : 0;
      let x = [1.5, 0], warm, J = 0, settle = null;
      log = [];
      const t0 = performance.now();
      for (let k = 0; k < STEPS; k++) {
        const p = OCP.plan(x, N, warm, term);
        warm = [...p.u.slice(1), 0];
        const u = Math.max(-OCP.UMAX, Math.min(OCP.UMAX, p.u[0]));
        J += OCP.stage(x, u);
        log.push({ x: x.slice(), u, plan: p.path });
        x = OCP.step(x, u);
        if (settle === null && Math.hypot(x[0], x[1]) < 0.05) settle = (k + 1) * DT;
      }
      $('cost').textContent = J.toFixed(1);
      $('settle').textContent = settle === null ? 'never' : settle.toFixed(1);
      $('solve').textContent = ((performance.now() - t0) / STEPS).toFixed(1);
      $('NV').textContent = N + (N === 1 ? ' step' : ' steps') + ' (' + (N * DT).toFixed(1) + ' s)';
      $('mpcSay').textContent = term
        ? 'With a terminal cost, a horizon of three already does almost as well as twenty. The terminal term stands in for everything beyond the horizon.'
        : (N < 6 ? 'Without a terminal cost, a short horizon is short-sighted: the controller stops caring at the end of the window, and pays for it.' : 'Long enough, and it no longer matters: the horizon itself reaches far enough to see the consequences.');
      draw();
    }
    const draw = Chart.fit($('loop'), w => w < 620 ? 620 : 330, (w, h) => {
      if (!log.length) return;
      const svg = $('loop'), two = w >= 620, pw = two ? (w - 40) / 2 : w, ph = two ? h : h / 2;
      const t = log.map((_, i) => i * DT), now = log[at];
      const a = Chart.panel(svg, { box: [38, 30, pw - 8, ph - 28], x: [0, STEPS * DT], y: [-2.6, 2.6], title: 'States x₁ and x₂', xt: [0, 4, 8, 12], xl: 'Time', yt: [-2, 0, 2] });
      a.line([0, STEPS * DT], [0, 0], { stroke: 'var(--rule)' });
      a.line(t, log.map(q => q.x[0]), { stroke: 'var(--ink)' });
      a.line(t, log.map(q => q.x[1]), { stroke: 'var(--point)' });
      const future = now.plan.map((_, i) => at * DT + i * DT);
      a.line(future, now.plan.map(q => q[0]), { stroke: 'var(--model)', 'stroke-width': 4.5 });
      Chart.el(svg, 'line', { x1: a.x(at * DT), x2: a.x(at * DT), y1: a.y(2.6), y2: a.y(-2.6), stroke: 'var(--model)', 'stroke-dasharray': '3 4' });
      const ox = two ? pw + 40 : 0, oy = two ? 0 : ph;
      const b = Chart.panel(svg, { box: [ox + 38, oy + 30, ox + pw - 8, oy + ph - 28], x: [0, STEPS * DT], y: [-1.15, 1.15], title: 'Input u', unit: 'held between −1 and 1', xt: [0, 4, 8, 12], xl: 'Time', yt: [-1, 0, 1] });
      for (const v of [-1, 1]) b.line([0, STEPS * DT], [v, v], { stroke: 'var(--point)', 'stroke-dasharray': '4 4' });
      b.line(t.flatMap(v => [v, v + DT]), log.flatMap(q => [q.u, q.u]), { stroke: 'var(--ink)', 'stroke-width': 2 });
      Chart.el(svg, 'line', { x1: b.x(at * DT), x2: b.x(at * DT), y1: b.y(1.15), y2: b.y(-1.15), stroke: 'var(--model)', 'stroke-dasharray': '3 4' });
      $('atV').textContent = (at * DT).toFixed(1);
    });
    $('N').addEventListener('input', run);
    $('at').addEventListener('input', e => { at = +e.target.value; draw(); });
    $('term').addEventListener('click', e => { const b = e.currentTarget; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); run(); });
    run();
  }
  /* ---- 2. Turning it into an NLP ---- */
  {
    let kind = 'single';
    const WORDS = {
      single: ['Single shooting', 'Only the inputs are unknowns. The states are whatever the integrator produces, so the problem is small, but every late constraint depends on every early input.'],
      multiple: ['Multiple shooting', 'The states at each interval become unknowns too, tied together by equality constraints. Many more variables, but each one touches only its neighbours.'],
      collocation: ['Direct collocation', 'The integrator itself is written as constraints: a polynomial through each interval that must satisfy the equations at fixed points. The largest problem, and the sparsest.']
    };
    const draw = Chart.fit($('spars'), w => Math.min(430, Math.max(300, w * 0.62)), (w, h) => {
      const N = +$('Nt').value, s = OCP.structure(kind, N), svg = $('spars');
      const rows = s.rows.length, cols = s.n, L = 40, T = 44, size = Math.min((w - L - 14) / cols, (h - T - 24) / Math.max(rows, 1));
      const nz = s.rows.reduce((q, r) => q + r.cols.length, 0);
      Chart.el(svg, 'text', { x: 0, y: 16, class: 'title' }, 'Which unknown each equation touches');
      for (const b of s.block) {
        Chart.el(svg, 'rect', { x: L + b.from * size, y: T - 9, width: Math.max(1, b.k * size), height: 6, fill: b.label === 'controls' ? 'var(--point)' : b.label === 'states' ? 'var(--model)' : 'var(--soft)' });
      }
      s.rows.forEach((r, i) => { for (const c of r.cols) Chart.el(svg, 'rect', { x: L + c * size, y: T + i * size, width: Math.max(1, size - 0.5), height: Math.max(1, size - 0.5), fill: r.label === 'collocation' ? 'var(--soft)' : r.label === 'start' ? 'var(--point)' : 'var(--model)' }); });
      Chart.el(svg, 'text', { x: L - 8, y: T + 12, 'text-anchor': 'end' }, '1');
      Chart.el(svg, 'text', { x: L - 8, y: T + rows * size, 'text-anchor': 'end' }, rows);
      $('vars').textContent = s.n; $('eqs').textContent = s.rows.length;
      $('dens').textContent = (100 * nz / (s.n * Math.max(rows, 1))).toFixed(1) + '%';
      $('NtV').textContent = N;
      $('kindName').textContent = WORDS[kind][0];
      $('kindSay').textContent = WORDS[kind][1] + ' ' + s.note;
    });
    $('kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.kind; $('kinds').querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); draw(); });
    $('Nt').addEventListener('input', draw);
    const sens = Chart.fit($('sens'), 240, (w, h) => {
      const p = Chart.panel($('sens'), { box: [38, 30, w - 10, h - 28], x: [0, 30], y: [0, 4.5], title: 'How much the last state moves when the first input is nudged', xt: [0, 10, 20, 30], xl: 'Steps', yt: [0, 2, 4] });
      const t = Array.from({ length: 31 }, (_, i) => i);
      p.line(t, t.map(n => n ? OCP.sensitivity([0.02, 0], n) : 0), { stroke: 'var(--model)' });
    });
  }
  let wide = 0;
  new ResizeObserver(() => { const w = document.querySelector('.demo').clientWidth; if (w !== wide) { wide = w; dispatchEvent(new Event('resize')); } }).observe(document.querySelector('.demo'));
}
