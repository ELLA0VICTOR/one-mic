import { Ribbon, Edge } from '/ribbon.js';
import { Silk } from '/silk.js';
const $ = i => document.getElementById(i);
import { LANGS, ENGLISH, SPOKEN, dir, tag, fromPhone } from '/langs.js';
// Languages whose colour is light, so the words on it are dark.
const DARK_TEXT = ['vi', 'id', 'ko', 'hi', 'yo', 'de', 'ru', 'uk', 'nl', 'bn', 'te', 'mr', 'pa', 'ja', 'ms', 'tl', 'sw', 'ig', 'uz'];
const show = id => { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; window.scrollTo(0, 0); };
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const el = (cls, text) => { const p = document.createElement('p'); if (cls) p.className = cls; p.textContent = text; return p; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// One satin ribbon for the whole app. A phone that cannot draw it gets the flat one.
const silk = Silk.make($('stage')); document.documentElement.classList.toggle('silk', !!silk);
const cloth = (box, opts) => { if (silk) return silk.open(box, opts); const r = new Ribbon(box.querySelector('canvas'), seat(box), opts); return { set: (l, s) => r.set(l, s), level: v => r.level(v), voice() {}, words() {}, dress() {}, stop: () => r.stop() }; };
const again = (n, cls) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };
// Puts the page's words on the ribbon. Styles are set from here because the page allows no inline styles.
const seat = box => (bar, bands) => {
  const b = box.querySelector('.bar'); b.style.height = bar.h + 'px'; b.style.transform = `translateY(${bar.y}px)`;
  for (const x of bands) { const p = box.querySelector(`.bands [data-id="${x.id}"]`); if (p) { p.style.height = x.h + 'px'; p.style.transform = `translateY(${x.y}px)`; p.style.opacity = x.going || x.h < 17 ? 0 : 1; } }
};
// The moment a language opens. It lasts under three seconds and never blocks a tap.
let floodT; function flood(lang, who) { if (calm.matches) return; if (silk) return silk.flood('l-' + lang, `${who} opened ${ENGLISH[lang]} for everyone`); const f = $('flood'); f.hidden = true; void f.offsetWidth; f.className = 'l-' + lang; f.querySelector('p').textContent = `${who} opened ${ENGLISH[lang]} for everyone`; f.hidden = false; clearTimeout(floodT); floodT = setTimeout(() => { f.hidden = true; }, 3100); }

/* The list of languages, for reading and for speaking */
const bare = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const sift = () => { const q = bare($('find').value.trim()); let n = 0; for (const b of $('langs').children) { b.hidden = !!q && !b.dataset.q.includes(q); if (!b.hidden) n++; } $('none').hidden = n > 0; };
function rows(list, now, onPick) {
  $('langs').replaceChildren(...list.map(([k, cls, info]) => { const b = document.createElement('button'), n = document.createElement('b'), e = document.createElement('i'), s = document.createElement('span'); b.className = cls; b.dataset.l = k; b.dataset.q = bare(LANGS[k]) + ' ' + bare(ENGLISH[k]); n.textContent = LANGS[k]; n.lang = tag(k); e.textContent = LANGS[k] === ENGLISH[k] ? '' : ENGLISH[k]; s.textContent = info; if (k === now) b.setAttribute('aria-current', 'true'); b.append(n, e, s); b.onclick = () => { $('sheet').close(); onPick(k); }; return b; })); sift();
}
const byName = (a, b) => ENGLISH[a].localeCompare(ENGLISH[b]);
function openSheet(title) { $('sheetTitle').textContent = title; $('find').value = ''; sift(); $('sheet').showModal(); $('sheet').scrollTop = 0; $('langs').querySelector('[aria-current]')?.focus({ preventScroll: true }); }
$('find').oninput = () => { sift(); $('sheet').scrollTop = 0; }; $('find').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('langs').querySelector('button:not([hidden])')?.focus(); } };
$('shut').onclick = () => $('sheet').close(); $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };

