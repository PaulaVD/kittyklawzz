// The soundtrack: three original tracks made for this page. The city, the cat and the player follow the sound.
const SPOTIFY = ''; // paste a playlist link here, e.g. https://open.spotify.com/playlist/...
const TRACKS = [
  {file: 'one-quick-match.mp3', name: 'One Quick Match', mood: 'Lo-fi for the first hours', len: 109},
  {file: 'neon-rooftop.mp3', name: 'Neon Rooftop', mood: 'Synthwave for when the plan works', len: 110},
  {file: 'one-light-still-on.mp3', name: 'One Light Still On', mood: 'Slow and quiet, for 3:45 AM', len: 111},
];
const Music = {on: false, beat: 0, bands: new Float32Array(24), i: 0, step() {}};
{
  const au = new Audio(); au.preload = 'none';
  let ctx = null, an = null, bins = null, avg = .2, drag = false, loaded = -1;
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const PLAY = 'M5 2.5L17 10L5 17.5z', PAUSE = 'M4 3h4v14H4zM12 3h4v14h-4z', ico = (d, n = 20) => `<svg viewBox="0 0 20 20" width="${n}" height="${n}" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
  $('m-prev').innerHTML = ico('M4 3h3v14H4zM17 2.5v15L7.500 10z'); $('m-next').innerHTML = ico('M13 3h3v14h-3zM3 2.5v15L12.500 10z');
  $('m-list').innerHTML = TRACKS.map((t, k) => `<li><button type="button" data-k="${k}"><b>${t.name}</b><span>${t.mood}</span><em>${mmss(t.len)}</em></button></li>`).join('');
  try { const v = parseFloat(localStorage.getItem('kitty-volume')); if (v >= 0 && v <= 1) au.volume = v; else au.volume = .7; } catch { au.volume = .7; }
  $('m-vol').value = Math.round(au.volume * 100);
  if (SPOTIFY) { $('m-spot').href = SPOTIFY; $('m-spot').hidden = false; }

  const paint = () => {
    const t = TRACKS[Music.i], on = Music.on;
    $('m-name').textContent = t.name; $('m-mood').textContent = t.mood;
    $('m-play').innerHTML = ico(on ? PAUSE : PLAY, 26); $('m-play').setAttribute('aria-label', on ? 'Pause' : 'Play');
    $('pill').innerHTML = ico(on ? PAUSE : PLAY, 16) + `<span>${on ? t.name : 'Play music'}</span>`; $('pill').setAttribute('aria-label', on ? `Pause ${t.name}` : 'Play music');
    $('disc').classList.toggle('spin', on);
    document.querySelectorAll('#m-list button').forEach((b, k) => b.toggleAttribute('aria-current', k === Music.i));
  };
  const time = () => {
    const len = isFinite(au.duration) && au.duration ? au.duration : TRACKS[Music.i].len, now = loaded === Music.i ? au.currentTime : 0;
    if (!drag) { $('m-seek').max = Math.round(len); $('m-seek').value = now; $('m-now').textContent = mmss(now); $('m-seek').style.setProperty('--p', now / len * 100 + '%'); }
    $('m-len').textContent = mmss(len); $('m-seek').setAttribute('aria-valuetext', `${mmss(now)} of ${mmss(len)}`);
  };
  const wire = () => { // the analyser lets the page see the sound; without it the music still plays
    if (ctx) { ctx.resume?.(); return; }
    try { const C = window.AudioContext || window.webkitAudioContext; ctx = new C(); an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .72; ctx.createMediaElementSource(au).connect(an); an.connect(ctx.destination); bins = new Uint8Array(an.frequencyBinCount); ctx.resume?.(); } catch { an = null; }
  };
  const load = k => { Music.i = (k + TRACKS.length) % TRACKS.length; if (loaded !== Music.i) { au.src = TRACKS[Music.i].file; loaded = Music.i; } };
  const play = k => {
    if (k !== undefined || loaded < 0) load(k ?? Music.i);
    wire(); $('m-msg').textContent = '';
    au.play().catch(e => { if (e.name === 'AbortError') return; Music.on = false; paint(); $('m-msg').textContent = 'The track did not load. Check your connection and press play again.'; loaded = -1; });
    try { navigator.mediaSession.metadata = new MediaMetadata({title: TRACKS[Music.i].name, artist: 'Kitty Klawzz'}); navigator.mediaSession.setActionHandler('nexttrack', () => play(Music.i + 1)); navigator.mediaSession.setActionHandler('previoustrack', () => play(Music.i - 1)); } catch {}
  };
  // Some servers only play a file from the start. Then the whole track is fetched, and it can jump anywhere.
  const whole = {}, seek = async sec => {
    if (loaded !== Music.i) load(Music.i);
    const k = Music.i, reach = au.seekable.length ? au.seekable.end(au.seekable.length - 1) : 0;
    if (sec <= reach) { au.currentTime = sec; return; }
    const was = !au.paused;
    try { whole[k] ??= fetch(TRACKS[k].file).then(x => { if (!x.ok) throw 0; return x.blob(); }).then(b => URL.createObjectURL(b)); const u = await whole[k]; if (k !== Music.i) return; au.src = u; au.addEventListener('loadedmetadata', () => { au.currentTime = sec; if (was) au.play().catch(() => {}); }, {once: true}); au.load(); } catch { delete whole[k]; }
  };
  const toggle = () => au.paused ? play() : au.pause();
  au.onplay = () => { Music.on = true; paint(); }; au.onpause = () => { Music.on = false; paint(); };
  au.onended = () => play(Music.i + 1); au.ontimeupdate = time; au.onloadedmetadata = time;
  $('m-play').onclick = toggle; $('pill').onclick = toggle;
  $('m-next').onclick = () => { play(Music.i + 1); paint(); time(); };
  $('m-prev').onclick = () => { if (au.currentTime > 4 && loaded === Music.i) au.currentTime = 0; else play(Music.i - 1); paint(); time(); };
  $('m-list').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = +b.dataset.k; if (k === Music.i && loaded === k) toggle(); else play(k); paint(); time(); };
  $('m-seek').oninput = () => { drag = true; const v = +$('m-seek').value; $('m-now').textContent = mmss(v); $('m-seek').style.setProperty('--p', v / $('m-seek').max * 100 + '%'); };
  $('m-seek').onchange = async () => { await seek(+$('m-seek').value); drag = false; };
  const vol = () => { au.volume = $('m-vol').value / 100; $('m-vol').style.setProperty('--p', $('m-vol').value + '%'); };
  $('m-vol').oninput = () => { vol(); try { localStorage.setItem('kitty-volume', au.volume); } catch {} }; vol();

  Music.step = () => {
    if (an && Music.on) an.getByteFrequencyData(bins);
    const live = an && Music.on; let low = 0;
    for (let k = 0; k < 24; k++) {
      let v = 0;
      if (live) { const a = Math.floor(1 * Math.pow(170, k / 24)), b = Math.max(a + 1, Math.floor(Math.pow(170, (k + 1) / 24))); for (let i = a; i < b; i++) v = Math.max(v, bins[i] / 255); v = Math.min(1, Math.max(0, (v * (.84 + k * .055) - .26) / .74)); }
      Music.bands[k] += (v - Music.bands[k]) * (v > Music.bands[k] ? .5 : .13);
    }
    if (live) low = (bins[1] + bins[2]) / 510;
    avg += (low - avg) * .03; Music.beat += (Math.max(0, Math.min(1, (low - avg) * 4)) - Music.beat) * (low > avg ? .5 : .14);
    drawEq();
  };
  const eq = $('eq'), eg = eq.getContext('2d');
  const drawEq = () => {
    const w = eq.clientWidth, h = eq.clientHeight, q = Math.min(devicePixelRatio || 1, 2); if (!w) return;
    if (eq.width !== Math.round(w * q)) { eq.width = Math.round(w * q); eq.height = Math.round(h * q); }
    eg.setTransform(q, 0, 0, q, 0, 0); eg.clearRect(0, 0, w, h); const s = w / 24;
    for (let k = 0; k < 24; k++) { const v = Math.max(.05, Music.bands[k]), n = Math.max(1, Math.round(v * 8)), c = h / 8; for (let j = 0; j < n; j++) { eg.fillStyle = j > 5 ? '#ff8fb4' : j > 2 ? '#f0c4ff' : '#b56bf5'; eg.fillRect(k * s + 1.5, h - (j + 1) * c + 1.5, s - 3, c - 3); } }
  };
  paint(); time(); requestAnimationFrame(drawEq);
}
