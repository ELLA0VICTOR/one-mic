// The One Mic ribbon. One black line is the voice; it bends round and leaves as one coloured stripe per language.
// Loudness enters at the left end and travels along the line, so the stripes move a moment after the voice does.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (a, v, b) => Math.max(a, Math.min(b, v));
const STEP = 1 / 60, KEEP = 512;

// Shared by both drawings: size, clock and the memory of the last few seconds of loudness.
class Flow {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.h = new Float32Array(KEEP); this.at = 0; this.want = 0; this.now = 0; this.t = 0; this.on = false; this.dead = false;
    this.size = new ResizeObserver(() => this.fit()); this.size.observe(canvas);
    this.wake = () => { if (document.hidden) { cancelAnimationFrame(this.raf); this.on = false; } else this.go(); }; document.addEventListener('visibilitychange', this.wake);
    this.dark = matchMedia('(prefers-color-scheme: dark)'); this.repaint = () => { this.tint(); this.go(); }; this.dark.addEventListener('change', this.repaint);
  }
  fit() { const r = this.c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (!r.width || !r.height) return; this.W = r.width; this.H = r.height; this.c.width = r.width * k; this.c.height = r.height * k; this.g.setTransform(k, 0, 0, k, 0, 0); this.shape(); this.draw(); this.go(); }
  tint() {} shape() {} ease() { return false; }
  // 0 is silence, 1 is loud.
  level(v) { this.want = clamp(0, v, 1); if (v > .01) this.go(); }
  push(dt) {
    this.debt = (this.debt || 0) + dt;
    while (this.debt >= STEP) { this.debt -= STEP; this.t += STEP; this.mid = (this.mid || 0) + (this.want - (this.mid || 0)) * (this.want > (this.mid || 0) ? .3 : .1); this.now += (this.mid - this.now) * .22; if (this.fade) this.want *= this.fade; this.at = (this.at + 1) % KEEP; this.h[this.at] = this.now * (.62 + .38 * Math.sin(this.t * 15 + Math.sin(this.t * 4.1) * 2)); }
  }
  heard(d) { const i = Math.min(KEEP - 2, d / this.speed / STEP), a = i | 0, f = i - a; return this.h[(this.at - a + KEEP) % KEEP] * (1 - f) + this.h[(this.at - a - 1 + KEEP) % KEEP] * f; }
  go() { if (this.on || this.dead || document.hidden || !this.W) return; this.on = true; this.last = performance.now(); this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(t) {
    const dt = Math.min(.1, Math.max(0, (t - this.last) / 1000)); this.last = t; if (calm.matches) this.want = this.mid = this.now = 0;
    this.push(dt); const moving = this.ease(dt); this.draw();
    if (moving || this.want > .004 || this.now > .004 || this.loud()) this.raf = requestAnimationFrame(x => this.frame(x)); else this.on = false;
  }
  loud() { for (let i = 0; i < KEEP; i += 4) if (this.h[(this.at - i + KEEP) % KEEP] > .004) return i * STEP < this.long / this.speed + .2; return false; }
  stop() { this.dead = true; cancelAnimationFrame(this.raf); this.size.disconnect(); document.removeEventListener('visibilitychange', this.wake); this.dark.removeEventListener('change', this.repaint); }
}

