/* Which size of language model is enough for which job. */
{
  const $ = id => document.getElementById(id);
  const TIERS = [
    ['On a laptop', 'about 1 to 4 billion parameters', 'Llama 3.2, Qwen3 small, Gemma 3, Phi mini', 'Runs on the machine in front of you, with no network and no bill.'],
    ['On one GPU', 'about 7 to 30 billion', 'Qwen3, Mistral Small, Gemma 3 large', 'A workstation or a single server card. Still yours, still private.'],
    ['Hosted', 'frontier models', 'GPT, Claude, Gemini', 'Someone else’s hardware. The most capable, and the only tier where your data leaves the building.']
  ];
  const JOBS = [
    ['Pull fields out of a sentence', 0, 'A small local model does this as well as anything larger. It is pattern work, not reasoning.'],
    ['Reformat or rename things', 0, 'Same again. Give it the target shape and let it fill the gaps.'],
    ['Read a document and answer about it', 1, 'Needs enough room to hold the document and enough judgement to stay inside it.'],
    ['Summarise for a particular reader', 1, 'Tone and selection start to matter, which is where the middle tier earns its place.'],
    ['Write code against your own interfaces', 2, 'Long context, many constraints at once, and a high cost of being subtly wrong.'],
    ['Plan several steps and use tools', 2, 'Deciding what to do next, repeatedly, is the hardest thing to ask of a small model.']
  ];
  $('jobs').innerHTML = JOBS.map((j, i) => `<button data-i="${i}" aria-pressed="${i === 0}">${j[0]}</button>`).join('');
  const draw = Chart.fit($('tiers'), w => w < 620 ? 330 : 230, (w, h) => {
    const pick = JOBS[+($('jobs').querySelector('[aria-pressed=true]')?.dataset.i ?? 0)][1];
    const svg = $('tiers'), cols = w < 620 ? 1 : 3, bw = (w - (cols - 1) * 14) / cols, bh = cols === 1 ? 104 : h - 16;
    TIERS.forEach(([name, size, names, what], i) => {
      const x = cols === 1 ? 0 : i * (bw + 14), y = cols === 1 ? i * (bh + 10) : 8, on = i >= pick;
      const g = Chart.el(svg, 'g');
      Chart.el(g, 'rect', { x, y, width: bw, height: bh, rx: 8, fill: on ? 'var(--model)' : 'var(--rule)', 'fill-opacity': on ? 0.18 : 0.5, stroke: i === pick ? 'var(--model)' : 'transparent', 'stroke-width': 2.5 });
      const t = Chart.el(g, 'text', { x: x + 14, y: y + 26, class: 'title' }, name);
      Chart.el(g, 'text', { x: x + 14, y: y + 46 }, size);
      Chart.el(g, 'text', { x: x + 14, y: y + 68, fill: 'var(--soft)' }, names);
      if (i === pick) Chart.el(g, 'text', { x: x + 14, y: y + 92, class: 'title', fill: 'var(--model)' }, 'enough for this job');
    });
    $('why').textContent = JOBS[+($('jobs').querySelector('[aria-pressed=true]')?.dataset.i ?? 0)][2] + ' ' + TIERS[pick][3];
  });
  $('jobs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('jobs').querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); draw(); });
}
