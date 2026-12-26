/* Gaussian process demos. The data are daily biogas values from the 164-day
   digester experiment in doi.org/10.1145/3680281, as published in OpenAD-lib. */
{
  const TRUTH = [0.43, 0.388, 0.358, 0.338, 0.329, 0.331, 0.339, 0.341, 0.325, 0.312, 0.321, 0.333, 0.321, 0.282, 0.317, 0.498, 0.69, 0.752, 0.715, 0.652, 0.625, 0.641, 0.689, 0.737, 0.757, 0.746, 0.709, 0.654, 0.612, 0.609, 0.646, 0.711, 0.766, 0.77, 0.704, 0.655, 0.699, 0.746, 0.71, 0.654, 0.682, 0.863, 1.138, 1.413, 1.578, 1.558, 1.427, 1.295, 1.255, 1.321, 1.467, 1.577, 1.553, 1.449, 1.362, 1.375, 1.523, 1.562, 0.796, 0.357, 0.369, 0.552, 0.623, 0.522, 0.654, 0.645, 1.325, 1.154, 1.172, 2.268, 2.283, 2.096, 1.91, 1.575, 1.271, 1.257, 1.793, 2.555, 2.069, 2.122, 2.337, 2.431, 2.366, 2.104, 1.608, 1.187, 1.722, 1.772, 1.429, 1.369, 1.804, 1.901, 2.586, 2.314, 2.003, 1.932, 1.969, 1.985, 1.93, 1.983, 2.041, 1.955, 1.768, 1.572, 1.458, 1.515, 1.778, 2.067, 2.218, 2.231, 2.148, 2.01, 1.86, 1.734, 1.65, 1.62, 1.63, 1.664, 1.704, 1.733, 1.733, 1.691, 1.619, 1.575, 1.632, 1.86, 2.187, 2.198, 2.143, 2.032, 1.862, 1.654, 1.432, 1.426, 2.05, 2.032, 2.043, 2.214, 2.362, 2.305, 2.17, 2.586, 2.407, 2.62, 2.549, 2.2, 1.936, 2.118, 2.553, 2.065, 2.58, 2.815, 2.546, 2.127, 1.888, 1.978, 2.184, 2.265, 2.219, 2.106, 1.982, 1.906, 1.935, 2.128];
  const N = TRUTH.length, SPREAD = 0.7, NOISE = 0.15, $ = id => document.getElementById(id);

  function cholesky(A) {
    const n = A.length, L = A.map(() => new Float64Array(n));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
    }
    return L;
  }
  const forward = (L, b) => { const z = []; for (let i = 0; i < b.length; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * z[k]; z.push(s / L[i][i]); } return z; };
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

  /* Mean and 95% band for every day, given measurements on some days. */
  function predict(days, reach) {
    const k = (a, b) => SPREAD ** 2 * Math.exp(-((a - b) ** 2) / (2 * reach ** 2));
    const y = days.map(d => TRUTH[d]), centre = y.reduce((s, v) => s + v, 0) / y.length;
    const L = cholesky(days.map((a, i) => days.map((b, j) => k(a, b) + (i === j ? NOISE ** 2 : 0))));
    const z = forward(L, y.map(v => v - centre));
    return TRUTH.map((_, d) => {
      const v = forward(L, days.map(a => k(a, d)));
      const sd = Math.sqrt(Math.max(SPREAD ** 2 - dot(v, v), 0) + NOISE ** 2);
      return { mean: centre + dot(v, z), low: centre + dot(v, z) - 1.96 * sd, high: centre + dot(v, z) + 1.96 * sd, sd };
    });
  }

  function axes(svg, w, h, box) {
    const x = d => box.l + d / (N - 1) * (w - box.l - box.r), y = v => h - box.b - (v + 0.6) / 4.2 * (h - box.t - box.b);
    for (const v of [0, 1, 2, 3]) {
      Chart.el(svg, 'line', { x1: box.l, x2: w - box.r, y1: y(v), y2: y(v), stroke: 'var(--rule)' });
      Chart.el(svg, 'text', { x: box.l - 8, y: y(v) + 5, 'text-anchor': 'end' }, v);
    }
    for (const d of w < 500 ? [0, 80, 160] : [0, 40, 80, 120, 160]) Chart.el(svg, 'text', { x: x(d), y: h - 8, 'text-anchor': d ? 'middle' : 'start' }, d ? d : 'Day 0');
    Chart.el(svg, 'text', { x: 0, y: 14, class: 'title' }, 'Biogas, litres per day');
    return { x, y };
  }
  function band(svg, p, x, y) {
    Chart.el(svg, 'path', { d: Chart.line(p.map(q => q.high), x, y) + [...p.keys()].reverse().map(i => `L${x(i).toFixed(1)} ${y(p[i].low).toFixed(1)}`).join('') + 'Z', fill: 'var(--model)', 'fill-opacity': 0.22 });
    Chart.el(svg, 'path', { d: Chart.line(p.map(q => q.mean), x, y), fill: 'none', stroke: 'var(--model)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  }
  const truthLine = (svg, x, y) => Chart.el(svg, 'path', { d: Chart.line(TRUTH, x, y), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.5, 'stroke-dasharray': '2 3' });
  const dots = (svg, days, x, y, r) => days.forEach(d => Chart.el(svg, 'circle', { cx: x(d), cy: y(TRUTH[d]), r, fill: 'var(--point)', stroke: 'var(--tint)', 'stroke-width': 2 }));
  const box = { l: 30, r: 10, t: 30, b: 30 };

  /* Demo 1: choose where to measure */
  const START = [4, 45, 85, 108];
  let days = [...START], shown = false, cursor = null, p, scale;
  const svg = $('gp'), reach = $('reach');
  const typical = () => Math.sqrt(TRUTH.reduce((s, v, d) => s + (v - p[d].mean) ** 2, 0) / N);
  const redraw = Chart.fit(svg, w => Math.min(420, Math.max(280, w * 0.42)), (w, h) => {
    p = predict(days, +reach.value);
    const { x, y } = scale = axes(svg, w, h, box);
    band(svg, p, x, y);
    if (shown) truthLine(svg, x, y);
    dots(svg, days, x, y, 6);
    scale.mark = Chart.el(svg, 'g', { 'pointer-events': 'none' });
    drawCursor();
    $('count').textContent = days.length;
    $('error').textContent = typical().toFixed(2);
    $('widest').textContent = '±' + (1.96 * Math.max(...p.map(q => q.sd))).toFixed(1);
    $('reachValue').textContent = reach.value + ' days';
  });
  function drawCursor() {
    const g = scale.mark;
    g.replaceChildren();
    if (cursor === null) return;
    const q = p[cursor], cx = scale.x(cursor), right = cx > svg.clientWidth / 2;
    Chart.el(g, 'line', { x1: cx, x2: cx, y1: box.t, y2: svg.clientHeight - box.b, stroke: 'var(--ink)', 'stroke-opacity': 0.5 });
    const label = Chart.el(g, 'text', { x: cx + (right ? -8 : 8), y: box.t + 14, 'text-anchor': right ? 'end' : 'start', class: 'title', stroke: 'var(--tint)', 'stroke-width': 5, 'paint-order': 'stroke' },
      `Day ${cursor}: ${q.mean.toFixed(1)} ± ${(1.96 * q.sd).toFixed(1)}`);
    label.style.fill = 'var(--ink)';
  }
  function measure(day, why) {
    if (days.includes(day)) return;
    const q = p[day], v = TRUTH[day], inside = v >= q.low && v <= q.high;
    days.push(day);
    redraw();
    $('say').textContent = `${why} Day ${day}: the model expected ${q.mean.toFixed(1)} ± ${(1.96 * q.sd).toFixed(1)}. The lab measured ${v.toFixed(1)}, ${inside ? 'inside' : 'outside'} the band.`;
  }
  const dayAt = e => Math.max(0, Math.min(N - 1, Math.round((e.clientX - svg.getBoundingClientRect().left - box.l) / (svg.clientWidth - box.l - box.r) * (N - 1))));
  svg.addEventListener('pointermove', e => { cursor = dayAt(e); drawCursor(); });
  svg.addEventListener('pointerleave', () => { cursor = null; drawCursor(); });
  svg.addEventListener('click', e => measure(dayAt(e), 'You chose.'));
  svg.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10 }[e.key];
    if (step) { cursor = Math.max(0, Math.min(N - 1, (cursor ?? 80) + step)); drawCursor(); e.preventDefault(); }
    if (e.key === 'Enter' && cursor !== null) measure(cursor, 'You chose.');
  });
  svg.addEventListener('blur', () => { cursor = null; drawCursor(); });
  $('ask').addEventListener('click', () => {
    if (days.length >= 60) { $('say').textContent = 'That is 60 measurements. Start again to try another way.'; return; }
    const free = [...p.keys()].filter(d => !days.includes(d));
    measure(free.reduce((a, b) => p[b].sd > p[a].sd + 1e-9 ? b : a), 'The model chose the day it was least sure about.');
  });
  $('reveal').addEventListener('click', e => { shown = !shown; e.currentTarget.setAttribute('aria-pressed', shown); redraw(); });
  $('again').addEventListener('click', () => { days = [...START]; reach.value = 7; $('say').textContent = ''; redraw(); });
  reach.addEventListener('input', redraw);

  /* Demo 2: the same number of measurements, two very different tests */
  const every = [...Array(82).keys()].map(i => i * 2), first = [...Array(82).keys()];
  let split = every;
  const svg2 = $('split');
  const redraw2 = Chart.fit(svg2, w => Math.min(340, Math.max(250, w * 0.34)), (w, h) => {
    const q = predict(split, 7), { x, y } = axes(svg2, w, h, box);
    band(svg2, q, x, y);
    truthLine(svg2, x, y);
    dots(svg2, split, x, y, 3.5);
    const test = [...Array(N).keys()].filter(d => !split.includes(d)), mean = test.reduce((s, d) => s + TRUTH[d], 0) / test.length;
    const r2 = 1 - test.reduce((s, d) => s + (TRUTH[d] - q[d].mean) ** 2, 0) / test.reduce((s, d) => s + (TRUTH[d] - mean) ** 2, 0);
    $('r2').textContent = r2.toFixed(2).replace('-', '−');
  });
  for (const [id, set] of [['fill', every], ['ahead', first]]) $(id).addEventListener('click', () => {
    split = set;
    $('fill').setAttribute('aria-pressed', set === every);
    $('ahead').setAttribute('aria-pressed', set === first);
    redraw2();
  });

  /* Demo 3: output of the paper's multi-task model, precomputed */
  const OUTPUTS = [['Soluble COD', 'g/L', 12], ['Volatile acids', 'mmol/L', 36], ['Biogas', 'L/day', 4.5]];
  fetch('../data/post-mtgp.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(data => {
    let mode = 'fill', at = null, panels;
    const svg3 = $('multi');
    const redraw3 = Chart.fit(svg3, w => w < 620 ? 600 : 690, (w, h) => {
      const run = data[mode], train = new Set(run.train), ph = h / 3;
      panels = OUTPUTS.map(([name, unit, top], i) => {
        const t = i * ph + 34, b = (i + 1) * ph - 28, x = d => box.l + d / (N - 1) * (w - box.l - box.r), y = v => b - Math.max(0, Math.min(top, v)) / top * (b - t);
        Chart.el(svg3, 'text', { x: 0, y: t - 16, class: 'title' }, `${name}, ${unit}`);
        for (const v of [0, top / 3, 2 * top / 3, top]) {
          Chart.el(svg3, 'line', { x1: box.l, x2: w - box.r, y1: y(v), y2: y(v), stroke: 'var(--rule)' });
          Chart.el(svg3, 'text', { x: box.l - 8, y: y(v) + 5, 'text-anchor': 'end' }, v);
        }
        for (const d of [0, 40, 80, 120, 160]) Chart.el(svg3, 'text', { x: x(d), y: b + 19, 'text-anchor': d ? 'middle' : 'start' }, d || 'Day 0');
        band(svg3, run.mean[i].map((m, d) => ({ mean: m, low: run.lo[i][d], high: run.hi[i][d] })), x, y);
        data.y[i].forEach((v, d) => Chart.el(svg3, 'circle', train.has(d) ? { cx: x(d), cy: y(v), r: 2.8, fill: 'var(--point)' } : { cx: x(d), cy: y(v), r: 2.6, fill: 'var(--tint)', stroke: 'var(--ink)', 'stroke-width': 1.3 }));
        return { x, y, t, b, i, hover: Chart.el(svg3, 'g', { 'pointer-events': 'none' }) };
      });
      $('scores').innerHTML = OUTPUTS.map(([name], i) => `<div><strong>${run.r2[i].toFixed(2).replace('-', '−')}</strong><span>${name}</span></div>`).join('');
      hover();
    });
    function hover() {
      for (const p of panels) {
        p.hover.replaceChildren();
        if (at === null) continue;
        const run = data[mode], x = p.x(at), right = at > N / 2;
        Chart.el(p.hover, 'line', { x1: x, x2: x, y1: p.t, y2: p.b, stroke: 'var(--ink)', 'stroke-opacity': 0.5 });
        const label = Chart.el(p.hover, 'text', { x: x + (right ? -8 : 8), y: p.t + 12, 'text-anchor': right ? 'end' : 'start', class: 'title', stroke: 'var(--tint)', 'stroke-width': 5, 'paint-order': 'stroke' },
          `Day ${at}: predicted ${run.mean[p.i][at].toFixed(1)}, measured ${data.y[p.i][at].toFixed(1)}`);
        label.style.fill = 'var(--ink)';
      }
    }
    svg3.addEventListener('pointermove', e => { at = Math.max(0, Math.min(N - 1, Math.round((e.clientX - svg3.getBoundingClientRect().left - box.l) / (svg3.clientWidth - box.l - box.r) * (N - 1)))); hover(); });
    svg3.addEventListener('pointerleave', () => { at = null; hover(); });
    for (const [id, m] of [['mfill', 'fill'], ['mahead', 'ahead']]) $(id).addEventListener('click', () => {
      mode = m;
      $('mfill').setAttribute('aria-pressed', m === 'fill');
      $('mahead').setAttribute('aria-pressed', m === 'ahead');
      redraw3();
    });
  }).catch(() => { $('scores').textContent = 'The results could not be loaded. Please reload the page.'; });
}
