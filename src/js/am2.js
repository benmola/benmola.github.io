/* AM2: the two-step anaerobic digestion model of Bernard et al. (2001),
   doi.org/10.1002/bit.10036, with that paper's nominal parameters.

   X1, X2  acid-forming and methane-forming microbes (g/L)
   S1      organic substrate (g COD/L)
   S2      volatile fatty acids (mmol/L)
   D       dilution rate, i.e. how fast the digester is fed (1/day) */
(function (root) {
  const P = {
    k1: 42.14, k2: 116.5, k3: 268, k6: 453,
    mu1: 1.2, Ks1: 7.1, mu2: 0.74, Ks2: 9.28, Ki2: 256,
    alpha: 0.5, S1in: 10, S2in: 80
  };
  const LITRES_PER_MMOL = 0.0224;

  const growth1 = s => P.mu1 * s / (s + P.Ks1);
  const growth2 = s => P.mu2 * s / (s + P.Ks2 + s * s / P.Ki2);

  function derivative([X1, X2, S1, S2], D) {
    const r1 = growth1(S1) * X1, r2 = growth2(S2) * X2;
    return [
      r1 - P.alpha * D * X1,
      r2 - P.alpha * D * X2,
      D * (P.S1in - S1) - P.k1 * r1,
      D * (P.S2in - S2) + P.k2 * r1 - P.k3 * r2
    ];
  }

  // One Runge-Kutta 4 step. The small floor on biomass stands in for the
  // microbes that arrive with fresh feed, so a crashed digester can recover.
  function step(x, D, dt) {
    const at = (k, h) => x.map((v, i) => v + h * k[i]);
    const a = derivative(x, D), b = derivative(at(a, dt / 2), D),
          c = derivative(at(b, dt / 2), D), d = derivative(at(c, dt), D);
    return x.map((v, i) =>
      Math.max(i < 2 ? 0.01 : 0, v + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i])));
  }

  // Methane, litres per litre of digester per day
  const gas = x => P.k6 * growth2(x[3]) * x[1] * LITRES_PER_MMOL;

  // PI controller: adjusts feeding to hold the acids at a safe set point.
  function controller() {
    const target = 15, lo = 0.05, hi = 1.2;
    let sum = 0.6;
    return {
      reset(D) { sum = D; },
      next(S2, dt) {
        const e = target - S2, raw = sum + 0.02 * e;
        if ((raw < hi || e < 0) && (raw > lo || e > 0)) sum += 0.004 * e * dt;
        sum = Math.min(hi, Math.max(lo, sum));
        return Math.min(hi, Math.max(lo, sum + 0.02 * e));
      }
    };
  }

  function settle(D, days = 200) {
    let x = [0.4, 0.7, 1.5, 4];
    for (let t = 0; t < days; t += 0.02) x = step(x, D, 0.02);
    return x;
  }

  const api = { P, step, gas, controller, settle };
  if (typeof module !== 'undefined') module.exports = api; else root.AM2 = api;
})(this);
