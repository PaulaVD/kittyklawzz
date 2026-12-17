// One night, from 10:00 PM to 3:45 AM. Scrolling is time: every [data-t] marks an hour (25 = 1 AM).
const START = 22, END = 27.75;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
let marks = [], hour = START, progress = 0, VW = 0, VH = 0, dpr = 1, lite = 2;
const readScroll = () => {
  const max = Math.max(1, document.documentElement.scrollHeight - VH), y = clamp(scrollY, 0, max);
  progress = y / max;
  let i = 1; while (i < marks.length - 1 && y > marks[i].y) i++;
  const a = marks[i - 1], b = marks[i];
  hour = mix(a.t, b.t, clamp((y - a.y) / Math.max(1, b.y - a.y)));
};
const measure = () => {
  VW = innerWidth; VH = innerHeight; dpr = lite > 2 ? 1 : Math.min(devicePixelRatio || 1, 2);
  const max = Math.max(1, document.documentElement.scrollHeight - VH), all = [...document.querySelectorAll('[data-t]')];
  marks = all.map((e, i) => ({t: +e.dataset.t, y: i === 0 ? 0 : i === all.length - 1 ? max : clamp(e.getBoundingClientRect().top + scrollY - VH * .45, 0, max)}));
  const c = document.getElementById('city'); c.width = VW * dpr; c.height = VH * dpr;
  const s = document.getElementById('sky'), q = Math.min(.6, 900 / VW); s.width = Math.max(2, VW * q); s.height = Math.max(2, VH * q);
  buildCity(); readScroll();
};

// ---------- Sky: clouds and moon in a shader ----------
const SKY = `precision highp float;varying vec2 v;uniform vec2 res,moon;uniform float now,t,rad,par,dim,beat;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
vec3 tri(vec3 a,vec3 b,vec3 c,float x){return x<.5?mix(a,b,x*2.):mix(b,c,x*2.-1.);}
void main(){
 vec2 a=vec2(res.x/res.y,1.),p=v*a;
 vec3 top=tri(vec3(.12,.05,.27),vec3(.035,.014,.10),vec3(.10,.045,.25),t),low=tri(vec3(.42,.15,.66),vec3(.18,.065,.37),vec3(.72,.28,.62),t);
 vec3 c=mix(low,top,smoothstep(0.,.78,v.y));
 vec2 m=moon*a;float d=length(p-m);
 c+=vec3(.55,.28,.85)*exp(-d*3.4/(.5+rad*4.))*.42;
 vec2 q=(p-m)/rad;float disc=smoothstep(1.,.97,length(q));
 float cr=fb(q*2.1+3.)*.6+fb(q*5.+9.)*.3;vec3 mc=mix(vec3(1.,.90,1.),vec3(.78,.48,.95),smoothstep(.36,.62,cr));mc*=.80+.20*sqrt(max(0.,1.-dot(q,q)));
 c=mix(c,mc,disc*dim);c+=vec3(.6,.25,.9)*exp(-max(0.,d-rad)*9.)*beat*.22;
 vec2 s=vec2(p.x*1.25+now*.006+par*.10,v.y*2.5);float w=fb(s+fb(s*1.6+now*.004)*.85);
 float body=smoothstep(.47,.60,w+(.48-abs(v.y-.52))*.16);float tone=floor(smoothstep(.46,.82,w)*3.+.5)/3.;
 vec3 cloud=mix(mix(top,low,.38),mix(low,vec3(.86,.55,1.),.30),tone*(.45+.75*exp(-d*1.7)));
 c=mix(c,cloud,body*.72);
 gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)*.012,1.);}`;
const skyGL = makeGL(document.getElementById('sky'), SKY, {alpha: false});
const drawSky = now => {
  if (!skyGL) return; const {gl, u} = skyGL, cv = gl.canvas, t = (hour - START) / (END - START), wide = VW > 860;
  gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u('res'), cv.width, cv.height);
  gl.uniform2f(u('moon'), mix(.5, wide ? .74 : .76, t), mix(.93, wide ? .70 : .505, ease(t)));
  gl.uniform1f(u('rad'), mix(.07, wide ? .15 : .075, ease(t))); gl.uniform1f(u('now'), now / 1000); gl.uniform1f(u('t'), t);
  gl.uniform1f(u('beat'), Motion.on ? Music.beat : 0);
  gl.uniform1f(u('dim'), mix(.34, 1, Math.max(clamp(1 - progress * 9), clamp((progress - .9) * 11))));  // the moon steps back behind the text gl.uniform1f(u('par'), Look.x * .2);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};

