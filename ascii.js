// Mesin ASCII Magertekno: kisi karakter + kepala kucing 3D (signed distance field).
const ASCII = (() => {
  const SETS = { Klasik: ' .:-=+*#%@', Biner: ' .:;i1100', Mager: " .'regaMM" };
  const FONT = '"Roboto Mono",ui-monospace,Menlo,Consolas,monospace';
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const ease = t => 1 - (1 - clamp(t)) ** 3;
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  class Grid {
    constructor(canvas, size, dpr = Math.min(devicePixelRatio || 1, 2)) {
      Object.assign(this, { canvas, size, dpr, ctx: canvas.getContext('2d'), set: SETS.Klasik });
      this.resize();
    }
    resize() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight, x = this.ctx;
      this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
      x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      x.font = `700 ${this.size}px ${FONT}`; x.textBaseline = 'top';
      this.w = w; this.h = h;
      this.cw = x.measureText('M'.repeat(50)).width / 50; this.ch = Math.round(this.size * .98);
      this.cols = Math.ceil(w / this.cw); this.rows = Math.ceil(h / this.ch);
      this.chars = new Array(this.cols * this.rows); this.tone = new Uint8Array(this.cols * this.rows);
      this.clear();
    }
    clear() { this.chars.fill(' '); this.tone.fill(0); }
    put(c, r, ch, tone = 0) {
      if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return;
      const i = r * this.cols + c; this.chars[i] = ch; this.tone[i] = tone;
    }
    ink(c, r, d, tone = 0) { const s = this.set; this.put(c, r, s[Math.round(clamp(d) * (s.length - 1))], tone); }
    text(c, r, s, tone = 0) { for (let i = 0; i < s.length; i++) this.put(Math.round(c) + i, Math.round(r), s[i], tone); }
    flush(colors) {
      const x = this.ctx; x.clearRect(0, 0, this.w, this.h);
      colors.forEach((col, t) => {
        x.fillStyle = col;
        for (let r = 0; r < this.rows; r++) {
          let s = '', any = false;
          for (let c = 0, i = r * this.cols; c < this.cols; c++, i++) {
            if (this.tone[i] === t && this.chars[i] !== ' ') { s += this.chars[i]; any = true; } else s += ' ';
          }
          if (any) x.fillText(s, 0, r * this.ch);
        }
      });
    }
  }

  // ---- Kucing ----
  const len = Math.hypot;
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  let earTilt = 0;
  function ear(x, y, z) {
    const ax = .6, ay = .5, bx = .24 + earTilt * .22, by = .82 - earTilt * .16;
    const px = x - ax, py = y - ay, t = clamp((px * bx + py * by) / (bx * bx + by * by));
    return (len(px - bx * t, py - by * t, (z + .05) * 1.5) - (.4 - .35 * t)) * .7;
  }
  function sdf(X, y, z) {
    const x = Math.abs(X);
    let d = (len(x / 1.1, y / .92, z / .9) - 1) * .88;
    d = smin(d, len(x - .5, y + .3, z - .3) - .5, .3);
    d = smin(d, ear(x, y, z), .16);
    d = smin(d, len(x - .16, y + .36, z - .84) - .22, .1);
    d = Math.min(d, len(x / 1.35, y + .19, z - 1.04) - .085);
    return d;
  }
  const seg = (x, y, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    return len(x - ax - dx * t, y - ay - dy * t);
  };
  // pose: yaw pitch roll open happy pupil gx gy mouth ear; box dalam piksel
  function cat(g, cx, cy, size, pose, dark, reveal = 1, time = 0) {
    const S = size / 2.75, { cw, ch } = g;
    earTilt = pose.ear || 0;
    const [sy, cyw, sp, cp, sr, cr] = [Math.sin(pose.yaw), Math.cos(pose.yaw), Math.sin(pose.pitch), Math.cos(pose.pitch), Math.sin(pose.roll || 0), Math.cos(pose.roll || 0)];
    const m = [cr * cyw, cr * sy * sp - sr * cp, cr * sy * cp + sr * sp, sr * cyw, sr * sy * sp + cr * cp, sr * sy * cp - cr * sp, -sy, cyw * sp, cyw * cp];
    const back = (x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
    const fwd = (x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
    const d0 = back(0, 0, -1), L = back(-.5, .62, .6), V = back(0, 0, 1);
    const r0 = Math.floor((cy - 1.4 * S) / ch), r1 = Math.ceil((cy + 1.3 * S) / ch);
    const c0 = Math.floor((cx - 1.5 * S) / cw), c1 = Math.ceil((cx + 1.5 * S) / cw);
    for (let r = r0; r <= r1; r++) {
      const wy = -((r + .5) * ch - cy) / S + .16;
      const row = (r - r0) / (r1 - r0);
      for (let c = c0; c <= c1; c++) {
        const wx = ((c + .5) * cw - cx) / S;
        if (wx * wx + wy * wy > 2.9) continue;
        if (row > reveal * 1.15 - hash(c, r) * .15) continue;
        const o = back(wx, wy, 1.9);
        let t = 0, d = 1, i = 0;
        for (; i < 34 && t < 3.6; i++) { d = sdf(o[0] + d0[0] * t, o[1] + d0[1] * t, o[2] + d0[2] * t); if (d < .012) break; t += d; }
        if (d > .03) continue;
        const X = o[0] + d0[0] * t, Y = o[1] + d0[1] * t, Z = o[2] + d0[2] * t, e = .02;
        let nx = sdf(X + e, Y, Z) - sdf(X - e, Y, Z), ny = sdf(X, Y + e, Z) - sdf(X, Y - e, Z), nz = sdf(X, Y, Z + e) - sdf(X, Y, Z - e);
        const nl = len(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const lit = clamp(nx * L[0] + ny * L[1] + nz * L[2]), rim = 1 - clamp(nx * V[0] + ny * V[1] + nz * V[2]);
        let ink = dark ? .32 + .5 * lit : .74 - .42 * lit, tone = 0;
        if (rim > .62) ink = Math.max(ink, dark ? .62 : .9);
        const ax = Math.abs(X);
        if (Z > 0 || Y > .75) {
          // telinga dalam
          if (Y > .62 && Z > -.2) {
            const ex = .24 + earTilt * .22, ey = .82 - earTilt * .16, k = clamp(((ax - .6) * ex + (Y - .5) * ey) / (ex * ex + ey * ey));
            if (Z > .02 && Math.abs(ax - .6 - ex * k) < (.4 - .35 * k) * .5 && k < .85) { tone = 1; ink = .6; }
          }
          if (Z > .35) {
            // tanda M di dahi
            const M = Math.min(seg(ax, Y, .27, .34, .23, .66), seg(ax, Y, .23, .66, 0, .44));
            if (M < .058) { tone = 1; ink = 1; }
            // belang pipi
            if (ax > .72 && Math.abs(Math.sin((Y + ax * .3) * 11)) > .86 && Y < .25 && Y > -.5) ink = dark ? .12 : .95;
            // mata
            const ex = (ax - .42) / .235, ey = (Y - .06) / .22, q = ex * ex;
            if (pose.open > .22 && !(pose.happy > .5)) {
              const v = q + (ey / pose.open) ** 2;
              if (v < 1.35) { ink = dark ? 0 : 1; tone = 0; }
              if (v < 1) {
                const sx = X < 0 ? -1 : 1, px = (X - sx * .42 - pose.gx * .07) / (.05 + .1 * pose.pupil), py = (Y - .06 - pose.gy * .06) / .17;
                const pup = px * px + py * py < 1;
                tone = 2; ink = dark ? (pup ? 0 : 1) : (pup ? 1 : .1);
                if (!dark && pup) tone = 0;
                const gl = len(X - sx * .42 + .07, Y - .15); if (gl < .045) { ink = dark ? 1 : 0; tone = 0; }
              }
            } else if (q < 1.1) {
              const arc = pose.happy > .5 ? .05 - q * .13 : -.06 + q * .11;
              if (Math.abs(Y - .04 - arc) < .04) { tone = dark ? 2 : 0; ink = 1; } else if (Math.abs(Y - .04 - arc) < .1) ink = dark ? .08 : .2;
            }
            // hidung dan mulut
            if (len(X / 1.35, Y + .19, Z - 1.04) < .11) { tone = 1; ink = 1; }
            else if (pose.mouth > .1 && (X / .15) ** 2 + ((Y + .5) / (.17 * pose.mouth)) ** 2 < 1) { tone = 1; ink = Y < -.5 ? .6 : 1; }
            else if ((ax < .028 && Y < -.22 && Y > -.4) || (ax < .3 && Math.abs(Y + .47 - (ax - .15) ** 2 * 3.2) < .032)) { ink = dark ? 0 : 1; tone = 0; }
          }
        }
        if (reveal < 1 && row > reveal - .1) { g.put(c, r, g.set[1 + Math.floor(hash(c + time, r) * (g.set.length - 1))], 1); continue; }
        g.ink(c, r, ink, tone);
      }
    }
    // kumis
    if (reveal > .75) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let j = 0; j <= 40; j++) {
      const u = j / 40, w = (pose.whisk || 0) * Math.sin(time * 30 + k) * .03 * u;
      const p = fwd(s * (.34 + u * 1.08), -.34 + (1 - k) * (.05 + .16 * u) - .1 * u * u + w, .98 - .5 * u);
      if (p[2] < .1) continue;
      const slope = (1 - k) * s;
      g.put(Math.floor((cx + p[0] * S) / cw), Math.floor((cy - (p[1] - .16) * S) / ch), slope > 0 ? (u > .3 ? '-' : '/') : slope < 0 ? (u > .3 ? '-' : '\\') : '-', 0);
    }
  }

  // ---- Wordmark: teks menjadi daftar sel ----
  function word(g, lines, box) {
    const k = 4, cv = document.createElement('canvas'); cv.width = g.cols * k; cv.height = g.rows * k;
    const x = cv.getContext('2d', { willReadFrequently: true });
    x.setTransform(k / g.cw, 0, 0, k / g.ch, 0, 0); x.textBaseline = 'alphabetic';
    x.font = '800 100px Gabarito,system-ui,sans-serif';
    const widest = Math.max(...lines.map(l => x.measureText(l).width));
    const fs = Math.min(100 * box.w / widest, box.h / lines.length / .98);
    x.font = `800 ${fs}px Gabarito,system-ui,sans-serif`;
    lines.forEach((l, i) => x.fillText(l, box.x, box.y + fs * (.77 + i * .9)));
    const d = x.getImageData(0, 0, cv.width, cv.height).data, out = [];
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
      let a = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) a += d[((r * k + j) * cv.width + c * k + i) * 4 + 3];
      a /= 255 * k * k; if (a > .18) out.push({ c, r, a });
    }
    return out;
  }
  return { SETS, Grid, cat, word, clamp, ease, hash };
})();
