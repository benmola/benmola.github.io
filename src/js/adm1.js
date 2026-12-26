/* Order reduction demo. data/post-adm1.json is made by scripts/make_adm1_post.py */
{
  const $ = id => document.getElementById(id);
  const NAMES = ['Sugars', 'Amino acids', 'Fatty acids', 'Valerate', 'Butyrate', 'Propionate', 'Acetate', 'Dissolved hydrogen', 'Dissolved methane', 'Inorganic carbon', 'Inorganic nitrogen', 'Soluble inerts',
    'Composites', 'Carbohydrates', 'Proteins', 'Lipids', 'Sugar eaters', 'Amino acid eaters', 'Fatty acid eaters', 'C4 acid eaters', 'Propionate eaters', 'Acetate eaters', 'Hydrogen eaters', 'Particulate inerts',
    'Cations', 'Anions', 'Valerate ion', 'Butyrate ion', 'Propionate ion', 'Acetate ion', 'Bicarbonate', 'Ammonia', 'Hydrogen gas', 'Methane gas', 'Carbon dioxide gas'];
  const PANELS = [['Methane gas', 'kg COD/m³', 0, 4], ['Acetate', 'kg COD/m³', 0, 6], ['Acetate-eating microbes', 'kg COD/m³', 0.5, 0.9], ['Inorganic carbon', 'kmol C/m³', 0, 0.2]];
  const note = (n, ok) => n === 1 ? 'One state holds 99.8% of the variation in the data, yet follows nothing properly. That percentage is dominated by one large, almost constant number: the inert solids.'
    : n < 3 ? 'The acetate peak, the event an operator would care about, is missing.'
    : n < 6 ? 'The main shape appears. Three or four states already catch the acetate peak.'
    : n <= 11 ? `${n === 7 ? 'This is the size I used in the paper. ' : ''}A close match, and still small enough for a controller.`
    : ok >= 34 ? 'Accurate this time. But past 11 states the result becomes erratic: try one more or one fewer.'
    : 'Bigger, but worse. The extra states describe rounding noise in the data, and the model amplifies it.';

  fetch('../data/post-adm1.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(data => {
    const slider = $('states'), svg = $('panels');
    $('boxes').innerHTML = NAMES.map(n => `<li>${n}</li>`).join('');
    const cells = [...$('boxes').children];
    let at = null, layers;
    const redraw = Chart.fit(svg, w => w < 620 ? 760 : 430, (w, h) => {
      const n = +slider.value, run = data.ranks[n], cols = w < 620 ? 1 : 2, rows = 4 / cols, gap = 36, pw = (w - gap * (cols - 1)) / cols, ph = h / rows;
      layers = PANELS.map(([title, unit, lo, hi], i) => {
        const l = i % cols * (pw + gap) + 34, t = Math.floor(i / cols) * ph + 30, r = i % cols * (pw + gap) + pw - 6, b = Math.floor(i / cols) * ph + ph - 30;
        const x = d => l + d / 99 * (r - l), y = v => b - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (b - t);
        Chart.el(svg, 'text', { x: l - 34, y: t - 14, class: 'title' }, title).append(Object.assign(document.createElementNS(svg.namespaceURI, 'tspan'), { textContent: '  ' + unit }));
        svg.lastChild.lastChild.style.cssText = 'font-weight:400;fill:var(--soft)';
        for (const v of [lo, (lo + hi) / 2, hi]) {
          Chart.el(svg, 'line', { x1: l, x2: r, y1: y(v), y2: y(v), stroke: 'var(--rule)' });
          Chart.el(svg, 'text', { x: l - 7, y: y(v) + 5, 'text-anchor': 'end' }, +v.toFixed(2));
        }
        for (const d of [0, 50, 99]) Chart.el(svg, 'text', { x: x(d), y: b + 19, 'text-anchor': d === 0 ? 'start' : d === 99 ? 'end' : 'middle' }, d ? d === 99 ? 'Day 100' : d : 1);
        Chart.el(svg, 'path', { d: Chart.line(data.states[i], x, y), fill: 'none', stroke: 'var(--ink)', 'stroke-opacity': 0.35, 'stroke-width': 6, 'stroke-linejoin': 'round' });
        Chart.el(svg, 'path', { d: Chart.line(run.s[i], x, y), fill: 'none', stroke: 'var(--model)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
        return { x, y, l, t, r, b, full: data.states[i], small: run.s[i], hover: Chart.el(svg, 'g', { 'pointer-events': 'none' }) };
      });
      const ok = run.e.filter(e => e < 0.05).length;
      run.e.forEach((e, i) => { cells[i].className = e < 0.05 ? 'ok' : ''; });
      $('n').textContent = n;
      $('ok').textContent = ok;
      $('note').textContent = note(n, ok);
      hover();
    });
    function hover() {
      for (const p of layers) {
        p.hover.replaceChildren();
        if (at === null) continue;
        const x = p.x(at), right = at > 50;
        Chart.el(p.hover, 'line', { x1: x, x2: x, y1: p.t, y2: p.b, stroke: 'var(--ink)', 'stroke-opacity': 0.5 });
        const label = Chart.el(p.hover, 'text', { x: x + (right ? -8 : 8), y: p.b - 8, 'text-anchor': right ? 'end' : 'start', stroke: 'var(--tint)', 'stroke-width': 5, 'paint-order': 'stroke' },
          `Day ${at + 1}: ${p.full[at].toPrecision(3)} full, ${p.small[at].toPrecision(3)} small`);
        label.style.fill = 'var(--ink)';
      }
    }
    svg.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect(), px = e.clientX - r.left, p = layers.find(q => px >= q.l - 30 && px <= q.r + 10);
      at = p ? Math.max(0, Math.min(99, Math.round((px - p.l) / (p.r - p.l) * 99))) : null;
      hover();
    });
    svg.addEventListener('pointerleave', () => { at = null; hover(); });
    slider.addEventListener('input', redraw);
  }).catch(() => { $('note').textContent = 'The demo data could not be loaded. Please reload the page.'; });
}
