// The One Mic ribbon as lit satin. One canvas sits over the whole app, so the same ribbon flies from screen to screen.
// The shape is the one in ribbon.js: a black band (the voice) turns back on itself and leaves as one coloured band per language.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), night = matchMedia('(prefers-color-scheme: dark)'), clamp = (a, v, b) => Math.max(a, Math.min(b, v));
const ROW = 128, WIDE = 2048, ROWS = 12, KEEP = 512, STEP = 1 / 60, NU = 230, NV = 22;
const REST = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif', FONT = 'Geom, ' + REST, MONO = '"Geist Mono", ui-monospace, Consolas, monospace';
// Geom has no letters for these three languages, so they use the phone's own font.
const face = id => ['vi', 'yo', 'ha', 'ig', 'uz'].includes(id) ? REST : FONT;
const VERT = `#version 300 es
precision highp float; in vec2 g; uniform vec4 uL, uM, uO, uS; uniform vec3 uV, uF; uniform vec3 uQ; uniform float uT, uLong, uMode, uSwell, h[64]; out vec3 vN, vT; out vec2 vP; out float vU, vV, vK;
const float PI = 3.14159265;
float lv(float d) { float i = clamp(d / uLong, 0., 1.) * 62.; int a = int(i); return mix(h[a], h[a + 1], fract(i)); }
vec3 loop(float u, float v) {
  float X = uL.x, A = uL.y, p = uL.z, C = uM.x, r = uM.y, m = uM.z, f = mix(uS.x, uS.y, v), s = 2. * f - 1., arc = PI * (r + f * m), a = p + A * (1. - f), c = uL.w + C * f, k = clamp(u - 1., 0., 1.), d; vec2 q, n;
  if (u <= 1.) { q = vec2(mix(uO.z, X, u), a); n = vec2(0., -1.); d = q.x; }
  else if (u >= 2.) { q = vec2(mix(X, uO.z, u - 2.), c); n = vec2(0., 1.); d = X + arc + X - q.x; }
  else { float t = k * PI - PI / 2.; n = vec2(cos(t), sin(t)); q = vec2(X + (r + f * m) * n.x, (a + c) / 2. + (c - a) / 2. * n.y); d = X + arc * k; }
  float L = lv(d), e = d / uO.w, bend = pow(sin(PI * k), 2.), own = uS.z * .8 * smoothstep(1., 1.6, u);
  float w1 = sin(e * .0125 - uT * 1.05 + f * 1.5 + own), w2 = sin(e * .027 - uT * 1.6 - f * 2.4 + own * 1.7);
  q += n * s * L * uSwell * mix(1., .55, clamp(u - 1., 0., 1.));
  // Neighbours rise and fall almost together, so no ribbon hides the words on the next one.
  float far = (u <= 1. ? q.x : u >= 2. ? X + uM.w + X - q.x : X + uM.w * k) / uO.w; q.y += (sin(far * .0125 - uT * 1.05 + f * .8) * 5. + sin(far * .024 - uT * 1.5 + uS.z * .5) * 1.3) * uO.w * (1. - bend);
  float z = (w1 * 19. + w2 * 7.5 + L * 15. * sin(e * .05 - uT * 6.)) * uO.w;
  z += bend * (16. + f * 46.) * uO.w + (.5 - v) * bend * (uS.y - uS.x) * m * .95 - uS.z * 2.5;
  vec2 t = q + uO.xy - uQ.xy; z += uQ.z * 58. * exp(-dot(t, t) / (7000. * uO.w));
  return vec3(q + uO.xy, z);
}
vec3 sheet(float u, float v) {
  float x = mix(-.25, 1.25, u), y = mix(-.12, 1.12, v), lag = y * .28 + .06 * sin(y * 7.);
  float go = (1. - smoothstep(0., 1., clamp(uF.x * 1.3 - lag, 0., 1.))) * 1.6 - smoothstep(0., 1., clamp(uF.y * 1.3 - lag, 0., 1.)) * 1.7;
  float e = x * uV.x / uO.w, j = y * uV.y / uO.w, w1 = sin(e * .009 + j * .006 - uT * 2.), w2 = sin(e * .017 - j * .011 - uT * 2.9 + 1.), w3 = sin(j * .021 + e * .004 + uT * 1.3);
  return vec3((x + go) * uV.x + w3 * 6., y * uV.y + w1 * 7., (w1 * 34. + w2 * 17. + w3 * 9.) * uO.w * (1. + abs(go)));
}
vec3 P(float u, float v) { return uMode > .5 ? sheet(u / 3., v) : loop(u, v); }
void main() {
  float u = g.x, v = g.y; vec3 q = P(u, v), T = P(u + .006, v) - P(u - .006, v), B = P(u, v + .03) - P(u, v - .03); vN = normalize(cross(T, B)); if (vN.z < 0.) vN = -vN; vT = normalize(T);
  vU = u; vV = v; vK = clamp((u - 1.06) / (.42 + .24 * uS.w), 0., 1.); vP = uMode > .5 ? vec2(mix(-.25, 1.25, u / 3.), mix(-.12, 1.12, v)) : vec2(u <= 1. ? mix(uO.z, uL.x, u) : u >= 2. ? mix(uL.x, uO.z, u - 2.) : uL.x + uM.w * (u - 1.), uL.x + uM.w * clamp(2. - u, 0., 1.) - (uL.x - uO.z) * max(0., u - 2.));
  if (uMode < -.5) { q.xy += vec2(-9., 25.) * uO.w; q.z = -30.; }
  float w = 1000. / (1000. - q.z); vec2 mid = uV.xy * .5, s = mid + (q.xy - mid) * w; gl_Position = vec4(s.x / uV.x * 2. - 1., 1. - s.y / uV.y * 2., -q.z / 900., 1.);
}`;
const FRAG = `#version 300 es
precision highp float; in vec3 vN, vT; in vec2 vP; in float vU, vV, vK; out vec4 o;
uniform vec3 uC, uK, uOn, uKon; uniform vec4 uS, uR, uB, uL; uniform float uMode, uShade, uAlpha, uTop, uRev, uFade; uniform vec2 uH; uniform sampler2D uTex, uBig;
void main() {
  if (uMode < -.5) { float e = smoothstep(0., .3, vV) * smoothstep(1., .7, vV); o = vec4(0., 0., 0., e * e * uShade * smoothstep(0., .12, vU) * smoothstep(3., 2.88, vU)) * uAlpha; return; }
  vec3 N = normalize(vN), T = normalize(vT), L = normalize(vec3(-.42, -.66, .72)), H = normalize(L + vec3(0., 0., 1.)); float px = fwidth(vV);
  float ink = 0., cut = 1., fy = (mix(uS.x, uS.y, vV) - uB.z) / uB.w; if (uMode < .5) { float k = vK * vK * (3. - 2. * vK); ink = vU < 1.06 ? 1. : smoothstep(-px, px, vV - k * (1. + 5. * px)) * step(vK, .999); cut = vU > 1.06 ? 1. - .5 * smoothstep(.3, 0., k - vV) * (1. - ink) * smoothstep(1., .75, vK) : 1.; }
  vec3 base = mix(uC, uK, ink), on = mix(uOn, uKon, ink); float dark = 1. - smoothstep(.05, .3, dot(base, vec3(.3, .59, .11)));
  float a = 0.;
  if (uMode > .5) { a = texture(uBig, vP).a; if (vP.x < 0. || vP.x > 1. || vP.y < 0. || vP.y > 1.) a = 0.; }
  else if (ink > .5 && vU < 1.7) { float f = mix(uS.x, uS.y, vV); vec2 t = vec2((vP.x - uR.x) / uR.y, 1. - f); if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) a = texture(uTex, vec2(t.x, t.y / ${ROWS}.)).a * uTop * ink; }
  else if (vU > 1.6) { vec2 t = vec2((vP.y - uR.x) / uR.z, fy); if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) a = texture(uTex, vec2(t.x, (t.y + uR.w) / ${ROWS}.)).a * smoothstep(0., .12, uRev * 1.12 - (1. - t.x / max(.05, uB.x))); }
  float d = dot(N, L), al = dot(T, H), sheen = pow(max(0., 1. - al * al), 26.) * smoothstep(.2, .95, d), core = pow(max(0., dot(N, H)), 46.);
  vec3 c = base * mix(.5 + .66 * d, .62 + .5 * d, dark); c += (sheen * .1 + core * .2) * mix(mix(vec3(1.), base, .45), vec3(.62, .68, .8), dark) * mix(1., .95, dark);
  c = mix(c, on * (.72 + .3 * d), a);
  if (uMode < .5) { float inner = uS.z > .5 && vU > 1.2 ? 1. - .34 * (1. - smoothstep(-.12, .24, fy)) * smoothstep(1.2, 1.6, vU) * (1. - a) : 1.; c *= inner * mix(1., cut, 1. - a); float hem = min(vV, 1. - vV) / px; if (vU > 1.25) c = mix(c, c * 1.16 + .02, (1. - smoothstep(1.2, 2.4, hem)) * .7 * (1. - ink)); }
  // A loose end is cut like a real ribbon, in a V.
  float across = vU < 1. ? mix(uS.x, uS.y, vV) : fy, ends = 1.; if (uB.y > 0. && (vU < 1. || vU > 2.)) { float x = vP.x - uB.y - (vU < 1. ? .3 * uL.y : .3 * uR.z / 16.) * (1. - abs(2. * across - 1.)); ends = smoothstep(0., 1.2 * fwidth(vP.x), x); } o = vec4(c, 1.) * ends * uAlpha;
}`;
const rgb = c => (c[0] === '#' ? c.length === 4 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number)).map(x => x / 255);
const mix3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