/* Pi */
let cfg = { price: 1, test: true }, piUser = null, piStarted = false;
const config = fetch('/api/config').then(r => r.json()).then(c => { cfg = c; }).catch(() => {});
const later = (p, ms, why) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(why)), ms))]);
const post = async (path, body, token) => { const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }); return r.json(); };
// Tells the server a payment went through. Tries for a while, because Pi can take a moment to confirm.
async function settle(id, txid) { let r; for (let i = 0; i < 8; i++) { r = await post('/api/pi/complete', { id, txid }).catch(() => ({ wait: true, why: 'No connection' })); if (!r.wait) return r; await new Promise(z => setTimeout(z, 1500 + i * 1000)); } return r; }
async function signIn() {
  if (piUser) return piUser; await config;
  if (!window.Pi || !(/PiBrowser/i.test(navigator.userAgent) || (cfg.sandbox && window.top !== window))) throw new Error('Please open One Mic in Pi Browser to continue.');
  if (!piStarted) { window.Pi.init({ version: '2.0', sandbox: !!cfg.sandbox }); piStarted = true; }
  piUser = await later(window.Pi.authenticate(['username', 'payments'], p => { if (p?.transaction?.txid) settle(p.identifier, p.transaction.txid); }), 90000, 'Pi sign-in did not finish. Please try again.'); return piUser;
}
async function unlock(room, lang, say) {
  await config; if (cfg.dev && window.top === window) { const j = await post(`/api/rooms/${room}/dev-open`, { lang }); if (!j.ok) throw new Error(j.why || 'That did not work.'); return; }
  say('Signing in with Pi…'); const me = await signIn(), token = me.accessToken, can = await post('/api/pi/ready', { room, lang }, token); if (!can.ok) { if (/sign in/.test(can.why || '')) piUser = null; throw new Error(can.why || can.error); }
  if (can.credit > 0) { const j = await post('/api/pi/credit', { room, lang }, token); if (!j.ok) throw new Error(j.why); return; }
  say('Waiting for you to approve in Pi…');
  await new Promise((yes, no) => window.Pi.createPayment({ amount: cfg.price, memo: `Open ${ENGLISH[lang]} for everyone in room ${room}`, metadata: { room, lang } }, {
    onReadyForServerApproval: async id => { const r = await post('/api/pi/approve', { id }, token).catch(() => ({ why: 'No connection. You were not charged.' })); if (!r.ok) no(new Error(r.why)); },
    onReadyForServerCompletion: async (id, txid) => { say('Payment sent. Confirming…'); const r = await settle(id, txid); if (r.opened) yes(); else no(new Error(r.credit ? 'This room closed before your payment arrived. You have a free unlock for your next room.' : 'Your payment is not confirmed yet. Tap again later; you will not pay twice.')); },
    onCancel: () => no(new Error('Cancelled. You were not charged.')), onError: e => no(new Error(e?.message || 'The payment did not work.')) }));
}

// A connection that comes back by itself after a drop.
function connect(path, onMsg, onState) {
  const c = { ws: null, tries: 0, off: false, up: false };
  const go = () => {
    if (c.off) return; let ws, last = Date.now(); const again = () => setTimeout(go, Math.min(5000, 500 * 2 ** c.tries++));
    try { ws = c.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + path()); } catch { return again(); }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => { c.ever = true; c.tries = 0; c.up = true; onState('up'); };
    ws.onmessage = e => { last = Date.now(); onMsg(JSON.parse(e.data)); };
    const beat = setInterval(() => { if (ws.readyState !== 1) return; if (Date.now() - last > 25000) return ws.close(); ws.send('{"type":"ping"}'); }, 10000);
    ws.onclose = e => { clearInterval(beat); if (c.ws !== ws) return; c.up = false; if (c.off) return; if (e.code === 4001) { c.off = true; return onState('moved'); } if (e.reason === 'Room deleted') { c.off = true; return onState('gone'); }
      if (!c.ever && c.tries >= 4) { c.off = true; return onState('gone'); } onState('down'); again(); };
  };
  c.send = m => { if (c.ws && c.ws.readyState === 1) { c.ws.send(m instanceof ArrayBuffer ? m : JSON.stringify(m)); return true; } return false; };
  go(); return c;
}

/* Home */
// Leaves a room from any screen. The invite in the address goes too, so a reload stays on the home page.
const goHome = () => { history.pushState(null, '', location.pathname); route(); };
for (const i of ['hostBack', 'hostHome', 'listenBack', 'overHome']) $(i).onclick = goHome;
// The server says whether Pi payments are switched on.
const payOn = () => cfg.pay !== false || !!cfg.dev;
$('try').onclick = () => { location.hash = 'sample'; };
$('resume').onclick = () => { location.hash = 'speak/' + store.get('room'); };
async function make() {
  $('make').disabled = true; $('homeMsg').textContent = '';
  try { await config; const t = cfg.signin ? (await signIn()).accessToken : '', r = await fetch('/api/rooms', { method: 'POST', headers: t ? { authorization: 'Bearer ' + t } : {} }), j = await r.json(); if (!r.ok) throw new Error(j.error); store.set('host:' + j.code, j.key); location.hash = 'speak/' + j.code; }
  catch (e) { $('homeMsg').textContent = e instanceof TypeError ? 'No connection. Please try again.' : e.message; }
  $('make').disabled = false;
}
$('make').onclick = make;
$('join').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toLowerCase(); if (/^[a-z0-9]{6}$/.test(c)) location.hash = c; else $('homeMsg').textContent = 'A room code has 6 letters and numbers.'; };

