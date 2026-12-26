/* Chemostat with Monod growth, the parameters of the 2023 paper, and Koopman
   (EDMD) models trained on it. data/post-koopman.json holds the matrices. */
{
  const $ = id => document.getElementById(id), css = n => getComputedStyle(document.documentElement).getPropertyValue(n);
  const SIN = 20, M = 0.6, K = 3, DT = 0.1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mu = s => M * s / (s + K);
  const rk4 = (f, x, h) => {
    const at = (k, a) => x.map((v, i) => v + a * k[i]), a = f(x), b = f(at(a, h / 2)), c = f(at(b, h / 2)), d = f(at(c, h));
    return x.map((v, i) => v + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
  };
  const step = (x, D, h = DT) => rk4(([S, X]) => [D * (SIN - S) - mu(S) * X, (mu(S) - D) * X], x, h);
  const times = (n, h) => Array.from({ length: n }, (_, i) => i * h);
  const mul = (A, z) => A.map(r => { let s = 0; for (let i = 0; i < r.length; i++) s += r[i] * z[i]; return s; });
  const colour = v => { const p = document.createElement('span'); p.style.color = v; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; };

  /* ---------- 1. The manifold ---------- */
  {
    const canvas = $('phase'), slider = $('mD');
    let D = +slider.value, start = [17, 19], cloud = [], age = 0, seen = true, C;
    const eq = () => { const s = K * D / (M - D); return [s, SIN - s]; };
    const rates = () => { const [s, x] = eq(); return [-D, -M * K / (K + s) ** 2 * x]; };
    const seed = () => { cloud = Array.from({ length: 320 }, () => [0.3 + Math.random() * 19.7, 0.3 + Math.random() * 23.7]); age = 0; };
    const paint = () => { C = { ink: colour('var(--ink)'), soft: colour('var(--soft)'), rule: colour('var(--rule)'), model: colour('var(--model)'), point: colour('var(--point)') }; };
    const path = (x, n, h) => { const out = [x]; for (let i = 0; i < n; i++) out.push(x = step(x, D, h)); return out; };
    function draw() {
      const w = canvas.clientWidth, h = Math.min(440, w * 0.92), r = Math.min(devicePixelRatio || 1, 2);
      if (!w) return;
      canvas.style.height = h + 'px';
      if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
      const c = canvas.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
      const px = s => 34 + s / 21 * (w - 44), py = x => h - 34 - x / 25 * (h - 64), go = pts => { c.beginPath(); pts.forEach(([s, x], i) => i ? c.lineTo(px(s), py(x)) : c.moveTo(px(s), py(x))); c.stroke(); };
      c.font = '14px "Hanken Grotesk", sans-serif'; c.fillStyle = C.soft; c.strokeStyle = C.rule; c.lineWidth = 1;
      for (const v of [0, 5, 10, 15, 20]) { c.textAlign = 'right'; c.fillText(v, 27, py(v) + 5); c.textAlign = 'center'; c.fillText(v, px(v), h - 14); c.beginPath(); c.moveTo(34, py(v)); c.lineTo(w - 10, py(v)); c.stroke(); }
      c.textAlign = 'left'; c.fillStyle = C.ink; c.font = '600 14px "Hanken Grotesk", sans-serif'; c.fillText('Biomass X against substrate S, mg/L', 4, 16);
      const [l1, l2] = rates(), [s, x] = eq(), along = Math.abs(l2) < Math.abs(l1);
      c.strokeStyle = C.point; c.lineWidth = along ? 4 : 2; c.setLineDash(along ? [] : [6, 5]); go([[0, 20], [20, 0]]); c.setLineDash([]);
      if (!along) { const k = D / -l2; c.strokeStyle = C.model; c.lineWidth = 4; go([[s + 6 * k, x - 6], [s - 5 * k, x + 5]]); }
      c.fillStyle = C.ink; c.globalAlpha = 0.65; for (const q of cloud) { c.beginPath(); c.arc(px(q[0]), py(q[1]), 1.9, 0, 7); c.fill(); } c.globalAlpha = 1;
      c.strokeStyle = C.ink; c.lineWidth = 2.5; go(path(start, 400, 0.1)); c.fillStyle = C.ink; c.beginPath(); c.arc(px(start[0]), py(start[1]), 6, 0, 7); c.fill();
      c.beginPath(); c.arc(px(s), py(x), 7, 0, 7); c.stroke();
      canvas.at = e => { const b = canvas.getBoundingClientRect(); return [Math.max(0.2, Math.min(20, (e.clientX - b.left - 34) / (w - 44) * 21)), Math.max(0.2, Math.min(24.5, (h - 34 - (e.clientY - b.top)) / (h - 64) * 25))]; };
    }
    const chart = Chart.fit($('straight'), w => Math.min(440, Math.max(400, w * 0.92)), (w, h) => {
      const t = times(151, 0.1), p = path(start, 150, 0.1), mid = h / 2;
      const a = Chart.panel($('straight'), { box: [34, 30, w - 6, mid - 26], x: [0, 15], y: [0, 25], title: 'S and X against time', xt: [0, 5, 10, 15], xl: 'Day', yt: [0, 10, 20] });
      a.line(t, p.map(q => q[0]), Chart.MODEL); a.line(t, p.map(q => q[1]), { stroke: 'var(--ink)' });
      const z = p.map(q => Math.log10(Math.abs(q[0] + q[1] - SIN) + 1e-12));
      const b = Chart.panel($('straight'), { box: [34, mid + 34, w - 6, h - 26], x: [0, 15], y: [-3, 2], title: '|S + X − Sᵢₙ|', unit: 'log scale', xt: [0, 5, 10, 15], xl: 'Day', yt: [-3, -2, -1, 0, 1], fmt: v => v === -3 ? '.001' : v === -2 ? '.01' : v === -1 ? '.1' : 10 ** v });
      b.line(t, z.map(v => v < -3 ? null : v), { stroke: 'var(--point)', 'stroke-width': 3.5 });
    });
    const say = () => {
      const [l1, l2] = rates(), f = v => v.toFixed(2).replace('-', '−');
      $('mDv').textContent = D.toFixed(2) + ' per day';
      $('rates').innerHTML = `λ₁ = −D = ${f(l1)}, λ₂ = ${f(l2)} per day. ` + (Math.abs(l1 - l2) < 0.05 ? 'The two rates are almost equal, so there is no clear slow direction.' : Math.abs(l2) < Math.abs(l1) ? 'The slow direction lies along S + X = Sᵢₙ: points drop onto the line, then creep along it.' : 'Now the line is not the slow direction. Points rush across to a steep curve, then climb it slowly.');
    };
    slider.addEventListener('input', () => { D = +slider.value; seed(); say(); draw(); chart(); });
    canvas.addEventListener('click', e => { start = canvas.at(e); draw(); chart(); });
    $('again').addEventListener('click', () => { seed(); draw(); });
    let last = 0;
    const loop = now => { if (seen && !document.hidden && canvas.clientWidth && now - last > 32) { last = now; if (age < 40) { cloud = cloud.map(q => step(q, D, 0.06)); age += 0.06; } else if (age < 43) age += 0.06; else seed(); draw(); } requestAnimationFrame(loop); };
    paint(); seed(); say(); draw();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { paint(); draw(); });
    new ResizeObserver(draw).observe(canvas.parentElement);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
    if (!calm) requestAnimationFrame(loop);
  }

  /* ---------- 4. The same structure in a digester (AM2) ---------- */
  {
    const P = { m1: 0.5, K1: 7.1, m2: 0.74, Ki: 80, K2: 9.28, S1: 20, S2: 150, k1: 42.14, k2: 116.5, k3: 268 };
    const feed = t => t < 8 ? 0.4 : t < 16 ? 0.3 : 0.2, slider = $('alpha');
    const redraw = Chart.fit($('am2'), w => w < 620 ? 620 : 380, (w, h) => {
      const al = +slider.value; let x = [2, 5, 1, 1]; const t = [], z1 = [], z2 = [], s1 = [], s2 = [];
      for (let i = 0; i <= 480; i++) {
        t.push(i * 0.05); s1.push(x[0]); s2.push(x[2]);
        z1.push(Math.log10(Math.abs(x[0] + P.k1 * x[1] - P.S1) + 1e-9)); z2.push(Math.log10(Math.abs(x[2] + P.k3 * x[3] - P.k2 * x[1] - P.S2) + 1e-9));
        const D = feed(t[i] + 0.025);
        x = rk4(([S1, X1, S2, X2]) => { const a = P.m1 * S1 / (S1 + P.K1) * X1, b = P.m2 * S2 / (S2 * S2 / P.Ki + S2 + P.K2) * X2; return [D * (P.S1 - S1) - P.k1 * a, a - al * D * X1, D * (P.S2 - S2) + P.k2 * a - P.k3 * b, b - al * D * X2]; }, x, 0.05);
      }
      const two = w >= 620, pw = two ? (w - 40) / 2 : w, ph = two ? h : h / 2, axis = { x: [0, 24], xt: [0, 8, 16, 24], xl: 'Day' };
      const a = Chart.panel($('am2'), { ...axis, box: [34, 30, pw - 6, ph - 28], y: [0, 20], title: 'Measured: COD and acids', yt: [0, 10, 20] });
      a.line(t, s1, { stroke: 'var(--ink)' }); a.line(t, s2, Chart.MODEL);
      const ox = two ? pw + 40 : 0, oy = two ? 0 : ph;
      const b = Chart.panel($('am2'), { ...axis, box: [ox + 34, oy + 30, ox + pw - 6, oy + ph - 28], y: [-1, 3], title: 'Hidden: |Z₁| and |Z₂|', unit: 'log scale', yt: [-1, 0, 1, 2, 3], fmt: v => v === -1 ? '.1' : 10 ** v });
      for (const d of [8, 16]) Chart.el($('am2'), 'line', { x1: b.x(d), x2: b.x(d), y1: b.y(3), y2: b.y(-1), stroke: 'var(--soft)', 'stroke-dasharray': '2 4' });
      b.line(t, z1, { stroke: 'var(--ink)' }); b.line(t, z2, { stroke: 'var(--point)' });
      $('alphaV').textContent = al.toFixed(2);
      $('alphaSay').textContent = al === 1 ? 'Exact. Both lines are straight, and their slope changes only when the feed does.' : 'No longer exact. Microbes held back in the reactor leave more slowly than the liquid, so the lines bend.';
    });
    slider.addEventListener('input', redraw);
  }

  fetch('../data/post-koopman.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(({ full, io }) => {
    const plate = (x, c) => { const out = [...x]; for (let j = 0; j < c[0].length; j++) { let r2 = 1e-12; for (let i = 0; i < x.length; i++) r2 += (x[i] - c[i][j]) ** 2; const r = Math.sqrt(r2); out.push(r2 * Math.log(r) + 0.5 * r); } return out; };
    const quad = (x, c) => { const out = [...x]; for (let j = 0; j < c[0].length; j++) { let r2 = 0; for (let i = 0; i < x.length; i++) r2 += (x[i] - c[i][j]) ** 2; out.push(1 / Math.sqrt(1 + r2)); } return out; };
    /* Linearise at x0 with D = 0, as in the original code. */
    const linear = ([S0, X0]) => {
      const m = mu(S0), dm = M * K / (S0 + K) ** 2;
      return ([S, X], D, h = DT) => rk4(([s, x]) => [-m * X0 - dm * X0 * (s - S0) - m * (x - X0) + D * (SIN - S0), m * X0 + dm * X0 * (s - S0) + m * (x - X0) - D * X0], [S, X], h);
    };

    /* ---------- 2. Forecast ---------- */
    {
      let signal;
      const fresh = () => { signal = Array.from({ length: 15 }, () => Math.random() < 0.5 ? 0.1 : 0.35); };
      const redraw = Chart.fit($('forecast'), w => w < 620 ? 760 : 560, (w, h) => {
        const x0 = [+$('S0').value, +$('X0').value], lin = linear(x0), t = times(301, DT);
        let x = x0, l = x0, z = plate(x0, full.c); const T = [x], L = [l], Z = [z.slice(0, 2)];
        for (let i = 0; i < 300; i++) { const D = signal[Math.floor(i / 20)]; x = step(x, D); T.push(x); z = mul(full.A, z).map((v, j) => v + full.B[j] * D); Z.push(z.slice(0, 2)); l = lin(l, D); L.push(l.map(v => Math.max(-1e9, Math.min(1e9, v)))); }
        const err = P => { let a = 0, b = 0; T.forEach((q, i) => { a += (q[0] - P[i][0]) ** 2 + (q[1] - P[i][1]) ** 2; b += q[0] ** 2 + q[1] ** 2; }); return 100 * Math.sqrt(a / b); };
        const ph = (h - 110) / 2;
        ['Substrate S', 'Biomass X'].forEach((title, k) => {
          const p = Chart.panel($('forecast'), { box: [34, k * ph + 30, w - 6, (k + 1) * ph - 26], x: [0, 30], y: [0, 25], title, unit: 'mg/L', xt: [0, 10, 20, 30], xl: 'Day', yt: [0, 10, 20] });
          p.line(t, T.map(q => q[k]), Chart.FULL);
          const out = L.findIndex(q => q[k] < 0 || q[k] > 25);
          p.line(t, L.map((q, i) => out >= 0 && i > out ? null : q[k]), Chart.OTHER); p.line(t, Z.map(q => q[k]), Chart.MODEL);
        });
        const f = Chart.panel($('forecast'), { box: [34, 2 * ph + 30, w - 6, h - 26], x: [0, 30], y: [0, 0.4], title: 'Feed rate D', unit: 'per day', xt: [0, 10, 20, 30], xl: 'Day', yt: [0, 0.4] });
        f.line(signal.flatMap((_, i) => [i * 2, i * 2 + 2]), signal.flatMap(v => [v, v]), { stroke: 'var(--ink)', 'stroke-width': 2 });
        const e = err(L); $('ek').textContent = err(Z).toFixed(1) + '%'; $('el').textContent = e > 999 ? 'over 1,000%' : e.toFixed(0) + '%';
        $('S0v').textContent = x0[0]; $('X0v').textContent = x0[1];
        $('range').textContent = x0[0] < 10 || x0[1] > 10 ? 'This start is outside the training data, which began with S from 10 to 20 and X from 2 to 10.' : '';
      });
      const go = () => redraw();
      fresh(); go(); $('S0').addEventListener('input', go); $('X0').addEventListener('input', go); $('newfeed').addEventListener('click', () => { fresh(); go(); });
    }

    /* ---------- 3. Control ---------- */
    {
      const N = 10, Q = 10, R = 0.01, lo = 0.01, hi = 0.5, KEEP = 300;
      const quadratic = (free, imp, ref) => {   // projected gradient on the condensed problem
        const H = [], g = []; let top = 0;
        for (let a = 0; a < N; a++) { H.push([]); let s = 0; for (let i = a; i < N; i++) s += imp[i - a] * (free[i] - ref); g.push(Q * s); for (let b = 0; b < N; b++) { let v = a === b ? R : 0; for (let i = Math.max(a, b); i < N; i++) v += Q * imp[i - a] * imp[i - b]; H[a].push(v); } }
        for (const r of H) top = Math.max(top, r.reduce((s, v) => s + Math.abs(v), 0));
        let u = Array(N).fill(0.25);
        for (let k = 0; k < 800; k++) u = u.map((v, i) => { let s = g[i]; for (let j = 0; j < N; j++) s += H[i][j] * u[j]; return Math.max(lo, Math.min(hi, v - s / top)); });
        return { u: u[0], path: free.map((v, i) => { let s = v; for (let j = 0; j <= i; j++) s += imp[i - j] * u[j]; return s; }) };
      };
      const kImp = []; { let w = io.B; for (let i = 0; i < N; i++) { kImp.push(w[0]); w = mul(io.A, w); } }
      const koopman = s => { let z = quad([s.x[0], s.u, s.before], io.c); const free = []; for (let i = 0; i < N; i++) { z = mul(io.A, z); free.push(z[0]); } return quadratic(free, kImp, s.ref); };
      const X0 = [14, 5], lin = linear(X0);
      const fixed = s => { const run = f => { let x = s.x; const o = []; for (let i = 0; i < N; i++) { x = lin(x, f(i)); o.push(x[0]); } return o; }, free = run(() => 0), one = run(i => i ? 0 : 1); return quadratic(free, one.map((v, i) => v - free[i]), s.ref); };
      let mode = koopman, playing = !calm, seen = false, s;
      const reset = () => { s = { x: X0, before: X0[0], u: 0.2, ref: +$('ref').value, log: [], plan: null }; };
      const tick = () => { s.ref = +$('ref').value; const p = mode(s); s.log.push([s.x[0], p.u, s.ref]); if (s.log.length > KEEP) s.log.shift(); s.plan = p.path; s.before = s.x[0]; s.u = p.u; s.x = step(s.x, p.u); s.t = (s.t || 0) + 1; };
      reset(); for (let i = 0; i < 60; i++) tick();
      const redraw = Chart.fit($('control'), 460, (w, h) => {
        const n = s.log.length, t = times(n, DT), span = [0, (KEEP + N) * DT], ticks = [0, 10, 20, 30], svg = $('control');
        const a = Chart.panel(svg, { box: [34, 30, w - 6, 292], x: span, y: [0, 16], title: 'Substrate S', unit: 'mg/L', xt: ticks, yt: [0, 5, 10, 15] });
        a.line(t, s.log.map(q => q[2]), Chart.OTHER); a.line(t, s.log.map(q => q[0]), { stroke: 'var(--ink)' });
        a.line(times(N + 1, DT).map(v => v + (n - 1) * DT), [s.log[n - 1][0], ...s.plan], { stroke: 'var(--model)', 'stroke-width': 5 });
        const b = Chart.panel(svg, { box: [34, 350, w - 6, h - 26], x: span, y: [0, 0.5], title: 'Feed rate D, the controller’s choice', unit: 'per day', xt: ticks, xl: 'Day', yt: [0, 0.25, 0.5] });
        b.line(t, s.log.map(q => q[1]), { stroke: 'var(--ink)', 'stroke-width': 2 });
        $('now').textContent = s.x[0].toFixed(2); $('miss').textContent = Math.abs(s.x[0] - s.ref).toFixed(2); $('refv').textContent = s.ref + ' mg/L';
      });
      $('ref').addEventListener('input', () => { $('refv').textContent = $('ref').value + ' mg/L'; if (!playing) { for (let i = 0; i < 100; i++) tick(); redraw(); } });
      for (const [id, m] of [['useK', koopman], ['useL', fixed]]) $(id).addEventListener('click', () => { mode = m; $('useK').setAttribute('aria-pressed', m === koopman); $('useL').setAttribute('aria-pressed', m === fixed); reset(); for (let i = 0; i < 10; i++) tick(); if (!playing) for (let i = 0; i < 150; i++) tick(); redraw(); });
      const pause = $('stop'); pause.setAttribute('aria-pressed', !playing);
      pause.addEventListener('click', () => { playing = !playing; pause.setAttribute('aria-pressed', !playing); });
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe($('control'));
      setInterval(() => { if (playing && seen && !document.hidden) { tick(); tick(); redraw(); } }, 90);
    }
  }).catch(() => { $('range').textContent = 'The Koopman models could not be loaded. Please reload the page.'; });
}
