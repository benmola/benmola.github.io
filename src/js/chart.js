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
