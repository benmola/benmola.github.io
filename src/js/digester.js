/* Draws the hero digester and drives it with the AM2 model (am2.js). */
(function () {
  const $ = id => document.getElementById(id);
  const tank = $('tank'), feed = $('feed'), auto = $('auto'), pause = $('pause'), status = $('status');
  const DAYS_PER_SECOND = 2, DT = 0.02, HISTORY = 240, SAMPLE = 0.25;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let D = +feed.value, x = AM2.settle(0.3), driving = false, paused = false, visible = true;
  const pi = AM2.controller();
  const gasLog = Array(HISTORY).fill(AM2.gas(x)), acidLog = Array(HISTORY).fill(x[3]);
  let sampleClock = 0, clock = 0, last = 0, frame = 0, textClock = 0;
  const bubbles = [], pulses = [];

  function advance(seconds) {
    for (let t = 0; t < seconds * DAYS_PER_SECOND; t += DT) {
      if (driving) D = pi.next(x[3], DT);
      x = AM2.step(x, D, DT);
      sampleClock += DT;
      if (sampleClock >= SAMPLE) {
        sampleClock = 0;
        gasLog.push(AM2.gas(x)); gasLog.shift();
        acidLog.push(x[3]); acidLog.shift();
      }
    }
  }

  // Open with some history: the feed was raised to its current rate 42 days ago.
  advance(42 / DAYS_PER_SECOND);

  function fit(canvas) {
    const r = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) {
      canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
    }
    const c = canvas.getContext('2d');
    c.setTransform(r, 0, 0, r, 0, 0);
    c.clearRect(0, 0, w, h);
    return [c, w, h];
  }

  const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)) + ')';

  function drawTank(dt) {
    const [c, w, h] = fit(tank);
    const g = AM2.gas(x), sour = Math.min(1, Math.max(0, (x[3] - 12) / 50));
    const tw = Math.min(w * 0.66, 440), left = (w - tw) / 2 - w * 0.02, right = left + tw, mid = (left + right) / 2;
    const base = h - 14, wall = h * 0.42, level = wall + h * 0.07;
    const rise = h * (0.13 + 0.12 * Math.min(1, g / 2.8));
    const curve = tw * 0.035;

    // Ground
    c.fillStyle = '#0a231f';
    c.fillRect(0, base, w, h - base);

    // Gas dome, inflating with output
    const dome = c.createLinearGradient(left, 0, right, 0);
    dome.addColorStop(0, '#2f6a5e'); dome.addColorStop(0.35, '#58998a'); dome.addColorStop(1, '#1d4a41');
    c.fillStyle = dome;
    c.beginPath();
    c.moveTo(left, wall);
    c.bezierCurveTo(left + tw * 0.1, wall - rise * 1.32, right - tw * 0.1, wall - rise * 1.32, right, wall);
    c.closePath(); c.fill();
    c.strokeStyle = '#ffffff2e'; c.lineWidth = 1;
    for (const k of [0.26, 0.5, 0.74]) {
      c.beginPath(); c.moveTo(left + tw * k, wall);
      c.quadraticCurveTo(left + tw * (k + (0.5 - k) * 0.25), wall - rise * 0.6, mid, wall - rise * 0.985);
      c.stroke();
    }

    // Tank interior, cut away
    c.fillStyle = '#17413a';
    c.fillRect(left, wall, tw, base - wall);
    const liquid = c.createLinearGradient(0, level, 0, base);
    liquid.addColorStop(0, mix([104, 122, 62], [205, 166, 52], sour));
    liquid.addColorStop(1, mix([50, 66, 38], [128, 88, 28], sour));
    c.fillStyle = liquid;
    c.beginPath(); c.moveTo(left, level);
    const wave = calm ? 0 : Math.sin(clock * 1.4) * 2;
    c.bezierCurveTo(left + tw * 0.3, level + curve * 0.3 + wave, right - tw * 0.3, level - curve * 0.3 - wave, right, level);
    c.lineTo(right, base); c.lineTo(left, base); c.closePath(); c.fill();

    // Mixer
    const turn = calm ? 1 : Math.cos(clock * 1.8), blade = base - (base - level) * 0.3;
    c.strokeStyle = '#c9d8d2'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(mid, wall + 2); c.lineTo(mid, blade); c.stroke();
    c.lineWidth = 7;
    c.beginPath(); c.moveTo(mid - tw * 0.11 * turn, blade - 4); c.lineTo(mid + tw * 0.11 * turn, blade + 4); c.stroke();
    c.lineCap = 'butt';

    // Bubbles: the count follows methane output
    if (!calm) {
      let births = g * 13 * dt;
      while (births > 0 && bubbles.length < 90) {
        if (Math.random() < births) bubbles.push({ x: left + 14 + Math.random() * (tw - 28), y: base - 6, r: 1.6 + Math.random() * 3.6, p: Math.random() * 6 });
        births--;
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y -= (20 + b.r * 13) * dt;
        if (b.y < level + 5) bubbles.splice(i, 1);
      }
    }
    c.fillStyle = '#f6fbf08c';
    const still = Array.from({ length: Math.round(g * 12) }, (_, i) => ({ x: left + 16 + (i * 0.618) % 1 * (tw - 32), y: level + 12 + (i * i * 0.377 + i * 0.29) % 1 * (base - level - 20), r: 2 + i % 3, p: 0 }));
    for (const b of calm ? still : bubbles) {
      c.beginPath(); c.arc(b.x + Math.sin(clock * 2 + b.p) * 2, b.y, b.r, 0, 7); c.fill();
    }

    // Walls
    c.fillStyle = '#d8e4df';
    c.fillRect(left - 7, wall - 3, 7, base - wall + 3);
    c.fillStyle = '#93aaa2';
    c.fillRect(right, wall - 3, 7, base - wall + 3);
    c.fillStyle = '#b9cac4';
    c.fillRect(left - 7, base - 5, tw + 14, 5);

    // Feed pipe, with pulses that follow the feed rate
    const fy = wall + (base - wall) * 0.38, pipeEnd = left - 7;
    c.fillStyle = '#7f978f'; c.fillRect(0, fy - 8, pipeEnd, 16);
    c.fillStyle = '#0a231f'; c.fillRect(0, fy - 4, pipeEnd, 8);
    if (!calm) {
      if (Math.random() < D * 5 * dt) pulses.push(-8);
      for (let i = pulses.length - 1; i >= 0; i--) if ((pulses[i] += 46 * dt) > pipeEnd - 4) pulses.splice(i, 1);
    }
    c.fillStyle = '#f0b93a';
    const feedDots = calm ? Array.from({ length: Math.ceil(D * 4) }, (_, i) => 6 + i * 13).filter(p => p < pipeEnd - 4) : pulses;
    for (const p of feedDots) { c.beginPath(); c.arc(Math.max(p, 0), fy, 3.4, 0, 7); c.fill(); }

    // Gas line and flare
    const fx = Math.min(w - 20, right + w * 0.1), top = h * 0.36;
    c.strokeStyle = '#93aaa2'; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(right + 4, wall + 16); c.lineTo(right + 16, wall + 16); c.lineTo(right + 16, base - 24);
    c.lineTo(fx, base - 24); c.lineTo(fx, top); c.stroke();
    c.fillStyle = '#d8e4df'; c.fillRect(fx - 7, top - 4, 14, 8);
    const flicker = calm ? 1 : 1 + 0.07 * Math.sin(clock * 13) + 0.05 * Math.sin(clock * 21);
    const fh = Math.min(top - 8, h * 0.115 * g) * flicker;
    const flame = (hh, ww, colour) => {
      c.fillStyle = colour;
      c.beginPath(); c.moveTo(fx, top - 4 - hh);
      c.bezierCurveTo(fx + ww * 0.4, top - 4 - hh * 0.6, fx + ww, top - 4 - hh * 0.35, fx, top - 4);
      c.bezierCurveTo(fx - ww, top - 4 - hh * 0.35, fx - ww * 0.4, top - 4 - hh * 0.6, fx, top - 4 - hh);
      c.fill();
    };
    if (fh > 2) { flame(fh, 6 + fh * 0.2, '#3f8fe0'); flame(fh * 0.62, 4 + fh * 0.12, '#a9dcff'); }
  }

  function drawTrend(canvas, log, floor, colour) {
    const [c, w, h] = fit(canvas), top = Math.max(floor, ...log) * 1.08;
    const px = i => i / (HISTORY - 1) * (w - 5), py = v => h - 3 - v / top * (h - 8);
    c.strokeStyle = '#ffffff2b'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, h - 0.5); c.lineTo(w, h - 0.5); c.stroke();
    c.strokeStyle = colour; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); log.forEach((v, i) => c.lineTo(px(i), py(v))); c.stroke();
    c.fillStyle = colour; c.beginPath(); c.arc(px(HISTORY - 1), py(log[HISTORY - 1]), 3.2, 0, 7); c.fill();
  }

  function say(text, level) {
    if (status.textContent !== text) status.textContent = text;
    status.dataset.level = level;
  }

  function report() {
    const g = AM2.gas(x), s = x[3];
    $('gas').textContent = g.toFixed(2);
    $('acid').textContent = s.toFixed(1);
    if (driving) feed.value = D;
    $('feedValue').textContent = D.toFixed(2) + ' per day';
    if (driving && s > 25) say('Controller is recovering the digester', 'warn');
    else if (g < 0.3 && s > 40) say('Crashed: microbes washed out', 'bad');
    else if (s > 45) say('Souring: gas is collapsing', 'bad');
    else if (s > 22) say('Acids are building up', 'warn');
    else say(driving ? 'Stable, controller driving' : 'Stable', 'ok');
  }

  function render(dt) {
    drawTank(dt);
    drawTrend($('gasTrend'), gasLog, 3, '#8cc8ff');
    drawTrend($('acidTrend'), acidLog, 40, '#f0b93a');
  }

  function loop(now) {
    frame = 0;
    if (paused || !visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now; clock += dt; textClock += dt;
    advance(dt);
    render(dt);
    if (textClock > 0.2) { textClock = 0; report(); }
    frame = requestAnimationFrame(loop);
  }
  function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); } }

  feed.addEventListener('input', () => {
    if (driving) toggleAuto(false);
    D = +feed.value;
    report(); render(0);
  });
  function toggleAuto(on) {
    driving = on;
    if (on) pi.reset(D);
    auto.setAttribute('aria-pressed', on);
    report();
  }
  auto.addEventListener('click', () => { toggleAuto(!driving); if (driving && paused) pause.click(); });
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', paused);
    if (!paused) wake();
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(tank);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  new ResizeObserver(() => render(0)).observe(tank);

  report();
  render(0);
  wake();
})();
