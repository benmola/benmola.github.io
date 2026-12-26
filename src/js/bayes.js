{
  const $ = id => document.getElementById(id), L = Landscape, TRIES = 12, YOU = '#ffffff', IT = '#8cc8ff', pct = v => Math.round(v * 100) + '%';
  const best = (f, t) => Math.max(...t.map(i => f[i])), peak = f => f.indexOf(Math.max(...f));
  /* ---- the game ---- */
  let f, first, mine, its, over, cursor = null;
  const paint = () => {
    const marks = mine.map((i, k) => [i, YOU, k < 3 ? '' : k - 2]);
    if (over) { marks.push(...its.slice(3).map((i, k) => [i, IT, k + 1])); marks.push([peak(f), '#ff9d82', '★']); }
    else if (cursor !== null) marks.push([cursor, 'rgba(255,255,255,.35)']);
    L.draw($('game'), f, marks, i => over || mine.includes(i));
  };
  const score = () => { const left = TRIES - (mine.length - 3); $('left').textContent = left; $('mine').textContent = pct(best(f, mine)); $('its').textContent = over ? pct(best(f, its)) : 'hidden'; };
  const reset = () => { f = L.make(); first = L.starts(); mine = [...first]; its = [...first]; over = false; for (let k = 0; k < TRIES; k++) its.push(L.next(its, f, 'EI').pick); $('verdict').textContent = 'Click anywhere on the map to run an experiment. Three have been done for you.'; score(); paint(); };
  const play = i => {
    if (over || mine.includes(i)) return;
    mine.push(i);
    if (mine.length - 3 === TRIES) { over = true; const a = best(f, mine), b = best(f, its); $('verdict').textContent = Math.abs(a - b) < 0.005 ? 'A draw. The star marks the true best.' : a > b ? 'You win. The star marks the true best, and blue shows where the algorithm looked.' : 'The algorithm wins. The star marks the true best, and blue shows where it looked.'; }
    else $('verdict').textContent = `Result: ${pct(f[i])} of the best possible.` + (f[i] >= best(f, mine) ? ' Your best so far.' : '');
    score(); paint();
  };
  $('game').addEventListener('click', e => play(L.cell($('game'), e)));
  $('game').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: L.N, ArrowDown: -L.N }[e.key]; if (d) { const n = (cursor ?? 220) + d; if (n >= 0 && n < L.N * L.N) cursor = n; paint(); e.preventDefault(); } if (e.key === 'Enter' && cursor !== null) play(cursor); });
  $('new').addEventListener('click', reset);
  /* ---- step by step ---- */
  let g, tested, rule = 'EI';
  const show = () => {
    const s = L.next(tested, g, rule), dots = tested.map((i, k) => [i, YOU, k < 3 ? '' : k - 2]);
    L.draw($('mean'), s.mean, dots); L.draw($('unsure'), s.sd, dots); L.draw($('score'), s.score, [[s.pick, IT]]); L.draw($('real'), g, [[peak(g), '#ff9d82', '★'], ...dots]);
    $('found').textContent = pct(best(g, tested)); $('used').textContent = tested.length; $('step').disabled = tested.length >= 25;
  };
  const again = () => { g = L.make(); tested = L.starts(); show(); };
  $('step').addEventListener('click', () => { tested.push(L.next(tested, g, rule).pick); show(); });
  $('fresh').addEventListener('click', again);
  const NOTE = { EI: 'Expected improvement asks how much better than the current best a point is likely to be. A sensible default.', PI: 'Probability of improvement only asks whether a point is likely to be better, by any amount. It tends to stay close to what it knows.', UCB: 'Upper confidence bound adds a bonus for uncertainty to the best guess. A larger bonus means more exploring.' };
  $('rules').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; rule = b.dataset.rule; $('rules').querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); $('ruleSay').textContent = NOTE[rule]; show(); });
  $('ruleSay').textContent = NOTE.EI;
  /* ---- benchmark ---- */
  const DATA = {"EI": [0.495, 0.61, 0.674, 0.733, 0.789, 0.829, 0.86, 0.882, 0.901, 0.92, 0.931, 0.943, 0.953, 0.961, 0.969, 0.974, 0.98, 0.983, 0.987, 0.99], "grid": [0.511, 0.631, 0.687, 0.72, 0.743, 0.763, 0.786, 0.808, 0.822, 0.832, 0.842, 0.851, 0.858, 0.864, 0.869, 0.873, 0.88, 0.886, 0.894, 0.901], "random": [0.495, 0.61, 0.674, 0.715, 0.747, 0.773, 0.79, 0.803, 0.82, 0.832, 0.837, 0.843, 0.849, 0.857, 0.862, 0.865, 0.873, 0.877, 0.881, 0.884]};
  Chart.fit($('bench'), w => Math.min(400, Math.max(300, w * 0.45)), (w, h) => {
    const p = Chart.panel($('bench'), { box: [44, 34, w - 118, h - 28], x: [3, 20], y: [0.6, 1], title: 'Best result so far', unit: 'as a share of the true best', xt: [3, 5, 10, 15, 20], yt: [0.6, 0.7, 0.8, 0.9, 1], fmt: v => Math.round(v * 100) + '%' });
    const t = Array.from({ length: 18 }, (_, i) => i + 3);
    for (const [k, name, style, dy] of [['EI', 'Bayesian', Chart.MODEL, 0], ['grid', 'Grid', { stroke: 'var(--ink)', 'stroke-dasharray': '2 4' }, -6], ['random', 'Random', Chart.OTHER, 9]]) { p.line(t, DATA[k].slice(2), style); Chart.el($('bench'), 'text', { x: w - 110, y: p.y(DATA[k][19]) + 5 + dy, class: 'title' }, name); }
    Chart.el($('bench'), 'text', { x: (w - 74) / 2, y: h - 8, 'text-anchor': 'middle' }, 'experiments');
  });
  reset(); again();
  let wide = 0; new ResizeObserver(() => { const w = document.querySelector('.demo').clientWidth; if (w !== wide) { wide = w; paint(); show(); } }).observe(document.querySelector('.demo'));
  document.querySelector('[role=tablist]').addEventListener('click', () => { paint(); show(); });
  document.querySelector('[role=tablist]').addEventListener('keyup', () => { paint(); show(); });
}
