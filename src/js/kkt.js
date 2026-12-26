/* The constrained problem used in the optimisation figures:
     minimise (x−a)² + (y−b)²   subject to   x + y ≤ 1,  −x ≤ 0,  −y ≤ 0
   Solved exactly by trying every active set, which is what an active-set
   method does, only more cleverly. */
(function (root) {
  const A = [[1, 1], [-1, 0], [0, -1]], B = [1, 0, 0];
  const names = ['x + y ≤ 1', 'x ≥ 0', 'y ≥ 0'];
  const feasible = p => A.every((r, i) => r[0] * p[0] + r[1] * p[1] <= B[i] + 1e-9);
  /* On a given active set the optimum solves a small linear system. */
  function tryActive(set, t) {
    if (!set.length) return { p: t.slice(), mu: [0, 0, 0] };
    const M = [[2, 0, ...set.map(i => A[i][0])], [0, 2, ...set.map(i => A[i][1])],
      ...set.map(i => [A[i][0], A[i][1], ...set.map(() => 0)])];
    const r = [2 * t[0], 2 * t[1], ...set.map(i => B[i])];
    const s = Numeric.solve(M, r);
    if (!s) return null;
    const mu = [0, 0, 0];
    set.forEach((i, k) => { mu[i] = s[2 + k]; });
    return { p: [s[0], s[1]], mu };
  }
  function solveAt(t) {
    let best = null;
    for (let m = 0; m < 8; m++) {
      const set = [0, 1, 2].filter(i => m >> i & 1), s = tryActive(set, t);
      if (!s || !feasible(s.p)) continue;
      if (set.some(i => s.mu[i] < -1e-9)) continue;          // multipliers must be ≥ 0
      const v = (s.p[0] - t[0]) ** 2 + (s.p[1] - t[1]) ** 2;
      if (!best || v < best.v - 1e-12) best = { ...s, v, set };
    }
    return best;
  }
  /* Interior point: minimise f − μ Σ log(bᵢ − aᵢᵀx), by Newton, for one μ. */
  function barrier(t, mu, start) {
    let p = start.slice();
    for (let k = 0; k < 60; k++) {
      const g = [2 * (p[0] - t[0]), 2 * (p[1] - t[1])], H = [[2, 0], [0, 2]];
      for (let i = 0; i < 3; i++) {
        const s = B[i] - (A[i][0] * p[0] + A[i][1] * p[1]);
        if (s <= 1e-12) return p;
        for (let a = 0; a < 2; a++) {
          g[a] += mu * A[i][a] / s;
          for (let b = 0; b < 2; b++) H[a][b] += mu * A[i][a] * A[i][b] / (s * s);
        }
      }
      const d = Numeric.solve(H, g.map(v => -v));
      if (!d) return p;
      let a = 1;
      while (a > 1e-12 && !feasible([p[0] + a * d[0], p[1] + a * d[1]])) a /= 2;
      p = [p[0] + a * d[0], p[1] + a * d[1]];
      if (Math.hypot(a * d[0], a * d[1]) < 1e-12) break;
    }
    return p;
  }
  const path = t => { const out = []; let p = [0.3, 0.3]; for (let k = 0; k <= 18; k++) { const mu = Math.pow(10, 0.5 - k * 0.35); p = barrier(t, mu, p); out.push({ mu, p: p.slice() }); } return out; };
  const api = { A, B, names, feasible, solveAt, path };
  if (typeof module !== 'undefined') module.exports = api; else root.KKT = api;
})(this);
