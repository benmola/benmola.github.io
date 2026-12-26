/* Shares are from the abstract of doi.org/10.1016/j.biombioe.2026.109507.
   Article counts are those percentages of 231, rounded; they add up to 231. */
{
  const $ = id => document.getElementById(id);
  const TOOLS = [
    ['AI and machine learning', 31.2, 72, 'Learns patterns from plant data: gas forecasts, early warnings, and estimates of what is hard to measure.', 'gaussian-process.html', 'Try a Gaussian process on real digester data'],
    ['Geographic information systems', 27.7, 64, 'Maps feedstock, roads and sites, to decide where material should come from and where a plant should go.'],
    ['Digital twins', 15.2, 35, 'A model kept in step with a real plant, so a decision can be tried there first.', 'openad-lib.html', 'See the parts of a digester twin'],
    ['Model predictive control', 10.8, 25, 'Looks ahead, then picks the next feed or setting within the limits of the plant.', 'koopman-chemostat.html', 'Watch a predictive controller run'],
    ['SCADA', 5.2, 12, 'Supervisory control and data acquisition: it gathers the sensor readings and lets operators act on them from one place.'],
    ['Decision support systems', 5.2, 12, 'Turns data and models into options that a manager can compare.'],
    ['Multi-criteria decision analysis', 4.8, 11, 'Weighs cost, carbon and practicality when no option wins on everything.']
  ];
  const list = $('tools');
  list.innerHTML = TOOLS.map(([name, share, n], i) => `<li><button aria-pressed="false" data-i="${i}"><span class="name">${name}</span><span class="share">${share}%</span><span class="dots" aria-hidden="true">${'<i></i>'.repeat(n)}</span></button></li>`).join('');
  const pick = i => {
    const [name, , n, text, href, label] = TOOLS[i];
    list.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('about').innerHTML = `<strong>${name}</strong>, about ${n} of 231 articles. ${text}${href ? ` <a href="${href}">${label}</a>.` : ''}`;
  };
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
  pick(0);
}