export class Silk {
  static make(canvas) { try { return new Silk(canvas); } catch (e) { console.warn('flat ribbon:', e.message); return null; } }
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('no WebGL2');
    this.c = canvas; this.gl = gl; this.bands = []; this.h = new Float32Array(KEEP); this.out = new Float32Array(64); this.at = 0; this.want = this.mid = this.now = 0; this.t = 3; this.top = { text: '', a: 1 }; this.sheet = null; this.setup();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); this.rows(); this.go(); });
    new ResizeObserver(() => this.fit()).observe(canvas); document.addEventListener('visibilitychange', () => this.go()); night.addEventListener('change', () => { this.tint(); this.go(); });
    // The cloth lifts under a finger or a mouse.
    this.hand = { x: 0, y: 0, z: 0, to: 0 }; const touch = e => { if (calm.matches) return; const h = this.hand; if (h.z < .05) { h.x = e.clientX; h.y = e.clientY; } h.tx = e.clientX; h.ty = e.clientY; h.to = 1; clearTimeout(h.off); h.off = setTimeout(() => { h.to = 0; }, 260); this.go(); };
    addEventListener('pointermove', touch, { passive: true }); addEventListener('pointerdown', touch, { passive: true });
    addEventListener('scroll', () => this.go(), { passive: true }); Promise.all(['620 40px Geom', '500 40px "Geist Mono"'].map(f => document.fonts?.load(f, 'Aé'))).catch(() => {}).then(() => { this.rows(); this.go(); });
  }
  setup() {
    const gl = this.gl, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
    this.u = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(p, k) });
    // Half of the points sit on the bend, where the shape changes fastest.
    const v = [], ix = []; for (let i = 0; i <= NU; i++) { const s = i / NU, u = s < .27 ? s / .27 : s < .73 ? 1 + (s - .27) / .46 : 2 + (s - .73) / .27; for (let j = 0; j <= NV; j++) v.push(u, j / NV); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } this.n = ix.length;
    gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(p, 'g'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.ink2 = document.createElement('canvas'); this.ink2.width = WIDE; this.ink2.height = ROW; this.pen = this.ink2.getContext('2d', { willReadFrequently: false });
    const tex = (i, w, h) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); };
    tex(0, WIDE, ROW * ROWS); tex(1, 1, 1); gl.uniform1i(this.u.uTex, 0); gl.uniform1i(this.u.uBig, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); this.fit();
  }
  fit() { const k = Math.min(this.q ??= 2, devicePixelRatio || 1), w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return; this.W = w; this.H = h; this.k = k; this.c.width = Math.round(w * k); this.c.height = Math.round(h * k); this.gl.viewport(0, 0, this.c.width, this.c.height); this.snap = !this.fly; this.go(); this.paint?.(); }
  // Sends the ribbon to a new place on the page. mode 'loop' is the full ribbon, 'cloth' is one band across the top.
  open(el, opts = {}) {
    const first = !this.el; this.el = el; this.o = { mode: 'loop', band: 84, side: 20, fps: 60, ...opts }; this.fly = first || calm.matches ? 0 : 1; this.snap = !this.fly; this.want = 0; this.tint(); this.go(); const mine = this.token = {};
    const live = f => (...a) => { if (this.token === mine) f(...a); };
    return { set: live((l, s) => this.set(l, s)), level: live(v => this.level(v)), voice: live((t, soft) => this.voice(t, soft)), words: live((i, t, s, w) => this.words(i, t, s, w)), dress: live(cls => { this.o.cls = cls; this.tint(); this.go(); }), stop: live(() => { this.token = null; this.want = 0; }) };
  }
  look(cls) { const d = document.createElement('i'); d.className = cls; this.c.parentNode.append(d); const s = getComputedStyle(d), g = k => s.getPropertyValue(k).trim(), q = v => { if (v[0] === '#') return rgb(v); d.style.color = v; return rgb(getComputedStyle(d).color); }, r = { c: q(g('--c')), on: q(g('--on')) }; d.remove(); return r; }
  tint() { const v = this.look(this.o?.cls || 'l-voice'); this.kc = v.c; this.kon = v.on; this.ink ??= v.c; this.inkOn = v.on; for (const b of this.bands) { const n = this.look(b.cls); b.goal = n.c; b.on = n.on; b.rgb ??= n.c; } }
  set(list, still) {
    const had = new Map(this.bands.map(b => [b.id, b])), first = !this.bands.length, used = new Set(this.bands.map(b => b.row));
    const next = list.map(n => { let b = had.get(n.id); if (!b) { let row = 1; while (used.has(row) && row < ROWS - 1) row++; used.add(row); b = { id: n.id, row, w: first || still ? n.w : 0, text: '', rev: 1 }; } had.delete(n.id); b.to = n.w; b.cls = n.cls; if (still) b.w = n.w; return b; });
    for (const b of had.values()) if (b.w > .01) { b.to = 0; next.push(b); } this.bands = next; this.tint(); this.go();
  }
  level(v) { this.want = clamp(0, v, 1); if (v > .01) this.go(); }
  voice(text) { if (this.top.text === text) return; this.top.text = text; this.top.dirty = true; this.go(); }
  words(id, text, sub = '', wipe) { const b = this.bands.find(x => x.id === id); if (!b || (b.text === text && b.sub === sub)) return; b.text = text; b.sub = sub; b.dirty = true; if (wipe && !calm.matches) b.rev = 0; this.go(); }
  rows() { this.top.dirty = true; for (const b of this.bands) b.dirty = true; if (this.sheet) this.paint(); }
  row(i, h, big, text, sub, id) {
    const c = this.pen, k = ROW / h, px = Math.min(h * .56, big) * k; c.clearRect(0, 0, WIDE, ROW); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.font = `${face(id) === FONT ? 620 : 680} ${px}px ${face(id)}`; if ('letterSpacing' in c) c.letterSpacing = -px * .025 + 'px'; const y = ROW / 2 + px * .34, w = c.measureText(text).width, squeeze = Math.min(1, WIDE * .98 / (w || 1)); c.save(); c.scale(squeeze, 1); c.fillText(text, 4, y); c.restore();
    let end = w * squeeze; if (sub) { c.font = `500 ${px * .74}px ${MONO}`; if ('letterSpacing' in c) c.letterSpacing = -px * .02 + 'px'; c.fillText(sub, end + px * .55, y); end += px * .55 + c.measureText(sub).width; }
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i * ROW, gl.RGBA, gl.UNSIGNED_BYTE, this.ink2); return Math.min(1, end / WIDE);
  }
  // A whole screen of cloth in one colour, with a sentence printed on it.
  flood(cls, text) { if (calm.matches) return; const l = this.look(cls); this.sheet = { ...l, text, t: 0 }; this.paint(); this.c.classList.add('over'); this.go(); }
  paint = () => {
    const s = this.sheet; if (!s) return; const k = Math.min(2, 2048 / Math.max(this.W, this.H)), c = document.createElement('canvas'); c.width = this.W * k; c.height = this.H * k; const g = c.getContext('2d'), size = clamp(42, this.W * .124, 136) * k, side = Math.max(24, this.W * .06) * k; g.font = `600 ${size}px ${FONT}`; if ('letterSpacing' in g) g.letterSpacing = -size * .04 + 'px'; g.fillStyle = '#fff';
    const lines = []; let l = ''; for (const w of s.text.replace('for everyone', 'for\u00a0everyone').split(' ')) { const t = l ? l + ' ' + w : w; if (l && g.measureText(t).width > c.width - side * 2) { lines.push(l); l = w; } else l = t; } lines.push(l); const lh = size * .98; lines.forEach((t, i) => g.fillText(t, side, c.height * .56 + (i - (lines.length - 1) / 2) * lh, c.width - side * 2));
    const gl = this.gl; gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  };
  // Where everything should be, from the size of the page element that holds the ribbon.
  plan() {
    const r = this.el.getBoundingClientRect(), W = r.width, H = r.height, o = this.o; o.fade = r.left > 40; o.side = o.fade ? 46 : Math.max(20, this.W * .05); if (!W || !H) return this.goal; const s = clamp(.75, H / 340, 2);
    if (o.mode === 'cloth') return this.goal = { ox: r.left, oy: r.top - 26, X: W + 420, A: H + 30, p: 0, y1: -900, C: 200, r: 30, m: 200, s: .9, start: -120, side: o.side, swell: 9 };
    const sum = this.bands.reduce((a, b) => a + b.to, 0) || 1, p = clamp(12, H * .06, 34), A = clamp(46, H * .18, 128), gap = clamp(16, H * .075, 54), room = H - p - A - gap - clamp(12, H * .05, 30), C = Math.min(room, sum * Math.max(o.band, H * .42)), rr = gap * .6, m = Math.min((A + C) * .5, W * .33);
    return this.goal = { ox: r.left, oy: r.top, X: W - rr - m - clamp(20, W * .075, 130), A, p, y1: p + A + gap, C, r: rr, m, s, start: o.fade ? 0 : -140, side: o.side, swell: p * .7 };
  }
  push(dt) {
    this.debt = (this.debt || 0) + dt; while (this.debt >= STEP) { this.debt -= STEP; this.t += STEP; this.mid += (this.want - this.mid) * (this.want > this.mid ? .3 : .1); this.now += (this.mid - this.now) * .22; if (this.o?.decay) this.want *= .965; this.at = (this.at + 1) % KEEP; this.h[this.at] = this.now * (.6 + .4 * Math.sin(this.t * 14 + Math.sin(this.t * 4.1) * 2)); }
  }
  go() { if (this.on || this.lost || document.hidden || !this.W || !this.el) return; this.on = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); }
  frame(t) {
    this.on = false; if (this.lost || document.hidden) return; const busy = this.fly || this.sheet || this.now > .01, fps = busy ? 60 : this.o.fps, dt = (t - this.last) / 1000;
    if (dt < 1 / fps - .004 && dt >= 0) { this.on = true; return requestAnimationFrame(x => this.frame(x)); } this.last = t; const s = clamp(0, dt, .1);
    if (calm.matches) { this.want = this.mid = this.now = 0; this.h.fill(0); } else this.push(s); const moving = this.ease(s); this.draw();
    // Slower phones get a softer picture instead of a jerky one.
    if (dt < .25) { this.slow = (this.slow ?? 16) * .95 + dt * 1000 * .05; this.seen = (this.seen || 0) + 1; if (this.seen > 50 && this.slow > 1000 / fps * 1.45 && this.q > 1) { this.q = this.q > 1.5 ? 1.5 : 1; this.seen = 0; this.slow = 16; this.fit(); } }
    let hist = 0; for (let i = 0; i < 200; i += 8) hist = Math.max(hist, this.h[(this.at - i + KEEP) % KEEP]); this.rest = hist > .01 || busy || moving ? 0 : (this.rest || 0) + s;
    if (moving || !calm.matches && (this.rest < (this.o.idle ?? Infinity))) { this.on = true; requestAnimationFrame(x => this.frame(x)); }
  }
  ease(dt) {
    const g = this.plan(); let m = false; if (!g) return false; const k = calm.matches ? 1 : 1 - Math.exp(-dt * 6);
    if (!this.L || this.snap || calm.matches) { this.L = { ...g }; this.snap = false; } else if (this.fly) { this.fly = Math.max(0, this.fly - dt / 1.1); const e = this.fly ? 1 - Math.exp(-dt * (5 + 14 * (1 - this.fly))) : 1; for (const i in g) this.L[i] += (g[i] - this.L[i]) * e; m = true; } else { for (const i of ['ox', 'oy', 'X', 'start', 'side']) this.L[i] = g[i]; for (const i in g) { const d = g[i] - this.L[i]; if (Math.abs(d) > .3) { this.L[i] += d * k; m = true; } else this.L[i] = g[i]; } }
    const h = this.hand; if (h.to || h.z > .004) { h.z += (h.to - h.z) * (1 - Math.exp(-dt * 7)); h.x += (h.tx - h.x) * (1 - Math.exp(-dt * 11)); h.y += (h.ty - h.y) * (1 - Math.exp(-dt * 11)); m = true; } else h.z = 0;
    this.ink = mix3(this.ink, this.kc, k); if (this.ink.some((x, i) => Math.abs(x - this.kc[i]) > .004)) m = true;
    for (const b of this.bands) { if (Math.abs(b.to - b.w) > .002) { b.w += (b.to - b.w) * k; m = true; } else b.w = b.to; b.rgb = mix3(b.rgb, b.goal, k); if (b.rgb.some((x, i) => Math.abs(x - b.goal[i]) > .004)) m = true; if (b.rev < 1) { b.rev = Math.min(1, b.rev + dt / .75); m = true; } }
    this.bands = this.bands.filter(b => b.to || b.w > .01); if (this.sheet) { this.sheet.t += dt; m = true; if (this.sheet.t > 3.1) { this.sheet = null; this.c.classList.remove('over'); } } return m;
  }
  draw() {
    const { gl, u, L, W, H } = this; if (!L) return; const long = L.X * 2 + Math.PI * (L.r + L.m * .5), turn = Math.PI * (L.r + L.m * .5), speed = clamp(430, long * .62, 1500), sum = this.bands.reduce((a, b) => a + b.w, 0) || 1;
    for (let i = 0; i < 64; i++) { const q = Math.min(KEEP - 2, long * i / 62 / speed / STEP) | 0; this.out[i] = this.h[(this.at - q + KEEP) % KEEP]; }
    if (this.top.dirty) { this.top.dirty = false; this.row(0, L.A, this.o.top || clamp(18.5, W * .033, 46), this.top.text); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1fv(u.h, this.out); gl.uniform1f(u.uT, this.t); gl.uniform3f(u.uQ, this.hand.x, this.hand.y, this.hand.z); gl.uniform1f(u.uLong, long); gl.uniform3f(u.uV, W, H, 0); gl.uniform4f(u.uL, L.X, L.A, L.p, L.y1); gl.uniform4f(u.uM, L.C, L.r, L.m, turn); gl.uniform4f(u.uO, L.ox, L.oy, L.start, L.s); gl.uniform1f(u.uSwell, L.swell); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uShade, night.matches ? .55 : .3); gl.uniform1f(u.uTop, this.o.mode === 'cloth' ? 0 : 1); gl.uniform3fv(u.uK, this.ink); gl.uniform3fv(u.uKon, this.inkOn);
    gl.disable(gl.DEPTH_TEST); gl.uniform1f(u.uMode, -1); gl.uniform4f(u.uS, -.16, 1.16, 0, 0); gl.uniform4f(u.uB, 1, 0, 0, 0); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0);
    gl.uniform1f(u.uMode, 0); let a = 0; const n = this.bands.length, lap = 15 * L.s / Math.max(60, L.C), cuts = this.bands.map(b => [a / sum, (a += b.w) / sum]);
    // Drawn from the outside in, each tucked a little under the one before it.
    [...this.bands.entries()].reverse().forEach(([i, b]) => {
      const [f0, f1] = cuts[i], h = (f1 - f0) * L.C; if (b.w < .01 || h < 1) return; if (b.dirty || Math.abs(h - (b.h || 0)) > h * .06) { b.dirty = false; b.h = h; b.len = this.row(b.row, h, this.o.word || clamp(16.5, W * .024, 32), b.text, b.sub, b.id); }
      gl.uniform4f(u.uS, f0 - (i ? lap : 0), f1, i, n > 1 ? i / (n - 1) : 1); gl.uniform3fv(u.uC, b.rgb); gl.uniform3fv(u.uOn, b.on); gl.uniform4f(u.uR, L.side, L.A * 16, h * 16, b.row); gl.uniform4f(u.uB, b.len || 1, this.o.fade ? 1 : 0, f0, f1 - f0); gl.uniform1f(u.uRev, h < 17 ? 0 : b.rev); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0);
    });
    const s = this.sheet; if (s) { gl.enable(gl.DEPTH_TEST); const e = x => clamp(0, x, 1); gl.uniform1f(u.uMode, 1); gl.uniform4f(u.uO, 0, 0, 0, clamp(1, W / 700, 1.8)); gl.uniform3f(u.uF, e(s.t / .85), e((s.t - 2.2) / .85), 0); gl.uniform3fv(u.uC, s.c); gl.uniform3fv(u.uOn, s.on); gl.uniform4f(u.uS, 0, 1, 0, 0); gl.uniform4f(u.uB, 1, 0, 0, 1); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0); }
  }
}
