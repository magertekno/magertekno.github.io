{
const { Grid, SETS, cat, word, clamp, ease, hash } = ASCII;
const $ = id => document.getElementById(id);
const hero = $('hero'), canvas = $('ascii'), catBox = $('cat'), say = $('say');
const calm = matchMedia('(prefers-reduced-motion:reduce)'), night = matchMedia('(prefers-color-scheme:dark)');
let g, cells = [], box = {}, hole = null, colors, shift = 0;
let mx = -1e4, my = -1e4, look = 0, lookY = 0, lastMove = 0, pet = 0, boop = -9, start = null, nextBlink = 3, onCat = false;
const pose = { yaw: 0, pitch: 0, roll: 0, open: 1, happy: 0, pupil: .4, gx: 0, gy: 0, mouth: 0, ear: 0, whisk: 0 };
const waves = [], floats = [];
let status = '';

function palette() { if (!g) return; const s = getComputedStyle(hero); colors = ['--ink', '--red', '--eye', '--dim'].map(v => { canvas.style.color = `var(${v})`; return getComputedStyle(canvas).color; }); }
const rel = el => { const a = el.getBoundingClientRect(), b = hero.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
function layout() {
  const set = g?.set, small = innerWidth < 700, size = small ? 7 : innerWidth > 1700 ? 11 : 9;
  g = new Grid(canvas, size); if (set) g.set = set;
  const w = rel($('wm')); box = rel(catBox); hole = rel($('copy'));
  cells = word(g, small ? ['mager', 'tekno'] : ['magertekno'], w);
  cells.forEach(p => { const a = hash(p.c, p.r) * 6.283, d = .5 + hash(p.r, p.c); p.sx = p.c + Math.cos(a) * g.cols * d; p.sy = p.r + Math.sin(a) * g.rows * d; p.lag = p.c / g.cols * .45 + hash(p.c + 9, p.r) * .25; });
  shift = (Math.min(innerHeight, g.h) / 2 - (w.y + w.h / 2)) / g.ch;
  palette();
}

function step(t, dt, awake) {
  const idle = t - lastMove, asleep = idle > 6 && awake, b = t - boop;
  pet = Math.max(0, pet - dt * .35);
  const happy = pet > .35, k = 1 - Math.exp(-dt * 7);
  const to = (n, v, s = k) => { pose[n] += (v - pose[n]) * s; };
  const purr = happy ? Math.sin(t * 55) * .012 : 0;
  to('yaw', asleep ? -.25 + Math.sin(t * .6) * .05 : look * .62 + purr);
  to('pitch', asleep ? .34 + Math.sin(t * 1.4) * .05 : lookY * .5 + (b < .35 ? -.35 : 0));
  to('roll', asleep ? .2 : happy ? Math.sin(t * 2.4) * .16 : -look * .08);
  if (t > nextBlink) nextBlink = t + 2.4 + Math.random() * 3;
  const blink = nextBlink - t < .16;
  to('open', asleep || blink ? 0 : b < .9 ? 1.25 : .9, blink ? .7 : k);
  pose.happy = happy && b > .9 ? 1 : 0;
  to('pupil', b < .9 ? 1.1 : onCat ? .85 : .25);
  to('gx', look); to('gy', -lookY);
  to('mouth', b > .12 && b < .8 ? 1 : 0, .3);
  to('ear', happy ? .7 : b < .5 ? -.2 : asleep ? .35 : Math.max(0, Math.sin(t * 1.3) ** 31) * .8);
  pose.whisk = happy ? 1 : .15;
  if (asleep && Math.random() < dt * .9) floats.push({ t, x: .72, y: -.5, s: 'z', tone: 0 });
  if (happy && Math.random() < dt * 4) floats.push({ t, x: Math.random() * 1.8 - .9, y: -.7, s: ['<3', 'prrr', '<3'][Math.floor(Math.random() * 3)], tone: 1 });
  const s = b < 1.2 ? 'Meong! Hidungnya kena.' : happy ? 'Prrrr. Jangan berhenti.' : asleep ? 'Sedang tidur. Gerakkan kursor atau sentuh untuk membangunkan.' : onCat ? 'Usap kepalanya, atau klik.' : 'Kucingnya memperhatikan kamu.';
  if (awake && s !== status) say.textContent = status = s;
}

function draw(t, age) {
  g.clear();
  const dark = night.matches, still = calm.matches, mc = mx / g.cw, mr = my / g.ch, ratio = g.ch / g.cw;
  // latar: gelombang tipis
  const amp = clamp(age - 1.6);
  for (let i = waves.length; i--;) if (t - waves[i].t > 2.2) waves.splice(i, 1);
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
    let v = Math.sin(c * .05 + t * .5) + Math.sin(r * .13 - t * .35) + Math.sin((c * .6 + r * 1.7) * .045 + t * .3);
    v = (v - 1.05) * .22 * amp;
    for (const w of waves) { const q = Math.hypot(c - w.c, (r - w.r) * ratio), a = t - w.t; v += Math.max(0, 1 - Math.abs(q - a * 75) / 6) * (1 - a / 2.2) * .9; }
    if (v <= .06) continue;
    const X = c * g.cw, Y = r * g.ch;
    if (X > hole.x - 24 && X < hole.x + hole.w + 24 && Y > hole.y - 18 && Y < hole.y + hole.h + 18) continue;
    g.ink(c, r, Math.min(v, .7), 3);
  }
  // kucing
  const size = Math.min(box.w, box.h * 1.04);
  cat(g, box.x + box.w / 2, box.y + box.h / 2, size, pose, dark, still ? 1 : clamp((age - 1.7) / 1.1), t);
  for (let i = floats.length; i--;) {
    const f = floats[i], a = (t - f.t) / 2.2; if (a > 1) { floats.splice(i, 1); continue; }
    g.text((box.x + box.w / 2 + (f.x + Math.sin(a * 5 + f.x * 9) * .08 + (f.s === 'z' ? a * .4 : 0)) * size / 2.75) / g.cw, (box.y + box.h / 2 + (f.y - a * .8) * size / 2.75) / g.ch, f.s === 'z' && a > .4 ? 'Z' : f.s, f.tone);
  }
  // wordmark
  const rise = still ? 1 : ease((age - 1.45) / .8), dense = g.set.length - 1;
  for (const p of cells) {
    const f = still ? 1 : ease((age - p.lag) / .75);
    if (f <= 0) continue;
    let c = p.sx + (p.c - p.sx) * f, r = p.sy + (p.r + shift * (1 - rise) - p.sy) * f;
    const dx = c - mc, dy = (r - mr) * ratio, q = Math.hypot(dx, dy);
    let hot = false;
    if (f === 1 && q < 13) { const push = (1 - q / 13) ** 2 * 9; c += dx / (q || 1) * push; r += dy / (q || 1) * push / ratio; hot = true; }
    const shine = Math.abs(((c + r * 1.2 - t * 42) % 260 + 260) % 260) < 9;
    const ch = f < .97 || hot ? g.set[2 + Math.floor(hash(p.c + Math.floor(t * 18), p.r) * (dense - 1))]
      : g.set[Math.max(2, Math.round(dense * Math.min(1, p.a * (shine ? .6 : .88 + .12 * hash(p.c, p.r)))))];
    g.put(Math.round(c), Math.round(r), ch, f < .97 || hot || shine ? 1 : 0);
  }
  g.flush(colors);
}

let last = 0, seen = true, raf = 0;
function frame(ms) {
  raf = 0;
  if (!g || !seen || document.hidden) return;
  if (ms - last >= 30) {
    const t = ms / 1000, dt = Math.min((ms - last) / 1000, .1); last = ms;
    if (start === null) { start = t; lastMove = t + 3; }
    const age = t - start;
    step(t, dt, age > 2.8); draw(t, age);
  }
  kick();
}
function kick() { if (!raf && !calm.matches) raf = requestAnimationFrame(frame); }
function once() { if (g && calm.matches) { start ??= 0; pose.open = .9; pose.pupil = .4; draw(0, 99); } }

function aim(e) {
  const b = hero.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; lastMove = performance.now() / 1000;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  look = clamp((mx - cx) / (innerWidth * .42), -1, 1); lookY = clamp((my - cy) / (innerHeight * .5), -1, 1);
  const was = onCat; onCat = Math.hypot(mx - cx, my - cy) < Math.min(box.w, box.h) * .45;
  if (was && onCat) pet = Math.min(1, pet + Math.hypot(e.movementX || 0, e.movementY || 0) * .0016);
}
function touch(x, y) {
  if (!g) return;
  boop = lastMove = performance.now() / 1000;
  waves.push({ t: boop, c: x / g.cw, r: y / g.ch });
  if (calm.matches) { say.textContent = 'Meong!'; }
}
addEventListener('pointermove', e => g && aim(e), { passive: true });
document.addEventListener('pointerleave', () => { mx = my = -1e4; onCat = false; });
hero.addEventListener('pointerdown', e => { if (!g) return; aim(e); if (start !== null && performance.now() / 1000 - start < 2.4) start = performance.now() / 1000 - 2.8; if (!e.target.closest('a,.sets')) waves.push({ t: performance.now() / 1000, c: mx / g.cw, r: my / g.ch }); });
hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { mx = my = -1e4; } });
catBox.addEventListener('click', () => touch(box.x + box.w / 2, box.y + box.h / 2));
$('sets').append(...Object.keys(SETS).map((n, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === 0);
  b.onclick = () => { g.set = SETS[n]; [...$('sets').children].forEach(x => x.setAttribute('aria-pressed', x === b)); once(); };
  return b;
}));
new IntersectionObserver(e => { seen = e[0].isIntersecting; kick(); }).observe(hero);
document.addEventListener('visibilitychange', kick);
night.addEventListener('change', () => { palette(); once(); });
calm.addEventListener('change', () => { once(); kick(); });
const fonts = Promise.all([document.fonts.load('800 100px Gabarito', 'magertekno'), document.fonts.load('700 11px "Roboto Mono"', 'M')]);
Promise.race([fonts, new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => {
  layout(); once(); kick();
  let w = hero.clientWidth, h = hero.clientHeight;
  new ResizeObserver(() => { if (hero.clientWidth !== w || Math.abs(hero.clientHeight - h) > 2) { w = hero.clientWidth; h = hero.clientHeight; layout(); once(); } }).observe(hero);
  fonts.then(() => { layout(); once(); }).catch(() => {});
});

// ---- Tiga panel kecil ----
const minis = {
  solusi(g, t) {
    const front = ((t * .16) % 1.5 - .2) * g.cols;
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
      const edge = front + Math.sin(r * .7) * 2;
      if (c < edge) { if (r % 3 === 1) g.put(c, r, (c - Math.floor(t * 14) + r * 5) % 12 === 0 ? '>' : '=', 0); }
      else if (c < edge + 2) g.put(c, r, '|', 1);
      else if (hash(c, r) > .35) g.put(c, r, '/\\?%#x&~{}'[Math.floor(hash(c + Math.floor(t * 5 + hash(r, c) * 9), r) * 10)], 2);
    }
  },
  inovasi(g, t) {
    const z = new Float32Array(g.cols * g.rows), A = t * .7, B = t * .4, K = Math.min(g.w, g.h * 1.25) * .25;
    const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
    for (let j = 0; j < 6.283; j += .09) for (let i = 0; i < 6.283; i += .03) {
      const ci = Math.cos(i), si = Math.sin(i), cj = Math.cos(j), sj = Math.sin(j), h = 1 + .45 * cj;
      const x = h * ci, y = h * si, w = .45 * sj, y1 = y * cA - w * sA, z1 = y * sA + w * cA, x2 = x * cB - y1 * sB, y2 = x * sB + y1 * cB, q = 1 / (z1 + 4);
      const c = Math.floor((g.w / 2 + x2 * K * 4 * q) / g.cw), r = Math.floor((g.h / 2 + y2 * K * 4 * q) / g.ch), o = r * g.cols + c;
      if (c < 0 || r < 0 || c >= g.cols || r >= g.rows || q <= z[o]) continue;
      z[o] = q;
      const ny = cj * si * cA - sj * sA, nz = cj * si * sA + sj * cA, L = (-ny - nz) * .7;
      g.ink(c, r, .9 - clamp(L) * .6, L > .55 ? 1 : 0);
    }
  },
  kreativitas(g, t) {
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
      const x = c * g.cw / 60, y = r * g.ch / 60, a = x - 2.6 - Math.sin(t * .5), b = y - 1.8 + Math.cos(t * .4) * .6;
      const v = Math.sin(Math.hypot(a, b) * 3.2 - t * 1.6) + Math.sin(x * 1.5 + Math.sin(y * 1.8 + t)) * .8;
      if (v > 0) g.ink(c, r, v / 1.7, v > 1.15 ? 1 : v > .6 ? 0 : 2);
    }
  }
};
fonts.catch(() => {}).then(() => document.querySelectorAll('canvas[data-mini]').forEach(cv => {
  const fn = minis[cv.dataset.mini], col = cv.dataset.colors.split(' ');
  let gr = new Grid(cv, 12), on = false, prev = 0, id = 0;
  const paint = t => { gr.clear(); fn(gr, t); gr.flush(col); };
  const run = ms => { id = 0; if (!on) return; if (ms - prev > 45) { prev = ms; paint(ms / 1000); } if (!calm.matches) id = requestAnimationFrame(run); };
  new ResizeObserver(() => { gr.resize(); paint(3.4); }).observe(cv);
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on && !id && !calm.matches) id = requestAnimationFrame(run); }).observe(cv);
}));
}
