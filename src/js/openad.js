/* Results produced by running OpenAD-lib; feedstock values come from its library. */
{
  const $ = id => document.getElementById(id), days = n => Array.from({ length: n }, (_, i) => i);
  // name, total solids (kg per m³), volatile solids (g per kg TS), methane potential (L per kg VS), and their standard deviations
  const FEEDS = [['Maize silage', 312.8, 947.2, 293, 4, 3.5, 3.5, 40], ['Wholecrop', 374.3, 930, 320, 5.2, 4.1, 4.2, 20], ['Chicken litter', 613.3, 870.4, 280, 8.5, 5.8, 3.8, 15], ['Grass', 295, 965, 290, 4.5, 3.8, 3.6, 15], ['Apple pomace', 155.8, 982.7, 270, 3.1, 2.9, 3.3, 10], ['Potatoes', 159.4, 936.1, 260, 3.2, 3.4, 3.2, 0]];
  $('mix').innerHTML = FEEDS.map((f, i) => `<label class="slide" for="f${i}">${f[0]}: <output id="o${i}" for="f${i}"></output><input type="range" id="f${i}" min="0" max="60" step="5" value="${f[7]}"></label>`).join('');
  const bars = Chart.fit($('bars'), FEEDS.length * 42 + 10, w => {
    const rows = FEEDS.map((f, i) => { const q = +$('f' + i).value, y = f[1] * f[2] / 1000 * f[3] / 1000; $('o' + i).textContent = q + ' m³ a day'; return { name: f[0], gas: q * y, sd: q * y * Math.hypot(f[4] / f[1], f[5] / f[2], f[6] / f[3]) }; });
    const top = Math.max(1000, ...rows.map(r => r.gas)), left = 118;
    rows.forEach((r, i) => {
      const y = i * 42 + 10, len = r.gas / top * (w - left - 74);
      Chart.el($('bars'), 'text', { x: left - 10, y: y + 18, 'text-anchor': 'end' }, r.name);
      Chart.el($('bars'), 'path', { d: `M${left} ${y}h${Math.max(0, len - 4)}q4 0 4 4v18q0 4 -4 4h${-Math.max(0, len - 4)}z`, fill: 'var(--model)', 'fill-opacity': len > 4 ? 1 : 0 });
      Chart.el($('bars'), 'text', { x: left + len + 8, y: y + 18, class: 'title' }, Math.round(r.gas).toLocaleString('en-GB'));
    });
    const sum = rows.reduce((s, r) => s + r.gas, 0), sd = Math.hypot(...rows.map(r => r.sd));
    $('total').textContent = Math.round(sum).toLocaleString('en-GB'); $('plus').textContent = '±' + Math.round(1.96 * sd).toLocaleString('en-GB');
  });
  $('mix').addEventListener('input', bars);

  Promise.all(['post-openad', 'post-mtgp'].map(n => fetch(`../data/${n}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }))).then(([d, gp]) => {
    Chart.fit($('adm1'), 330, (w, h) => {
      const k = d.adm1.sim.length, p = Chart.panel($('adm1'), { box: [34, 30, w - 6, h - 28], x: [0, 150], y: [0, 45], title: 'Biogas', unit: 'thousand m³ per day', xt: [0, 50, 100, 150], xl: 'Day', yt: [0, 15, 30, 45] });
      p.line(days(k), d.adm1.meas.map(v => v === null ? null : v / 1000), Chart.FULL); p.line(days(k), d.adm1.sim.map(v => v / 1000), Chart.MODEL);
    });
    Chart.fit($('learn'), 330, (w, h) => {
      const g = gp.fill, p = Chart.panel($('learn'), { box: [34, 30, w - 6, h - 28], x: [0, 163], y: [0, 4], title: 'Biogas', unit: 'litres per day', xt: [0, 40, 80, 120, 160], xl: 'Day', yt: [0, 1, 2, 3, 4] }), n = days(164);
      Chart.el($('learn'), 'path', { d: Chart.line(g.hi[2], p.x, p.y) + n.reverse().map(i => `L${p.x(i).toFixed(1)} ${p.y(g.lo[2][i]).toFixed(1)}`).join('') + 'Z', fill: 'var(--model)', 'fill-opacity': 0.22 });
      p.line(days(164), g.mean[2], Chart.MODEL);
      gp.y[2].forEach((v, i) => Chart.el($('learn'), 'circle', { cx: p.x(i), cy: p.y(v), r: 2.6, fill: 'var(--point)' }));
    });
    let after = true;
    const cal = Chart.fit($('cal'), 330, (w, h) => {
      const p = Chart.panel($('cal'), { box: [34, 30, w - 6, h - 28], x: [0, 163], y: [0, 6], title: 'Biogas', unit: 'litres per day', xt: [0, 40, 80, 120, 160], xl: 'Day', yt: [0, 2, 4, 6] }), run = after ? d.cal.after : d.cal.before;
      p.line(days(164), d.cal.measured, Chart.FULL); p.line(days(164), run, Chart.MODEL);
      $('rmse').textContent = Math.sqrt(run.reduce((s, v, i) => s + (v - d.cal.measured[i]) ** 2, 0) / run.length).toFixed(2);
    });
    for (const [id, v] of [['was', false], ['is', true]]) $(id).addEventListener('click', () => { after = v; $('was').setAttribute('aria-pressed', !v); $('is').setAttribute('aria-pressed', v); cal(); });
    Chart.fit($('mpc'), 380, (w, h) => {
      const n = d.mpc.D.length, a = Chart.panel($('mpc'), { box: [34, 30, w - 6, h / 2 - 24], x: [0, 60], y: [0, 0.4], title: 'Feed rate the controller chose', unit: 'per day', xt: [0, 20, 40, 60], xl: 'Day', yt: [0, 0.2, 0.4] });
      a.line(days(n), d.mpc.D, Chart.MODEL);
      const b = Chart.panel($('mpc'), { box: [34, h / 2 + 36, w - 6, h - 28], x: [0, 60], y: [0, 2], title: 'Volatile acids', unit: 'mmol/L', xt: [0, 20, 40, 60], xl: 'Day', yt: [0, 1, 2] });
      b.line(days(n), d.mpc.S2, { stroke: 'var(--ink)' });
    });
  }).catch(() => { $('oops').textContent = 'The results could not be loaded. Please reload the page.'; });
}