const SAY = [
  ['Good evening, everyone', { fr: 'Bonsoir à tous', ko: '여러분, 안녕하세요', pt: 'Boa noite a todos', yo: 'Ẹ kú alẹ́, gbogbo yín', vi: 'Chào buổi tối mọi người', es: 'Buenas noches a todos' }],
  ['Welcome, everyone', { fr: 'Bienvenue à tous', ko: '모두 환영합니다', pt: 'Bem-vindos a todos', yo: 'Ẹ káàbọ̀, gbogbo yín', vi: 'Chào mừng mọi người', es: 'Bienvenidos a todos' }],
  ['Any questions?', { fr: 'Des questions ?', ko: '질문 있으신가요?', pt: 'Alguma pergunta?', yo: 'Ṣé ẹ ní ìbéèrè?', vi: 'Có câu hỏi nào không?', es: '¿Alguna pregunta?' }]];
// The home picture: a sentence is spoken on the black line, runs round the bend and comes out in six languages.
function home() {
  show('home'); const mine = store.get('room'); $('homeMsg').textContent = ''; $('resume').hidden = !(mine && store.get('host:' + mine)); $('resume').textContent = 'Go back to your room ' + mine; config.then(() => { if (!payOn()) $('homePay').textContent = 'Reading the speaker’s own words is free. Opening other languages is not switched on yet.'; if (cfg.full) { $('trialText').textContent = `Test version: Test Pi only, and a room lasts ${cfg.minutes} minutes. For a real meeting, use`; $('trialLink').href = cfg.full; $('trialLink').textContent = cfg.full.replace('https://', ''); $('trial').hidden = false; $('homePay').hidden = true; } });
  const box = $('hero'), bar = box.querySelector('.bar'), bands = box.querySelector('.bands'), ids = Object.keys(SAY[0][1]); let n = 0, timers = [], beat;
  bands.replaceChildren(...ids.map(l => { const p = el('l-' + l, ''), b = document.createElement('b'); p.dataset.id = p.lang = l; b.textContent = SAY[0][1][l]; p.append(b); return p; })); bar.textContent = SAY[0][0];
  const r = cloth(box); r.set(ids.map(id => ({ id, cls: 'l-' + id, w: 1 }))); r.voice(SAY[0][0]); ids.forEach(l => r.words(l, SAY[0][1][l]));
  const later = (ms, f) => timers.push(setTimeout(f, ms));
  const say = first => {
    timers = []; const [src, out] = SAY[n++ % SAY.length], words = src.split(' ');
    if (!first) { bar.replaceChildren(); words.forEach((w, i) => later(i * 210, () => { const s = document.createElement('span'); s.textContent = w; bar.append(s); r.voice(words.slice(0, i + 1).join(' ')); })); }
    const t0 = performance.now(), long = 500 + words.length * 330; clearInterval(beat); beat = setInterval(() => { const t = performance.now() - t0; if (t > long) { r.level(0); return clearInterval(beat); } r.level(.45 + .55 * Math.abs(Math.sin(t / 118) * Math.sin(t / 371 + 1))); }, 40);
    if (!first) ids.forEach((l, i) => later(850 + i * 95, () => { const b = bands.children[i].firstChild; b.textContent = out[l]; again(b, 'in'); r.words(l, out[l], '', true); }));
    later(long + 3300, () => say());
  };
  if (!calm.matches) say(true);
  return () => { timers.forEach(clearTimeout); clearInterval(beat); r.stop(); };
}

