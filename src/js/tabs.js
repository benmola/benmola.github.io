/* Accessible tabs: <div class="tabs"> with buttons whose aria-controls name the panels. */
for (const list of document.querySelectorAll('[role=tablist]')) {
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const pick = (tab, focus) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    }
    if (focus) tab.focus();
  };
  list.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) pick(t); });
  list.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) { pick(tabs[(tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length], true); e.preventDefault(); }
  });
  pick(tabs[0]);
}
for (const button of document.querySelectorAll('[data-copy]')) button.addEventListener('click', async () => {
  const label = button.textContent;
  try { await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent); button.textContent = 'Copied'; }
  catch { button.textContent = 'Select and copy the text'; }
  setTimeout(() => { button.textContent = label; }, 1800);
});
/* Videos play only while visible, and never on their own when reduced motion is set. */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: 0.5 });
  document.querySelectorAll('video').forEach(v => seen.observe(v));
}