// ---------- City: every window has a time when it goes dark. One never does. ----------
const city = document.getElementById('city').getContext('2d'), mine = document.getElementById('mine');
let layers = [], stars = [], comet = null, nextComet = 4000, home = null;
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296);
const buildCity = () => {
  const r = rng(20261217), H = clamp(VH * .42, 230, 420), pad = 60, W = VW + pad * 2;
  stars = Array.from({length: Math.round(VW * VH / 7000)}, () => ({x: r() * VW, y: r() * VH * .8, s: .6 + r() * 1.3, p: r() * 7, d: r()}));
  layers = [['#42187a', .95, .34, .25, 0], ['#26104a', .74, .30, .6, .30], ['#0d0420', .52, .34, 1, .42]].map(([fill, base, vary, depth, win], L) => {
    const b = []; let x = -10;
    while (x < W) {
      const w = (L === 2 ? 58 : 38) * (.75 + r() * .8), h = H * (base - vary * r()), roof = Math.floor(r() * 4), wins = [];
      if (win) { const cw = L === 2 ? 8 : 5, ch = L === 2 ? 11 : 7, gx = L === 2 ? 17 : 11, gy = L === 2 ? 22 : 15, cols = Math.floor((w - 12) / gx);
        for (let i = 0; i < cols; i++) for (let y = 18; y < h - 10; y += gy) if (r() < win) wins.push({x: (w - cols * gx) / 2 + i * gx + (gx - cw) / 2, y, w: cw, h: ch, off: START + .15 + Math.pow(r(), .8) * 5.35, c: r()}); }
      b.push({x, w, h, roof, wins}); x += w + (L === 2 ? r() * 10 : 1);
    }
    const c = document.createElement('canvas'); c.width = W * dpr; c.height = (H + 60) * dpr;
    return {fill, depth, b, c, g: c.getContext('2d'), L, at: -1, H, pad};
  });
  // Kitty's window: in the front row, a little right of the middle
  const want = pad + VW * (VW > 860 ? .60 : .52), f = layers[2].b, o = f.reduce((a, b) => Math.abs(b.x + b.w / 2 - want) < Math.abs(a.x + a.w / 2 - want) ? b : a);
  o.h = H * .60; o.w = Math.max(o.w, 70); o.roof = 1; o.wins = o.wins.filter(w => w.y > 78 && w.y < o.h - 10);
  home = {b: o, x: o.x + o.w / 2, y: 30, w: 34, h: 34};
};
const paintLayer = l => {
  const {g, b, H} = l; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW + 200, H + 60);
  for (const o of b) {
    const top = H + 60 - o.h; g.fillStyle = l.fill; g.fillRect(o.x, top, o.w, o.h);
    if (o.roof === 1) g.fillRect(o.x + o.w * .12, top - 8, o.w * .3, 8);
    if (o.roof === 2) { g.fillRect(o.x + o.w * .5 - 1, top - 30, 2.5, 30); g.fillRect(o.x + o.w * .34, top - 7, o.w * .34, 7); }
    if (o.roof === 3) { g.beginPath(); g.moveTo(o.x, top + 1); g.lineTo(o.x + o.w * .5, top - 14); g.lineTo(o.x + o.w, top + 1); g.fill(); }
    for (const w of o.wins) { g.fillStyle = hour < w.off ? (w.c < .16 ? '#ffd9a8' : w.c < .6 ? '#f0b4ff' : '#c98bff') : l.L === 2 ? '#1b0b38' : '#321560'; g.fillRect(o.x + w.x, top + w.y, w.w, w.h); }
  }
  if (l.L === 2) {
    const x = home.x - home.w / 2, y = H + 60 - home.b.h + home.y;
    const a = g.createRadialGradient(home.x, y + 17, 4, home.x, y + 17, 92); a.addColorStop(0, '#d76bffb8'); a.addColorStop(.45, '#a03cf04d'); a.addColorStop(1, '#a03cf000'); g.fillStyle = a; g.fillRect(home.x - 92, y - 75, 184, 184);
    g.fillStyle = '#ffe3fb'; g.fillRect(x, y, home.w, home.h);
    g.fillStyle = '#1a0730'; g.beginPath(); g.ellipse(home.x, y + 31, 12, 9, 0, Math.PI, 0); g.fill(); g.beginPath(); g.arc(home.x, y + 17, 7, 0, 7); g.fill();      // someone still playing
    g.beginPath(); g.moveTo(home.x - 8, y + 16); g.lineTo(home.x - 8, y + 5); g.lineTo(home.x - 1, y + 11); g.lineTo(home.x + 1, y + 11); g.lineTo(home.x + 8, y + 5); g.lineTo(home.x + 8, y + 16); g.fill();
    g.fillStyle = l.fill; g.fillRect(home.x - 1, y, 2, 4); g.strokeStyle = '#a34df0'; g.lineWidth = 2; g.strokeRect(x, y, home.w, home.h);
  }
};
const drawCity = now => {
  const g = city, t = (hour - START) / (END - START), up = Math.max(1 - progress * 5, clamp((progress - .84) / .16)), rise = mix(.46, 1, ease(clamp(up)) * (progress > .5 ? 1 : .35));
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW, VH);
  for (const s of stars) { g.globalAlpha = (.35 + .65 * s.d) * (.55 + .45 * Math.sin(now / 900 + s.p)) * (1 - s.y / VH * .7); g.fillStyle = '#fbeaff'; const x = s.x - Look.x * 5 * s.d; g.fillRect(x, s.y, s.s, s.s); if (s.s > 1.75) { g.fillRect(x - 2.5, s.y + .5, s.s + 5, .7); g.fillRect(x + .5, s.y - 2.5, .7, s.s + 5); } }
  if (Motion.on) {
    if (!comet && now > nextComet) comet = {x: VW * (.35 + Math.random() * .6), y: VH * Math.random() * .25, t0: now};
    if (comet) { const k = (now - comet.t0) / 800; if (k > 1) { comet = null; nextComet = now + 5000 + Math.random() * 7000; } else { const x = comet.x - k * 340, y = comet.y + k * 150, l = g.createLinearGradient(x, y, x + 110, y - 48); l.addColorStop(0, '#fff'); l.addColorStop(1, '#fff0'); g.globalAlpha = Math.sin(k * Math.PI); g.strokeStyle = l; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 110, y - 48); g.stroke(); } }
  }
  g.globalAlpha = 1;
  const step = Math.floor(hour * 30);
  for (const l of layers) {
    if (l.at !== step) { l.at = step; paintLayer(l); }
    const x = -l.pad - Look.x * 22 * l.depth, y = VH - l.H * rise - 60 - Look.y * 5 * l.depth + (1 - rise) * 30 * l.depth;
    if (l.L === 0 && Motion.on && Music.bands[2] + Music.bands[9] > .02) {   // the far buildings are the equalizer
      g.fillStyle = l.fill; const N = l.b.length;
      l.b.forEach((o, i) => { const h = o.h * (1 + .6 * Music.bands[Math.min(23, Math.floor(i / N * 24))]); g.fillRect(x + o.x, y + l.H + 60 - h, o.w + .5, h + 60); });
    } else g.drawImage(l.c, x, y, l.c.width / dpr, l.c.height / dpr);
    if (l.L < 2) { const f = g.createLinearGradient(0, VH - l.H * rise * .7, 0, VH); f.addColorStop(0, '#8a3fd000'); f.addColorStop(1, t > .8 ? '#c85fc055' : '#7a33c455'); g.fillStyle = f; g.fillRect(0, VH - l.H * rise * .7, VW, l.H); }
    else { mine.style.left = x + home.x + 'px'; mine.style.top = y + l.H + 60 - home.b.h + home.y - 14 + 'px'; }
  }
  mine.classList.toggle('on', progress > .97);
};

