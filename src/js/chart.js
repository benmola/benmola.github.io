/* Small SVG helpers shared by the posts. */
const Chart = {
  el(parent, name, attrs = {}, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  },
  line: (ys, x, y) => ys.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(''),
  /* Draw at the real width, and again whenever that changes. */
  fit(svg, height, draw) {
    let width = 0;
    const redraw = () => {
      width = svg.clientWidth;
      if (!width) return;   // in a hidden tab
      const h = typeof height === 'function' ? height(width) : height;
      svg.setAttribute('viewBox', `0 0 ${width} ${h}`);
      svg.style.height = h + 'px';
      svg.replaceChildren();
      draw(width, h);
    };
    new ResizeObserver(() => { if (svg.clientWidth !== width) redraw(); }).observe(svg);
    redraw();
    return redraw;
  }
};

/* A simple panel: axes, optional named lines, clipped to its range.
   spec: {box:[l,t,r,b], x:[lo,hi], y:[lo,hi], title, unit, xt:[ticks], yt:[ticks], xl:'last label'} */
Chart.panel = (svg, s) => {
  const [l, t, r, b] = s.box, clip = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v));
  const x = v => l + (v - s.x[0]) / (s.x[1] - s.x[0]) * (r - l), y = v => b - (clip(v, s.y) - s.y[0]) / (s.y[1] - s.y[0]) * (b - t);
  const head = Chart.el(svg, 'text', { x: l - 30, y: t - 13, class: 'title' }, s.title);
  if (s.unit) Chart.el(head, 'tspan', { class: 'unit' }, '  ' + s.unit);
  for (const v of s.yt) {
    Chart.el(svg, 'line', { x1: l, x2: r, y1: y(v), y2: y(v), stroke: 'var(--rule)' });
    Chart.el(svg, 'text', { x: l - 7, y: y(v) + 5, 'text-anchor': 'end' }, s.fmt ? s.fmt(v) : v);
  }
  s.xt.forEach((v, i) => Chart.el(svg, 'text', { x: x(v), y: b + 19, 'text-anchor': i === 0 ? 'start' : i === s.xt.length - 1 ? 'end' : 'middle' }, i === 0 && s.xl ? s.xl + ' ' + v : v));
  const line = (xs, ys, style) => {
    let d = '', pen = false;
    ys.forEach((v, i) => { if (v === null || !isFinite(v)) { pen = false; return; } d += (pen ? 'L' : 'M') + x(xs[i]).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; });
    return Chart.el(svg, 'path', { d, fill: 'none', 'stroke-width': 2.5, 'stroke-linejoin': 'round', ...style });
  };
  return { x, y, line };
};
Chart.FULL = { stroke: 'var(--ink)', 'stroke-opacity': 0.35, 'stroke-width': 6 };
Chart.MODEL = { stroke: 'var(--model)' };
Chart.OTHER = { stroke: 'var(--point)', 'stroke-dasharray': '6 4' };
