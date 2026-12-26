(function () {
  document.documentElement.classList.add('js');

  // Mobile menu
  const menu = document.querySelector('.menu'), links = document.getElementById('links');
  const setMenu = open => { links.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.addEventListener('click', () => setMenu(false));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  // Mark the section being read
  const navLinks = [...links.querySelectorAll('a')];
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    const link = navLinks.find(a => a.hash === '#' + e.target.id);
    if (e.isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  navLinks.forEach(a => spy.observe(document.querySelector(a.hash)));

  // Publication filter
  const box = document.querySelector('.filter'), search = document.getElementById('search');
  const buttons = [...box.querySelectorAll('button')], items = [...document.querySelectorAll('.year li')];
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const text = new Map(items.map(li => [li, plain(li.textContent)]));
  let type = '';
  box.hidden = false;
  function filter() {
    const words = plain(search.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    items.forEach(li => {
      const ok = (!type || li.dataset.type === type) && words.every(w => text.get(li).includes(w));
      li.hidden = !ok;
      shown += ok;
    });
    document.querySelectorAll('.year').forEach(y => { y.hidden = !y.querySelector('li:not([hidden])'); });
    document.getElementById('none').textContent = shown ? '' : 'No publications match. Try another word or type.';
  }
  buttons.forEach(b => b.addEventListener('click', () => {
    type = b.dataset.type;
    buttons.forEach(o => o.setAttribute('aria-pressed', o === b));
    filter();
  }));
  search.addEventListener('input', filter);
})();
