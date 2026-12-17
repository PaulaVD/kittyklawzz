// Kitty's content: everything that changes often is in these two lists.
const STATS = [['Never giving up', 10], ['Teamwork', 9], ['Strategy', 9], ['Going to bed on time', 1]]; // out of 10
const CHARS = [
  {game: 'Dark War: Survival', art: 'g-dark', name: 'KittyClawzz', facts: [['Server', '290'], ['Alliance', 'The HoTX Takeover']]},
  {game: 'Dark War: Survival', art: 'g-dark', flip: 1, name: 'KittyKlawzz', facts: [['Server', '534'], ['Alliance', 'PH-L Phoenix Legacy']]},
  {game: 'Last Beacon: Survival', art: 'g-beacon', name: 'Kitty Klawzz', facts: [['Server', '47'], ['Alliance', 'SKY']]},
  {game: 'World of Warcraft: Forever', art: 'g-azeroth', name: 'Vexmora Venomshade', facts: [['Class', 'Warlock'], ['Level', '25 of 60']], level: 25 / 60},
];

const $ = id => document.getElementById(id);

// Motion: one switch for the whole page. Follows the system setting until someone presses the button.
const Motion = {on: !matchMedia('(prefers-reduced-motion: reduce)').matches, hear: []};
try { const m = localStorage.getItem('kitty-motion'); if (m) Motion.on = m === 'on'; } catch {}
const applyMotion = () => {
  document.documentElement.classList.toggle('still', !Motion.on);
  const t = Motion.on ? 'Pause motion' : 'Play motion';
  $('still').setAttribute('aria-label', t); $('still').title = t;
  $('still').innerHTML = `<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="${Motion.on ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 2.500L17 10L5 17.500z'}"/></svg>`;
  Motion.hear.forEach(f => f(Motion.on));
};
$('still').onclick = () => { Motion.on = !Motion.on; try { localStorage.setItem('kitty-motion', Motion.on ? 'on' : 'off'); } catch {} applyMotion(); };

// Stats: complete from the start, and they refill the first time they come into view.
$('st').innerHTML = STATS.map(([n, v]) => `<li${v < 4 ? ' class="low"' : ''}><p>${n}<span>${v} / 10</span></p><div class="br" aria-hidden="true">${Array.from({length: 10}, (_, i) => `<i${i < v ? ' class="on"' : ''}></i>`).join('')}</div></li>`).join('');
const fill = (li, n) => { [...li.querySelectorAll('i')].forEach((e, i) => e.classList.toggle('on', i < n)); li.querySelector('span').textContent = n + ' / 10'; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const playStats = async () => {
  const rows = [...$('st').children];
  rows.forEach(li => fill(li, 0));
  await Promise.all(rows.map(async (li, k) => {
    const v = STATS[k][1];
    await wait(k * 160);
    if (v > 3) { for (let n = 1; n <= v; n++) { fill(li, n); await wait(70); } return; }
    for (let n = 1; n <= 7; n++) { fill(li, n); await wait(130); }   // going to bed on time: so close
    await wait(650); li.classList.add('oops');
    for (let n = 6; n >= v; n--) { fill(li, n); await wait(45); }
    await wait(400); li.classList.remove('oops');
  }));
};
const seeStats = new IntersectionObserver(es => { if (es[0].isIntersecting) { seeStats.disconnect(); if (Motion.on) playStats(); } }, {threshold: .7});
seeStats.observe($('st'));

// Character cards
$('cs').innerHTML = CHARS.map(c => `<li class="fr"><div class="art${c.flip ? ' flip' : ''}" aria-hidden="true">${$(c.art).innerHTML}</div><div class="b"><p class="g">${c.game}</p><h3>${c.name}</h3><dl class="f">${c.facts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${c.level ? `<div class="lv" aria-hidden="true"><i style="width:${(c.level * 100).toFixed(1)}%"></i></div>` : ''}<button type="button" aria-label="Copy name ${c.name}">Copy name</button></div></li>`).join('');
$('cs').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const h = b.parentElement.querySelector('h3');
  const say = t => { b.textContent = t; setTimeout(() => b.textContent = 'Copy name', 1800); };
  const no = () => { getSelection().selectAllChildren(h); say('Name selected'); };
  try { navigator.clipboard.writeText(h.textContent).then(() => say('Copied'), no); } catch { no(); }
};
const seeCards = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('run', e.isIntersecting)));
[...$('cs').children].forEach(li => {
  seeCards.observe(li);
  li.onpointermove = e => {
    if (e.pointerType !== 'mouse' || !Motion.on) return;
    const r = li.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    li.classList.add('on');
    for (const [k, v] of [['--rx', (0.5 - y) * 13 + 'deg'], ['--ry', (x - 0.5) * 17 + 'deg'], ['--mx', x * 100 + '%'], ['--my', y * 100 + '%']]) li.style.setProperty(k, v);
  };
  li.onpointerleave = () => { li.classList.remove('on'); li.style.setProperty('--rx', '0deg'); li.style.setProperty('--ry', '0deg'); };
});

// The visitor's own clock
const myTime = () => {
  const d = new Date(), h = d.getHours(), t = d.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});
  $('lt').textContent = `One light is still on. It’s ${t} where you are, and ${h >= 22 || h < 5 ? 'you should be asleep too.' : h < 12 ? 'I’m probably still asleep.' : 'the night hasn’t even started.'} See you in game.`;
};
myTime(); setInterval(myTime, 20000);