export class Ribbon extends Flow {
  // place(bar, bands) tells the page where to put its words.
  constructor(canvas, place, opts = {}) { super(canvas); this.place = place; this.s = []; this.o = { band: 84, ...opts }; this.speed = 500; }
  // list: [{ id, cls, w }]. New ones grow in, missing ones shrink away.
  set(list, still) {
    const had = new Map(this.s.map(x => [x.id, x])), first = !this.s.length;
    const next = list.map(n => { const o = had.get(n.id) || { id: n.id, w: first || still ? n.w : 0 }; had.delete(n.id); if (still) o.w = n.w; o.to = n.w; o.cls = n.cls; return o; });
    for (const o of had.values()) if (o.w > .01 && !still) { o.to = 0; next.push(o); }
    this.s = next; this.tint(); if (this.W) { this.shape(); this.draw(); } this.go();
  }
  tint() {
    this.ink = getComputedStyle(this.c).color; const d = document.createElement('i'); this.c.parentNode.append(d);
    for (const o of this.s || []) { d.className = o.cls; const c = getComputedStyle(d).getPropertyValue('--c').trim(); if (!o.rgb || calm.matches) o.rgb = rgb(c); o.goal = rgb(c); } d.remove();
  }
  ease(dt) {
    let m = false; const k = calm.matches ? 1 : 1 - Math.exp(-dt * 6);
    for (const o of this.s) { if (Math.abs(o.to - o.w) > .002) { o.w += (o.to - o.w) * k; m = true; } else o.w = o.to; for (let i = 0; i < 3; i++) if (Math.abs(o.goal[i] - o.rgb[i]) > .6) { o.rgb[i] += (o.goal[i] - o.rgb[i]) * k; m = true; } else o.rgb[i] = o.goal[i]; }
    const n = this.s.length; this.s = this.s.filter(o => o.to || o.w > .01); if (m || n !== this.s.length) this.shape(); return m;
  }
  shape() {
    const { W, H } = this, sum = this.s.reduce((a, o) => a + o.w, 0) || 1, p = this.p = clamp(9, H * .045, 26), A = this.A = clamp(46, H * .185, 128), gap = clamp(16, H * .075, 54);
    const room = H - p - A - gap - 10, C = this.C = Math.min(room, sum * Math.max(this.o.band, H * .42)); this.y1 = p + A + gap; this.r = gap * .62; this.m = Math.min((A + C) * .5, W * .34);
    this.X = W - this.r - this.m - clamp(14, W * .035, 72); this.turn = Math.PI * (this.r + this.m * .5); this.long = this.X * 2 + this.turn; this.speed = clamp(430, this.long * .62, 1500); this.f = [0]; let a = 0; for (const o of this.s) this.f.push((a += o.w) / sum);
    this.place?.({ y: p, h: A, w: this.X }, this.s.map((o, i) => ({ id: o.id, y: this.y1 + this.f[i] * C, h: (this.f[i + 1] - this.f[i]) * C, w: this.X + this.r + this.f[i] * this.m * .7, going: !o.to })));
  }
  // A point on the line f (0 inner edge, 1 outer edge) at u: 0..1 along the top, 1..2 round the bend, 2..3 back.
  point(f, u) {
    const { X, A, C, p, y1, r, m } = this, a = p + A * (1 - f), c = y1 + C * f, side = 2 * f - 1;
    if (u <= 1) { const x = X * u; return [x, a - side * p * .86 * this.heard(x)]; }
    if (u >= 2) { const x = X * (3 - u); return [x, c + side * p * .42 * this.heard(X + this.turn + X - x)]; }
    const q = (u - 1) * Math.PI - Math.PI / 2, k = u - 1, sw = side * p * (.86 - .44 * k) * this.heard(X + this.turn * k), R = r + f * m;
    return [X + (R + sw) * Math.cos(q), (a + c) / 2 + ((c - a) / 2 + sw) * Math.sin(q)];
  }
  // The outer or inner side may be a function of u, which lets a piece taper to a point.
  piece(f0, f1, u0, u1, color, soft) {
    const a = typeof f0 === 'function' ? f0 : () => f0, b = typeof f1 === 'function' ? f1 : () => f1;
    const g = this.g, n = u => u <= 1 || u >= 2 ? this.X / 7 : 46, steps = [], us = [u0, ...[1, 2].filter(x => x > u0 && x < u1), u1];
    for (let i = 0; i + 1 < us.length; i++) { const k = Math.max(2, Math.ceil(n((us[i] + us[i + 1]) / 2) * (us[i + 1] - us[i]))); for (let j = i ? 1 : 0; j <= k; j++) steps.push(us[i] + (us[i + 1] - us[i]) * j / k); }
    g.beginPath(); for (const u of steps) g.lineTo(...this.point(a(u), u)); for (let i = steps.length; i--;) g.lineTo(...this.point(b(steps[i]), steps[i])); g.closePath(); g.fillStyle = g.strokeStyle = color; g.lineWidth = .7; g.fill(); if (!soft) g.stroke();
  }
  draw() {
    if (!this.W || !this.f) return; const g = this.g; g.clearRect(0, 0, this.W, this.H); const n = this.s.length;
    this.s.forEach((o, i) => { if (o.w > .004) this.piece(this.f[i], this.f[i + 1], 1.08, 3, `rgb(${o.rgb.map(Math.round)})`); });
    // The black narrows to a point between the colours, so each one slides out from under the voice.
    this.piece(0, 1, 0, 1.1, this.ink); this.s.forEach((o, i) => { if (o.w < .004) return; const a = this.f[i], b = this.f[i + 1], end = 1.5 + .2 * (n > 1 ? i / (n - 1) : 1); const k = u => clamp(0, (u - 1.09) / (end - 1.09), 1); this.piece(u => a + (b - a) * k(u) ** 2 * (3 - 2 * k(u)), u => b + .006 * (1 - k(u)), 1.09, end, this.ink, true); });
  }
}

// The listener's header: a block of colour whose lower edge moves while someone is speaking.
export class Edge extends Flow {
  constructor(canvas) { super(canvas); this.speed = 260; this.fade = .965; this.tint(); }
  tint() { this.ink = getComputedStyle(this.c).color; }
  shape() { this.long = this.W; this.speed = clamp(240, this.W * .5, 700); }
  draw() { if (!this.W) return; const { g, W, H } = this; g.clearRect(0, 0, W, H); g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, 2 + (H - 3) * this.heard(x)); g.lineTo(W + 6, 0); g.closePath(); g.fillStyle = this.ink; g.fill(); }
}
const rgb = c => { if (c[0] === '#') return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); };
