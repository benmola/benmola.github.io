/* The Van der Pol oscillator, the usual test problem for nonlinear predictive
   control, and the three ways of turning its optimal control problem into a
   finite one. All of it runs here.
     ẋ₁ = x₂ ,  ẋ₂ = μ(1 − x₁²)x₂ − x₁ + u                                   */
(function (root) {
  const MU = 1, DT = 0.2, UMAX = 1, Q = [1, 1], R = 0.05;
  const f = ([a, b], u) => [b, MU * (1 - a * a) * b - a + u];
  const step = (x, u, h = DT) => {
    const at = (k, c) => x.map((v, i) => v + c * k[i]);
    const a = f(x, u), b = f(at(a, h / 2), u), c = f(at(b, h / 2), u), d = f(at(c, h), u);
    return x.map((v, i) => v + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
  };
  const stage = (x, u) => Q[0] * x[0] * x[0] + Q[1] * x[1] * x[1] + R * u * u;
  const clamp = u => Math.max(-UMAX, Math.min(UMAX, u));

  /* Roll the plan forward and total the cost: this is single shooting. */
  function shoot(x0, u, terminal = 10) {
    let x = x0.slice(), J = 0;
    const path = [x.slice()];
    for (const v of u) { J += stage(x, v); x = step(x, clamp(v)); path.push(x.slice()); }
    return { J: J + terminal * (x[0] * x[0] + x[1] * x[1]), path };
  }
  /* Projected gradient on the controls, with the gradient by finite differences. */
  function plan(x0, N, warm, terminal = 10, rounds = 30) {
    let u = (warm || []).slice(0, N);
    while (u.length < N) u.push(0);
    let J = shoot(x0, u, terminal).J;
    for (let it = 0; it < rounds; it++) {
      const g = u.map((v, i) => { const p = u.slice(); p[i] = v + 1e-5; return (shoot(x0, p, terminal).J - J) / 1e-5; });
      let a = 0.5, moved = false;
      for (let t = 0; t < 14; t++) {
        const p = u.map((v, i) => clamp(v - a * g[i])), Jp = shoot(x0, p, terminal).J;
        if (Jp < J - 1e-12) { u = p; J = Jp; moved = true; break; }
        a /= 2;
      }
      if (!moved) break;
    }
    return { u, J, path: shoot(x0, u, terminal).path };
  }
  /* How strongly the last state depends on the first control: the number that
     makes single shooting fragile on unstable systems. */
  function sensitivity(x0, N) {
    const u = Array(N).fill(0), a = shoot(x0, u).path[N];
    const p = u.slice(); p[0] = 1e-6;
    const b = shoot(x0, p).path[N];
    return Math.hypot(b[0] - a[0], b[1] - a[1]) / 1e-6;
  }
  /* Which variables each constraint touches, for the sparsity pictures. */
  function structure(kind, N, nx = 2, nu = 1, d = 3) {
    const rows = [], block = [];
    let n = 0;
    const take = (k, label) => { const i = n; n += k; block.push({ from: i, k, label }); return i; };
    if (kind === 'single') {
      const u0 = take(N * nu, 'controls');
      for (let k = 0; k < N; k++) rows.push({ cols: Array.from({ length: (k + 1) * nu }, (_, i) => u0 + i), label: 'path constraint' });
      return { n, rows, block, note: 'A constraint on a late state depends on every control before it.' };
    }
    const xs = [], us = [];
    for (let k = 0; k <= N; k++) { xs.push(take(nx, 'states')); if (k < N) us.push(take(nu, 'controls')); }
    const cs = kind === 'collocation' ? Array.from({ length: N }, () => take(d * nx, 'collocation')) : null;
    rows.push({ cols: Array.from({ length: nx }, (_, i) => xs[0] + i), label: 'start' });
    for (let k = 0; k < N; k++) {
      const here = [...Array.from({ length: nx }, (_, i) => xs[k] + i), us[k]];
      if (kind === 'collocation') {
        const c = Array.from({ length: d * nx }, (_, i) => cs[k] + i);
        for (let j = 0; j < d * nx; j++) rows.push({ cols: [...here, ...c], label: 'collocation' });
        rows.push({ cols: [...c, ...Array.from({ length: nx }, (_, i) => xs[k + 1] + i)], label: 'continuity' });
      } else for (let j = 0; j < nx; j++) rows.push({ cols: [...here, ...Array.from({ length: nx }, (_, i) => xs[k + 1] + i)], label: 'continuity' });
    }
    return { n, rows, block, note: kind === 'collocation' ? 'The integrator is part of the problem, and every constraint is local.' : 'Each constraint touches one interval only.' };
  }
  const api = { f, step, plan, shoot, stage, sensitivity, structure, DT, UMAX, MU };
  if (typeof module !== 'undefined') module.exports = api; else root.OCP = api;
})(this);