/* Speaker */
// A QR code drawn as one shape, with three coloured eyes.
async function drawQR(url) {
  const { default: qrcode, qrcode: named } = await import('/qr.js'), q = (qrcode || named)(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), S = 'http://www.w3.org/2000/svg', svg = document.createElementNS(S, 'svg'); svg.setAttribute('viewBox', `0 0 ${n} ${n}`); svg.setAttribute('shape-rendering', 'crispEdges');
  const eye = [[2, 2, '#2350e6'], [n - 5, 2, '#d92f11'], [2, n - 5, '#00805a']], inEye = (x, y) => eye.some(([a, b]) => x >= a && x < a + 3 && y >= b && y < b + 3); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x) && !inEye(x, y)) d += `M${x} ${y}h1v1h-1z`;
  const add = (d, c) => { const p = document.createElementNS(S, 'path'); p.setAttribute('d', d); p.setAttribute('fill', c); svg.append(p); }; add(d, '#14161a'); for (const [x, y, c] of eye) add(`M${x} ${y}h3v3h-3z`, c); $('qr').replaceChildren(svg);
}
function speaker(code, key) {
  show('host'); store.set('room', code); $('hostCode').textContent = code; $('host').classList.remove('live', 'ask', 'said', 'over'); $('hostHome').hidden = true; $('hostText').replaceChildren(); $('hostMsg').textContent = ''; $('finish').disabled = $('mic').disabled = false;
  let on = false, audio = null, lock = null, wait = [], now = null, last = 0, from = 'en', fixed = false, asked = false, opened = {};
  const url = () => (cfg.share || location.origin) + '/?room=' + code; config.then(() => drawQR(url())).catch(() => { $('qr').hidden = true; });
  const box = $('hostRibbon'), bands = box.querySelector('.bands'), ribbon = cloth(box, { band: 62 }), names = {}, shown = {}; bands.replaceChildren();
  const wideText = () => innerWidth < 900 ? 27 : 64, short = t => { const n = wideText(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };
  // A new sentence shows on its ribbon for a few seconds, then the language name comes back.
  const said = (l, t) => { if (!names[l]) return; clearTimeout(shown[l]); ribbon.words(l, short(t), '', true); shown[l] = setTimeout(() => { shown[l] = 0; if (names[l]) ribbon.words(l, ...names[l], true); }, 5200); };
  // Black is the speaker's own words, colour is open, grey is someone waiting for a language nobody has opened.
  const stripes = m => {
    const r = m.readers || {}, open = Object.keys(m.open), wait = Object.keys(r).filter(l => l !== from && !m.open[l]).sort((a, b) => r[b] - r[a]).slice(0, Math.max(1, 5 - open.length));
    const list = [[from, 'l-voice', 1, 'reading'], ...open.map(l => [l, 'l-' + l, 1, 'reading']), ...wait.map(l => [l, 'idle', .7, 'waiting'])];
    for (const [id, cls, , word] of list) { let p = bands.querySelector(`[data-id="${id}"]`); if (!p) { p = el('', ''); p.dataset.id = id; const b = document.createElement('b'), n = document.createElement('span'); b.textContent = LANGS[id]; b.lang = tag(id); n.className = 'n'; p.append(b, n); bands.append(p); } p.className = cls; p.lastChild.textContent = r[id] ? `${r[id]} ${word}` : word === 'reading' ? 'open' : ''; }
    for (const p of [...bands.children]) if (!list.some(x => x[0] === p.dataset.id)) p.remove();
    bands.querySelector(`[data-id="${from}"]`).lastChild.textContent = r[from] ? `${r[from]} reading` : 'your own words';
    ribbon.set(list.map(([id, cls, w]) => ({ id, cls, w }))); for (const k in names) delete names[k]; for (const [id] of list) { const p = bands.querySelector(`[data-id="${id}"]`); names[id] = [LANGS[id], p.lastChild.textContent]; if (!shown[id]) ribbon.words(id, ...names[id]); }
    $('hostOpen').textContent = open.length || m.ended ? '' : !payOn() ? 'Opening other languages is not switched on yet.' : wait.length ? `Someone is waiting for ${ENGLISH[wait[0]]}. Anyone in the room can open it for everyone.` : 'No language is open yet. Anyone in the room can open one for everyone.';
  };
  const bar = t => { box.querySelector('.bar').textContent = t; ribbon.voice(t); }; bar('Your voice'); $('invite').onclick = () => { $('inviteText').textContent = $('host').classList.toggle('ask') ? 'Hide' : 'Code'; };
  const msg = (t, ok) => { $('hostMsg').textContent = t; $('hostMsg').classList.toggle('ok', !!ok); };
  // Nothing more can be done in this room, so the only button left is the way home.
  const over = t => { msg(t, true); store.set('room', ''); $('host').classList.add('over'); $('hostOpen').textContent = ''; $('hostHome').hidden = false; };
  const link = connect(() => `/ws/${code}?role=host&key=${key}&since=${last}`, m => {
    if (m.type === 'state') {
      from = m.from || 'en'; fixed = m.fixed; opened = m.open;
      // The language chosen last time is used again in a new room.
      if (!asked) { asked = true; const s = store.get('speak'); if (!fixed && s !== from && SPOKEN.includes(s)) link.send({ type: 'from', lang: s }); }
      $('speakIn').hidden = fixed; $('speakName').textContent = LANGS[from]; $('speakName').lang = tag(from); $('hostText').lang = tag(from); $('hostText').dir = dir(from);
      $('hostCount').textContent = m.listeners ? m.listeners + ' reading' : 'No readers yet';
      stripes(m);
      if (m.ended) { off(); over('This room has ended.'); } else if (on) { msg('', true); bar(m.live ? 'You’re live' : 'Connecting…'); }
    } else if (m.type === 'history') { for (const i of m.items) line(i.id, i.src); }
    else if (m.type === 'caption') line(m.id, m.src);
    else if (m.type === 'partial') { if (!now) now = el('now', ''); now.textContent = m.text; if (m.text && on) { const w = m.text.split(' ').slice(-4).join(' ').slice(-34); ribbon.voice(w); } if (m.text) { $('host').classList.add('said'); $('hostText').append(now); } else now.remove(); down(); }
    else if (m.type === 'opened') flood(m.lang, m.who);
    else if (m.type === 'said') { for (const l in m.text) said(l, m.text[l]); }
    else if (m.type === 'problem') { off(); msg(m.text); }
  }, s => {
    if (s === 'up') { if (on) { link.send({ type: 'start' }); for (const b of wait) link.send(b); wait = []; } }
    else if (s === 'down') { if (on) msg('Connection lost. Keep speaking, it is coming back…'); }
    else { off(); if (s === 'moved') { msg('This room is open in another window.'); $('mic').disabled = true; } else over('This room is no longer available.'); }
  });
  const down = () => { $('hostText').scrollTop = 1e9; };
  const line = (id, t) => { if (id <= last) return; last = id; $('host').classList.add('said'); const p = el('', t); now && now.isConnected ? now.before(p) : $('hostText').append(p); down(); };
  const wake = async () => { try { lock = await navigator.wakeLock.request('screen'); return true; } catch { return false; } };
  async function start() {
    if (on) return stop(); $('mic').disabled = true; const awake = wake(); msg('', true); bar('Starting…'); wait = [];
    try {
      const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), run = ctx.resume(); audio = { ctx };
      audio.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
      await run; await ctx.audioWorklet.addModule('/mic.js'); const node = audio.node = new AudioWorkletNode(ctx, 'mic'), quiet = ctx.createGain(); quiet.gain.value = 0;
      node.port.onmessage = e => { if (!on) return; const [b, peak] = e.data; const v = peak < .012 ? 0 : Math.min(1, Math.sqrt(peak) * 1.25); ribbon.level(v); $('mic').style.setProperty('--v', v.toFixed(2));
        if (link.up && !wait.length) link.send(b); else { wait.push(b); if (wait.length > 150) wait.shift(); } };
      audio.stream.getAudioTracks()[0].onended = () => { if (on) { off(); link.send({ type: 'stop' }); msg('Your phone stopped the microphone. Tap Start speaking to continue.'); } };
      ctx.onstatechange = () => { if (on && ctx.state !== 'running') ctx.resume().catch(() => {}); };
      on = true; link.send({ type: 'start' }); ctx.createMediaStreamSource(audio.stream).connect(node); node.connect(quiet); quiet.connect(ctx.destination);
      $('micText').textContent = 'Stop'; $('mic').classList.add('on'); $('inviteText').textContent = 'Code'; $('host').classList.add('live'); $('host').classList.remove('ask'); if (!await awake) msg('Keep your screen on while you speak.', true);
    } catch (e) { off(); msg(e.name === 'NotAllowedError' ? 'One Mic needs your microphone. Allow it, then try again.' : 'The microphone did not start: ' + e.message); }
    $('mic').disabled = false;
  }
  function off() { on = false; if (audio) { audio.stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); audio.ctx?.close().catch(() => {}); audio = null; } lock?.release().catch(() => {}); lock = null; ribbon.level(0); bar('Your voice'); $('micText').textContent = 'Start speaking'; $('mic').classList.remove('on'); $('host').classList.remove('live', 'ask'); }
  function stop() { off(); link.send({ type: 'stop' }); bar('Paused'); msg('', true); }
  const seen = () => { if (!document.hidden && on) { wake(); audio?.ctx.resume().catch(() => {}); } }; document.addEventListener('visibilitychange', seen);
  $('speakIn').onclick = () => { rows(SPOKEN.filter(k => !opened[k]).sort((a, b) => (b === from) - (a === from) || byName(a, b)).map(k => [k, k === from ? 'l-voice' : 'l-' + k, '']), from, k => { store.set('speak', k); link.send({ type: 'from', lang: k }); }); openSheet('I will speak'); };
  $('mic').onclick = start; $('finish').onclick = () => { const b = $('finish'); if (b.dataset.sure) { off(); link.send({ type: 'end' }); $('finishText').textContent = 'End room'; delete b.dataset.sure; return; } b.dataset.sure = 1; $('finishText').textContent = 'Tap again'; setTimeout(() => { delete b.dataset.sure; $('finishText').textContent = 'End room'; }, 4000); };
  $('copy').onclick = async () => {
    const u = url(), text = 'Read along live in your own language: ' + u, done = t => { $('copyText').textContent = t; setTimeout(() => { $('copyText').textContent = 'Share link'; }, 1800); };
    try { if (piStarted && window.Pi.openShareDialog) return void window.Pi.openShareDialog('One Mic', text); } catch {}
    if (navigator.share && matchMedia('(pointer: coarse)').matches) try { return await navigator.share({ title: 'One Mic', text: 'Read along live in your own language', url: u }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); done('Link copied'); } catch { msg(u, true); }
  };
  return () => { off(); if ($('sheet').open) $('sheet').close(); Object.values(shown).forEach(clearTimeout); ribbon.stop(); link.off = true; link.ws?.close(); document.removeEventListener('visibilitychange', seen); };
}

