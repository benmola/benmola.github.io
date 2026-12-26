/* Small dense linear algebra and the optimisation methods used in the figures.
   Everything runs in the page: nothing here is a recorded result. */
(function (root) {
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const add = (a, b, k = 1) => a.map((v, i) => v + k * b[i]);
  const scale = (a, k) => a.map(v => v * k);
  const norm = a => Math.sqrt(dot(a, a));
  const mul = (A, x) => A.map(r => dot(r, x));

  /* Solve A x = b by Gaussian elimination with partial pivoting. */
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-14) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / r[i]);   // the matrix is diagonal by now
  }
  /* Make a symmetric matrix positive definite by shifting the diagonal. */
  function shift(H) {
    const n = H.length;
    for (let t = 0; t < 40; t++) {
      const L = H.map(() => new Float64Array(n));
      let ok = true;
      for (let i = 0; i < n && ok; i++) for (let j = 0; j <= i; j++) {
        let s = H[i][j];
        for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
        if (i === j) { if (s <= 1e-12) { ok = false; break; } L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j];
      }
      if (ok) return H;
      const d = Math.pow(10, -6 + t);
      H = H.map((r, i) => r.map((v, j) => i === j ? v + d : v));
    }
    return H;
  }
  /* Backtracking line search on f along direction p. */
  function step(f, x, p, g) {
    const f0 = f(x), slope = dot(g, p);
    let a = 1;
    for (let i = 0; i < 40; i++) { if (f(add(x, p, a)) <= f0 + 1e-4 * a * slope) break; a /= 2; }
    return a;
  }
  /* Gradient descent, Newton and BFGS, all with the same line search and tolerance. */
  function descend(method, f, grad, hess, x0, tol = 1e-6, cap = 4000) {
    let x = x0.slice(), B = null;
    const n = x.length, path = [x.slice()];
    for (let k = 0; k < cap; k++) {
      const g = grad(x);
      if (norm(g) < tol) return { path, done: true, n: k };
      let p;
      if (method === 'grad') p = scale(g, -1);
      else if (method === 'newton') { const d = solve(shift(hess(x)), scale(g, -1)); p = d && dot(d, g) < 0 ? d : scale(g, -1); }
      else {
        if (!B) B = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : 0));
        p = mul(B, scale(g, -1));
        if (dot(p, g) >= 0) { B = null; p = scale(g, -1); }
      }
      const a = step(f, x, p, g), s = scale(p, a), xn = add(x, s);
      if (method === 'bfgs') {
        const y = add(grad(xn), g, -1), sy = dot(s, y);
        if (sy > 1e-12) {
          const By = mul(B, y), yBy = dot(y, By);
          B = B.map((r, i) => r.map((v, j) => v + (sy + yBy) * s[i] * s[j] / (sy * sy) - (By[i] * s[j] + s[i] * By[j]) / sy));
        }
      }
      if (norm(s) < 1e-14) return { path, done: false, n: k + 1 };
      x = xn; if (path.length < 4000) path.push(x.slice());
    }
    return { path, done: false, n: cap };
  }
  const api = { dot, add, scale, norm, mul, solve, descend };
  if (typeof module !== 'undefined') module.exports = api; else root.Numeric = api;
})(this);
