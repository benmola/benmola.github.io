/* Made-up smooth landscapes on a 21 by 21 grid, and a Gaussian process that searches them. */
const Landscape = (() => {
  const N = 21, REACH = 0.18, at = i => [i % N / (N - 1), Math.floor(i / N) / (N - 1)];
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const make = () => {
    const waves = Array.from({ length: 220 }, () => [gauss() / REACH, gauss() / REACH, Math.random() * 6.2832]);
    const v = Array.from({ length: N * N }, (_, i) => { const [a, b] = at(i); return waves.reduce((s, [p, q, r]) => s + Math.cos(p * a + q * b + r), 0); });
    const lo = Math.min(...v), hi = Math.max(...v);
    return v.map(z => (z - lo) / (hi - lo));
  };
  const kern = (i, j) => { const a = at(i), b = at(j); return Math.exp(-((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (2 * REACH * REACH)); };
  const pdf = z => Math.exp(-z * z / 2) / 2.5066;
  const cdf = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = pdf(z) * t * (0.31938 + t * (-0.356564 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  /* Mean and standard deviation everywhere, given the tested cells. */
  function learn(tested, f) {
    const y = tested.map(i => (f[i] - 0.5) * 4), m = y.reduce((s, v) => s + v, 0) / y.length, n = tested.length, L = tested.map(() => []);
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = kern(tested[i], tested[j]) + (i === j ? 1e-4 : 0); for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; }
    const solve = b => { const z = []; for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * z[k]; z.push(s / L[i][i]); } return z; };
    const w = solve(y.map(v => v - m)), mean = [], sd = [];
    for (let i = 0; i < N * N; i++) { const v = solve(tested.map(t => kern(t, i))); mean.push(m + v.reduce((s, a, k) => s + a * w[k], 0)); sd.push(Math.sqrt(Math.max(1e-9, 1 - v.reduce((s, a) => s + a * a, 0)))); }
    return { mean, sd };
  }
  const RULES = {
    EI: (m, s, b) => (m - b) * cdf((m - b) / s) + s * pdf((m - b) / s),
    PI: (m, s, b) => cdf((m - b - 0.01) / s),
    UCB: (m, s) => m + 2 * s
  };
  function next(tested, f, rule) {
    const { mean, sd } = learn(tested, f), best = Math.max(...tested.map(i => (f[i] - 0.5) * 4)), score = mean.map((m, i) => RULES[rule](m, sd[i], best));
    let pick = -1;
    score.forEach((v, i) => { if (!tested.includes(i) && (pick < 0 || v > score[pick])) pick = i; });
    return { mean, sd, score, pick };
  }
  const starts = () => { const s = new Set(); while (s.size < 3) s.add(Math.floor(Math.random() * N * N)); return [...s]; };
  /* Dark green to maize, readable in both themes. */
  const shade = v => { const C = [[15, 47, 42], [47, 106, 94], [122, 160, 110], [240, 185, 58]], t = Math.max(0, Math.min(0.9999, v)) * 3, i = Math.floor(t), f = t - i; return 'rgb(' + C[i].map((c, k) => Math.round(c + (C[i + 1][k] - c) * f)) + ')'; };
  function draw(canvas, value, marks = [], known = () => true) {
    const w = canvas.clientWidth; if (!w) return;
    const r = Math.min(devicePixelRatio || 1, 2); canvas.style.height = w + 'px'; canvas.width = canvas.height = Math.round(w * r);
    const c = canvas.getContext('2d'), s = w * r / N; let lo = Infinity, hi = -Infinity;
    if (value) for (const v of value) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < N * N; i++) { const x = i % N, y = N - 1 - Math.floor(i / N); c.fillStyle = value && known(i) ? shade((value[i] - lo) / (hi - lo || 1)) : (x + y) % 2 ? '#24443d' : '#1f3d37'; c.fillRect(Math.floor(x * s), Math.floor(y * s), Math.ceil(s), Math.ceil(s)); }
    for (const [i, colour, label] of marks) {
      const x = (i % N + 0.5) * s, y = (N - 0.5 - Math.floor(i / N)) * s, R = Math.max(6 * r, s * 0.42);
      c.beginPath(); c.arc(x, y, R, 0, 7); c.fillStyle = colour; c.fill(); c.lineWidth = 2 * r; c.strokeStyle = '#0f2f2a'; c.stroke();
      if (label !== undefined) { c.fillStyle = '#0f2f2a'; c.font = `600 ${11 * r}px "Hanken Grotesk", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y + r); }
    }
  }
  const cell = (canvas, e) => { const b = canvas.getBoundingClientRect(), k = v => Math.max(0, Math.min(N - 1, Math.floor(v / b.width * N))); return (N - 1 - k(e.clientY - b.top)) * N + k(e.clientX - b.left); };
  return { N, make, learn, next, starts, draw, cell };
})();