// The sample room plays a written speech on this phone. Nothing is sent, and opening a language is free.
function sample(onMsg, onState) {
  const now = () => Date.now(), open = {}, said = [], timers = new Set(), c = { up: true, off: false }; let lang = 'en', live = true, ended = false, lines = [];
  const at = (ms, f) => { const t = setTimeout(() => { timers.delete(t); if (!c.off) f(); }, ms); timers.add(t); };
  const state = () => onMsg({ type: 'state', from: 'en', live, ended, open: { ...open }, listeners: 6, readers: {} });
  const history = () => onMsg({ type: 'history', lang, since: 0, items: said.map(i => ({ id: i + 1, src: lines[i].src, text: open[lang] ? lines[i].text[lang] : null })) });
  c.open = (l, who) => { open[l] = { until: now() + 36e5, who }; state(); onMsg({ type: 'opened', lang: l, who }); said.forEach((i, n) => at(500 + n * 260, () => lang === l && onMsg({ type: 'text', id: i + 1, lang: l, text: lines[i].text[l] }))); };
  c.send = m => { if (m.type === 'lang') { lang = m.lang; history(); } };
  const say = i => {
    if (i === lines.length) return at(3500, () => { live = false; ended = true; state(); }); const words = lines[i].src.split(' ');
    words.forEach((w, n) => at(n * 250, () => onMsg({ type: 'partial', text: words.slice(0, n + 1).join(' ') })));
    at(words.length * 250 + 250, () => { said.push(i); onMsg({ type: 'partial', text: '' }); onMsg({ type: 'caption', id: i + 1, src: lines[i].src }); const l = lang; if (open[l]) at(900, () => lang === l && onMsg({ type: 'text', id: i + 1, lang: l, text: lines[i].text[l] })); });
    if (i === 3 && !open.es) at(1200, () => open.es || c.open('es', 'Someone else')); at(words.length * 250 + 1900, () => say(i + 1));
  };
  import('/sample.js').then(m => { lines = m.SAMPLE; if (c.off) return; onState('up'); state(); at(1600, () => say(0)); }).catch(() => onState('gone')); c.ws = { close: () => timers.forEach(clearTimeout) }; return c;
}