// ---------- The cat: walks with the scroll, sits when you stop, sleeps if you wait ----------
const pet = document.getElementById('pet'), pc = pet.querySelector('canvas'), cg = pc.getContext('2d'), clock = document.getElementById('clock');
const cat = {x: 20, v: 0, dir: 1, ph: 0, sit: 1, sleep: 0, still: 0, hop: 0, vy: 0, love: 0, bits: [], blink: 0};
const POSE = { // hip, shoulder, head, back foot, front foot, body width
  walk: [-15, -22, 12, -23, 24, -35, -15, 0, 13, 0, 15], sit: [-9, -11, 5, -25, 10, -42, -5, 0, 9, 0, 17], sleep: [-9, -9, 9, -9, 20, -11, -4, 0, 14, 0, 19]};
const leg = (g, x1, y1, x2, y2, bend) => { const d = Math.hypot(x2 - x1, y2 - y1), L = Math.max(d / 2 + .1, 12.5), k = Math.sqrt(Math.max(0, L * L - d * d / 4)) * bend, mx = (x1 + x2) / 2 - (y2 - y1) / (d || 1) * k, my = (y1 + y2) / 2 + (x2 - x1) / (d || 1) * k; g.beginPath(); g.moveTo(x1, y1); g.lineTo(mx, my); g.lineTo(x2, y2); g.lineTo(x2 + 2.5, y2); g.stroke(); };
const drawCat = now => {
  const g = cg, q = dpr; if (pc.width !== 120 * q) { pc.width = 120 * q; pc.height = 112 * q; }
  const s = ease(cat.sit), z = ease(cat.sleep), P = POSE.walk.map((a, i) => mix(mix(a, POSE.sit[i], s), POSE.sleep[i], z)), [hx, hy, sx, sy, kx, ky, bx, , fx, , bw] = P;
  const go = (1 - s) * (1 - z), br = Math.sin(now / (z > .5 ? 900 : 520)) * .7 * (1 - go), bob = Math.abs(Math.sin(cat.ph)) * 1.8 * go, nod = Motion.on ? Music.beat * 4.5 * (1 - z) : 0;
  g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, 120, 112);
  for (const b of cat.bits) { const k = (now - b.t) / 1300; if (k > 1) continue; g.globalAlpha = 1 - k; g.fillStyle = b.z ? '#dcb0ff' : '#ff8fb4'; g.font = `700 ${b.s}px "Chakra Petch",sans-serif`; g.fillText(b.z ? 'z' : '♥', 60 + b.x + Math.sin(k * 5 + b.x) * 5, 58 - k * 34); } g.globalAlpha = 1; cat.bits = cat.bits.filter(b => now - b.t < 1300);
  g.translate(60, 110 - cat.hop); g.scale(cat.dir * 1.02, 1.02); g.lineCap = g.lineJoin = 'round';
  const step = (o) => { const a = cat.ph + o; return [Math.cos(a) * 9 * go, -Math.max(0, Math.sin(a)) * 6 * go]; };
  const body = grow => {
    const col = grow ? '#dcb0ff' : '#0d0420', w = grow * 2; g.strokeStyle = g.fillStyle = col;
    const wag = Math.sin(now / (go > .5 ? 260 : 700)) * (1 - z), tl = go;                      // tail
    g.lineWidth = 4.6 + w; g.beginPath(); g.moveTo(hx - 4, hy - 1); g.bezierCurveTo(hx - 16, hy + mix(8, 2, tl) + z * 6, hx - 19 - wag * 2, mix(-1, hy - 14, tl), mix(hx - 18 + wag * 6, hx - 14 + wag * 5, tl) + z * 30, mix(-4 - Math.max(0, wag) * 7, hy - 25, tl) * (1 - z) - 2 * z); g.stroke();
    g.lineWidth = 5 + w; for (const o of [Math.PI, 0]) { const [a, b] = step(o); leg(g, hx + 1, hy + 2, bx + a, b - 2.5, -1); const [c, d] = step(o + Math.PI * .55); leg(g, sx, sy + 3, fx + c - (o ? 3 * s : 0), d - 2.5, .35); }
    g.lineWidth = bw + w; g.beginPath(); g.moveTo(hx, hy - bob); g.quadraticCurveTo((hx + sx) / 2, (hy + sy) / 2 - 1 - br - bob, sx, sy - bob); g.stroke();
    if (s + z > .1) { g.beginPath(); g.arc(hx + 1, -8, (8.5 + grow) * Math.max(s, z), 0, 7); g.fill(); }
    g.lineWidth = 9 + w; g.beginPath(); g.moveTo(sx, sy - bob); g.lineTo(kx, ky - bob); g.stroke();
    const lx = clamp((mouse.x - cat.x - 60) / 300, -1, 1) * cat.dir * 1.6 * (1 - z), X = kx + lx, Y = ky - bob + br * .5 + nod; // head
    g.beginPath(); g.ellipse(X, Y, 10 + grow, 8.8 + grow, 0, 0, 7); g.fill(); g.lineWidth = 2 + w; g.beginPath();
    g.moveTo(X - 8, Y - 3); g.lineTo(X - 8, Y - 14); g.lineTo(X - 1, Y - 8); g.lineTo(X + 2, Y - 8); g.lineTo(X + 8.5, Y - 13.500); g.lineTo(X + 8.500, Y - 3); g.closePath(); g.fill(); g.stroke();
    if (!grow) { g.strokeStyle = '#fff'; g.fillStyle = '#f3d9ff'; g.lineWidth = 1.5; const shut = z > .5 || now % 4300 < 130;
      for (const ex of [X - 1.5, X + 5.5]) { g.beginPath(); if (cat.love > now) { g.moveTo(ex - 2, Y - 3); g.lineTo(ex + 2, Y + 1); g.moveTo(ex + 2, Y - 3); g.lineTo(ex - 2, Y + 1); g.stroke(); } else if (shut) { g.arc(ex, Y - 1.5, 2, .2, Math.PI - .2); g.stroke(); } else { g.ellipse(ex, Y - 1, 1.8, 2.5, 0, 0, 7); g.fill(); } } }
  };
  body(1); body(0);
};
const mouse = {x: 0}; addEventListener('pointermove', e => { mouse.x = e.clientX; }, {passive: true});
pet.querySelector('button').onclick = () => { const now = performance.now(); cat.love = now + 1500; cat.still = 1; cat.sleep *= .2; if (Motion.on && cat.hop === 0) cat.vy = 210; for (let i = 0; i < 5; i++) cat.bits.push({t: now + i * 90, x: (Math.random() - .5) * 44, s: 13 + Math.random() * 9}); if (!Motion.on) requestAnimationFrame(frameStill); };
const moveCat = (now, dt) => {
  const goal = 2 + progress * Math.max(0, VW - 124), d = goal - cat.x, top = Math.max(260, Math.abs(d) * 4), v = clamp(d * 7, -top, top);
  cat.v += (v - cat.v) * Math.min(1, dt * 10); const dx = cat.v * dt; cat.x += dx; cat.ph += Math.abs(dx) * .105;
  const moving = Math.abs(d) > 3; if (moving && Math.abs(cat.v) > 14) cat.dir = cat.v < 0 ? -1 : 1;
  cat.still = moving ? 0 : cat.still + dt;
  cat.sit += ((cat.still > .35 ? 1 : 0) - cat.sit) * Math.min(1, dt * 8); cat.sleep += ((cat.still > 11 && !Music.on ? 1 : 0) - cat.sleep) * Math.min(1, dt * 4);
  if (cat.hop > 0 || cat.vy > 0) { cat.vy -= 900 * dt; cat.hop = Math.max(0, cat.hop + cat.vy * dt); if (cat.hop === 0) cat.vy = 0; }
  if (cat.sleep > .9 && now - cat.blink > 1500) { cat.blink = now; cat.bits.push({t: now, z: 1, x: cat.dir * 24, s: 15}); }
};
const place = () => {
  pet.style.transform = `translateX(${cat.x.toFixed(1)}px)`;
  const m = Math.round(hour * 60), h = Math.floor(m / 60) % 24, txt = `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  if (clock.textContent !== txt) clock.textContent = txt;
};

// ---------- One loop for everything ----------
let last = 0, n = 0, raf = 0, slow = .016;
const frame = now => {
  raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; n++;
  slow = slow * .97 + dt * .03; if (n === 120 && slow > .03) { lite = 4; measure(); }   // older phones get a lighter night
  Music.step(); stepLook(now); readScroll(); if (n % lite === 0) drawSky(now); drawCity(now); moveCat(now, dt); place(); drawCat(now);
  for (const l of Living) if (l.seen) l.draw(now);
};
const frameStill = () => { const now = 4000; Look.x = Look.y = 0; readScroll(); drawSky(now); drawCity(now); cat.x = 2 + progress * Math.max(0, VW - 124); cat.sit = 1; cat.sleep = 0; cat.hop = 0; place(); drawCat(performance.now()); for (const l of Living) l.draw(now); };
Motion.hear.push(on => { cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } else frameStill(); });
addEventListener('scroll', () => { if (!Motion.on) requestAnimationFrame(frameStill); }, {passive: true});
new ResizeObserver(() => { measure(); if (!Motion.on) frameStill(); }).observe(document.body);
addEventListener('resize', () => { measure(); if (!Motion.on) frameStill(); });
measure(); applyMotion();
