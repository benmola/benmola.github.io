/* AM2 and its DMDc model, with the parameters and data of the 2022 paper. */
{
  const $ = id => document.getElementById(id);
  const A = [[0.9093895, -0.4462572, -0.0175744, -1.0118529], [-0.0037735, 0.6689512, 0.0012069, 0.2356847], [-0.0654097, 0.0293369, 0.5089199, -3.8662384], [0.0008441, -0.0148073, 0.0020583, 1.0368229]], B = [6.3569646, -0.1508539, 22.8495898, -0.1508359];
  const BLIND = [[0.934703, -0.1680418, 0.110023, -0.0915428], [-0.0043742, 0.6623491, -0.0018211, 0.2138453], [0.0255776, 1.0293594, 0.9675583, -0.5582591], [0.0002435, -0.0214087, -0.0009693, 1.0149861]];
  const START = [2, 5, 1, 1], DAYS = 120;
  const PANELS = [['Soluble COD, S₁', 'g/L', 24, [0, 10, 20]], ['Acid-forming microbes, X₁', 'g/L', 1, [0, 0.5, 1]], ['Volatile acids, S₂', 'mmol/L', 30, [0, 15, 30]], ['Methane-forming microbes, X₂', 'g/L', 1.2, [0, 0.6, 1.2]]];
  const f = ([S1, X1, S2, X2], D) => { const a = 0.5 * S1 / (S1 + 7.1) * X1, b = 0.74 * S2 / (S2 * S2 / 80 + S2 + 9.28) * X2; return [D * (20 - S1) - 42.14 * a, a - D * X1, D * (150 - S2) + 116.5 * a - 268 * b, b - D * X2]; };
  const day = (x, D) => { const h = 0.02; for (let i = 0; i < 50; i++) { const at = (k, c) => x.map((v, j) => v + c * k[j]), a = f(x, D), b = f(at(a, h / 2), D), c = f(at(b, h / 2), D), d = f(at(c, h), D); x = x.map((v, j) => v + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j])); } return x; };
  let blind = false;
  const ids = ['d1', 'd2', 'd3'], feed = () => ids.map(i => +$(i).value);
  const redraw = Chart.fit($('am2'), w => w < 620 ? 1000 : 590, (w, h) => {
    const D = feed(), at = i => D[Math.min(2, Math.floor(i / 40))], t = Array.from({ length: DAYS + 1 }, (_, i) => i);
    let x = START, p = START; const T = [x], P = [p];
    for (let i = 0; i < DAYS; i++) { x = day(x, at(i)); T.push(x); p = blind ? BLIND.map(r => r.reduce((s, v, j) => s + v * p[j], 0)) : A.map((r, k) => r.reduce((s, v, j) => s + v * p[j], 0) + B[k] * at(i)); P.push(p); }
    const two = w >= 620, pw = two ? (w - 36) / 2 : w, rows = two ? 2 : 4, ph = (h - 110) / rows;
    const good = PANELS.map(([title, unit, top, yt], k) => {
      const l = two ? k % 2 * (pw + 36) : 0, y0 = Math.floor(two ? k / 2 : k) * ph;
      const q = Chart.panel($('am2'), { box: [l + 34, y0 + 30, l + pw - 6, y0 + ph - 26], x: [0, DAYS], y: [0, top], title, unit, xt: [0, 40, 80, 120], xl: 'Day', yt });
      q.line(t, T.map(v => v[k]), Chart.FULL); q.line(t, P.map(v => v[k]), Chart.MODEL);
      const m = T.reduce((s, v) => s + v[k], 0) / T.length;
      return 1 - T.reduce((s, v, i) => s + (v[k] - P[i][k]) ** 2, 0) / T.reduce((s, v) => s + (v[k] - m) ** 2, 0);
    });
    const u = Chart.panel($('am2'), { box: [34, rows * ph + 30, w - 6, h - 26], x: [0, DAYS], y: [0, 0.5], title: 'Feed rate D', unit: 'per day, shaded where the model was trained', xt: [0, 40, 80, 120], xl: 'Day', yt: [0, 0.5] });
    Chart.el($('am2'), 'rect', { x: 34, width: w - 40, y: u.y(0.4), height: u.y(0.2) - u.y(0.4), fill: 'var(--model)', 'fill-opacity': 0.16 });
    u.line([0, 40, 40, 80, 80, 120], [D[0], D[0], D[1], D[1], D[2], D[2]], { stroke: 'var(--ink)' });
    ids.forEach((i, k) => { $(i + 'v').textContent = D[k].toFixed(2); });
    $('scores').innerHTML = ['COD', 'Acid formers', 'Acids', 'Methane formers'].map((n, k) => `<div><strong>${(good[k] < -9.99 ? '< −10' : good[k].toFixed(2)).replace('-', '−')}</strong><span>R², ${n}</span></div>`).join('');
    const dead = T[DAYS][3] < 0.05, out = D.some(d => d < 0.2 || d > 0.4), same = D.join() === '0.4,0.3,0.2', say = $('say');
    say.className = 'say' + (dead || out ? ' warn' : '');
    say.textContent = dead ? 'The real microbes have washed out and the digester is dead. The linear model still predicts a working plant.'
      : blind ? 'Without the feed as an input, the model has to explain every change by itself. It gets the timing wrong.'
      : out ? 'You have left the range the model was trained on. Do not trust it here, even where it happens to look right.'
      : same ? 'The training schedule. One matrix and one vector reproduce four nonlinear equations.' : 'A schedule the model has never seen, but within its training range. It still follows, because it learned a rule and not a curve.';
  });
  const set = v => { ids.forEach((i, k) => { $(i).value = v[k]; }); redraw(); };
  ids.forEach(i => $(i).addEventListener('input', redraw));
  $('train').addEventListener('click', () => set([0.4, 0.3, 0.2]));
  $('fresh').addEventListener('click', () => set([0.2, 0.3, 0.4]));
  $('wash').addEventListener('click', () => set([0.45, 0.45, 0.45]));
  $('blind').addEventListener('click', e => { blind = !blind; e.currentTarget.setAttribute('aria-pressed', blind); redraw(); });
}