/* Listener */
function listener(code, demo) {
  show('listen'); const feed = $('feed'); feed.replaceChildren(); $('note').hidden = $('over').hidden = true; $('empty').hidden = false; $('intro').textContent = demo ? 'This is a sample. Nobody is speaking: the speech was written for it, and One Mic translated it. Tap the language name above to change it.' : `Room ${code}. Captions are automatic and can be wrong.`; $('overTitle').textContent = demo ? 'That was the sample' : 'This room has ended'; $('overText').textContent = demo ? 'Open One Mic in Pi Browser to start a room with your own voice.' : 'You can still read the text here. It is deleted 24 hours after the end.'; const edge = silk ? null : new Edge($('edge')), veil = silk?.open($('top'), { mode: 'cloth', cls: 'l-voice', idle: 5, fps: 40, decay: true }); veil?.set([{ id: 'veil', cls: 'l-voice', w: 1 }]);
  const saved = store.get('lang'), phone = fromPhone(navigator.language); let lang = LANGS[saved] ? saved : phone || 'en', from = 'en';
  const color = k => k === from ? 'l-voice' : 'l-' + k;
  let open = {}, ended = false, last = 0, now = null, noteT; const lines = new Map();
  const have = () => { let n = last; if (isOpen()) for (const [id, l] of lines) if (!l.text) n = Math.min(n, id - 1); return n; };
  const isOpen = () => lang !== from && !!open[lang];
  const near = () => window.innerHeight + window.scrollY > document.body.scrollHeight - 160;
  const follow = was => { if (was) window.scrollTo(0, document.body.scrollHeight); else $('latest').hidden = false; };
  const paint = l => { l.p.className = l.failed ? '' : l.wait ? 'wait' : l.fresh ? 'fresh' : ''; const k = l.text ? lang : from; l.p.lang = tag(k); l.p.dir = dir(k); if (l.fresh && l.text && !calm.matches) { l.fresh = false; rise(l.p, l.text); } else l.p.textContent = l.text || l.src; };
  // Translated words come up one after another.
  const rise = (p, t) => { let i = 0; p.replaceChildren(...t.split(/(\s+)/).map(w => { if (!w.trim()) return w; const s = document.createElement('span'); s.className = 'w'; s.textContent = w; s.style.animationDelay = Math.min(700, i++ * 34) + 'ms'; return s; })); };
  const add = i => { let l = lines.get(i.id); if (!l) { l = { p: el('', '') }; lines.set(i.id, l); $('empty').hidden = true; now && now.isConnected ? now.before(l.p) : feed.append(l.p); } l.src = i.src; if (i.text) l.text = i.text; l.wait = isOpen() && !l.text; paint(l); last = Math.max(last, i.id); };
  const canPay = () => demo || payOn(), price = () => demo ? 'free here' : `${cfg.price} ${cfg.test ? 'test ' : ''}Pi`, left = u => Math.max(1, Math.round((u - Date.now()) / 6e4));
  const names = () => {
    $('langName').textContent = LANGS[lang]; $('langName').lang = tag(lang); $('lang').setAttribute('aria-label', `Read in ${ENGLISH[lang]}. Change language`);
    const t = $('top'), cls = isOpen() ? 'l-' + lang : 'l-voice'; if (t.className !== cls) { t.className = cls; feed.className = 'feed ' + cls; veil?.dress(cls); if (edge) { edge.tint(); setTimeout(() => { edge.tint(); edge.draw(); }, 380); } }
    // First the free one, then the open ones, the one being read and the phone's own, then the rest by name.
    const rank = k => k === from ? 0 : open[k] ? 1 : k === lang ? 2 : k === phone ? 3 : 4;
    rows(Object.keys(LANGS).sort((a, b) => rank(a) - rank(b) || byName(a, b)).map(k => [k, color(k), k === from ? 'Speaker’s words, free' : open[k] ? `Open, ${left(open[k].until)} min left` : canPay() ? price() : 'Not yet']), lang, pick);
  };
  const door = () => {
    const shut = lang !== from && !open[lang] && !ended; $('lock').hidden = !shut; if (!shut) return;
    $('lock').className = 'l-' + lang + (DARK_TEXT.includes(lang) ? ' dim' : ''); $('lockTitle').textContent = `Open ${ENGLISH[lang]} for the whole room`; $('lockText').textContent = `For now you are reading the speaker’s own words. One payment gives everyone here ${ENGLISH[lang]} for an hour. The room will see your Pi username.`; if (demo) $('lockText').textContent = `For now you are reading the speaker’s own words. In a real room, one payment in Pi gives everyone ${ENGLISH[lang]} for an hour. In this sample it is free.`; $('unlock').textContent = `Open ${ENGLISH[lang]} · ${price()}`; $('unlock').hidden = !canPay(); if (!canPay()) { $('lockTitle').textContent = `${ENGLISH[lang]} is not available yet`; $('lockText').textContent = 'Opening languages is not switched on yet. You are reading the speaker’s own words, which is free.'; }
  };
  const heard = m => {
    const was = near();
    if (m.type === 'state') { const had = isOpen(); open = m.open; from = m.from || 'en'; ended = m.ended; $('over').hidden = !ended; names(); door(); if (had !== isOpen()) for (const l of lines.values()) { l.wait = isOpen() && !l.text; paint(l); } $('listenState').textContent = m.ended ? (demo ? 'Finished' : 'Room ended') : m.live ? (demo ? 'Sample' : 'Live') : 'Not started'; if (m.ended) $('empty').hidden = true; else $('empty').textContent = m.live ? 'You’re in. Listening now.' : 'You’re in. The words will appear here when the speaker starts.'; if (!m.live) (veil || edge).level(0); }
    else if (m.type === 'history') { if (m.lang !== lang) return; if (!m.since) { feed.replaceChildren(); lines.clear(); } m.items.forEach(add); follow(true); }
    else if (m.type === 'caption') { add(m); follow(was); }
    else if (m.type === 'text' && m.lang === lang) { const l = lines.get(m.id); if (l) { l.text = m.text; l.failed = m.failed; l.wait = false; l.fresh = !m.failed; paint(l); follow(was); } }
    else if (m.type === 'partial') { if (!now) now = el('now', ''); now.textContent = m.text; now.lang = tag(from); now.dir = dir(from); if (m.text) { $('empty').hidden = true; (veil || edge).level(.95); feed.append(now); } else now.remove(); follow(was); }
    else if (m.type === 'opened') { flood(m.lang, m.who); $('note').className = 'l-' + m.lang; $('note').textContent = `${m.who} opened ${ENGLISH[m.lang]} for everyone`; $('note').hidden = false; clearTimeout(noteT); noteT = setTimeout(() => $('note').hidden = true, 8000); }
  }, changed = s => { if (s !== 'up') $('listenState').textContent = s === 'down' ? 'Reconnecting…' : 'Not available'; if (s === 'gone' && !lines.size) { $('empty').textContent = 'This room is not available. Check the code with the speaker.'; } };
  const link = demo ? sample(heard, changed) : connect(() => `/ws/${code}?role=listener&lang=${lang}&since=${have()}`, heard, changed); if (demo && lang !== from) link.send({ type: 'lang', lang });
  function pick(l) { if (l === lang) return; lang = l; store.set('lang', lang); last = 0; feed.replaceChildren(); lines.clear(); now = null; $('lockMsg').textContent = ''; names(); door(); link.send({ type: 'lang', lang }); }
  $('lang').onclick = () => { names(); openSheet('Read in'); };
  let size = +store.get('size') || 0; const sized = () => { feed.parentNode.classList.remove('s1', 's2'); if (size) feed.parentNode.classList.add('s' + size); }; sized(); $('bigger').onclick = () => { const was = near(); size = (size + 1) % 3; store.set('size', size); sized(); follow(was); };
  $('unlock').onclick = async () => { $('unlock').disabled = true; const say = t => { $('lockMsg').textContent = t; }; say(''); try { if (demo) link.open(lang, 'You'); else await unlock(code, lang, say); say(''); } catch (e) { $('lockMsg').textContent = e.message; } $('unlock').disabled = false; };
  $('latest').onclick = () => window.scrollTo(0, document.body.scrollHeight);
  const scrolled = () => { if (near()) $('latest').hidden = true; }; window.addEventListener('scroll', scrolled, { passive: true }); names(); door(); config.then(() => { names(); door(); });
  return () => { (veil || edge).stop(); if ($('sheet').open) $('sheet').close(); link.off = true; link.ws?.close(); window.removeEventListener('scroll', scrolled); };
}

let leave = null;
function route() {
  leave?.(); leave = null; const h = location.hash.slice(1), s = h.match(/^speak\/([a-z0-9]{6})$/);
  if (s) { const key = store.get('host:' + s[1]); if (key) return leave = speaker(s[1], key); location.hash = s[1]; return; }
  if (h === 'sample') return leave = listener('', true); if (/^[a-z0-9]{6}$/.test(h)) return leave = listener(h); leave = home();
}
const invited = new URLSearchParams(location.search).get('room'); if (/^[a-z0-9]{6}$/.test(invited || '') && !location.hash) history.replaceState(null, '', location.pathname + '#' + invited);
addEventListener('hashchange', route); route();
