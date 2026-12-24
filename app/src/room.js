import { DurableObject } from 'cloudflare:workers';
import { Sentences } from './text.js';
import { has, SPOKEN, tag } from '../public/langs.js';
import { translate } from './translate.js';
import { clean } from './clean.js';
const DAY = 864e5, HOUR = 36e5, MAX_OPEN = 5;
const KEYTERMS = ['Pi', 'KYC', 'mainnet', 'passphrase', 'Pi Network', 'Pioneers'];
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); };

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.stt = null; this.queue = []; this.partial = '';
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS caps(id INTEGER PRIMARY KEY AUTOINCREMENT, src TEXT, at INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS tr(id INTEGER, lang TEXT, text TEXT, PRIMARY KEY(id, lang))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS paid(id TEXT PRIMARY KEY, until INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS open(lang TEXT PRIMARY KEY, until INTEGER, who TEXT)');
    this.sen = new Sentences({ lang: this.from() });
  }
  // The language the speaker talks in. Reading it is free.
  from() { return this.get('from') || 'en'; }
  get(k) { const r = this.sql.exec('SELECT v FROM meta WHERE k=?', k).toArray()[0]; return r ? JSON.parse(r.v) : null; }
  set(k, v) { this.sql.exec('INSERT OR REPLACE INTO meta VALUES(?,?)', k, JSON.stringify(v)); }
  async create(code, key, uid) {
    if (this.get('key')) return false;
    this.set('code', code); this.set('key', key); this.set('used', 0); this.set('made', Date.now()); if (uid) this.set('uid', uid);
    await this.ctx.storage.setAlarm(Date.now() + DAY); return true;
  }
  // Once words are written down, or that language is paid for, the speaker's language stays as it is.
  fixed() { return !!this.want || !!this.get('ended') || !!this.sql.exec('SELECT id FROM caps LIMIT 1').toArray()[0]; }
  speak(lang) { if (SPOKEN.includes(lang) && !this.fixed() && !this.langs()[lang]) { this.set('from', lang); this.sen = new Sentences({ lang }); } this.all(this.state()); }
  langs() { const now = Date.now(), o = {}; for (const r of this.sql.exec('SELECT * FROM open')) if (r.until > now) o[r.lang] = { until: r.until, who: r.who }; return o; }
  readers() { const o = {}; for (const ws of this.ctx.getWebSockets('listener')) { const l = ws.deserializeAttachment()?.lang; if (l) o[l] = (o[l] || 0) + 1; } return o; }
  state() { return { type: 'state', from: this.from(), fixed: this.fixed(), live: !!this.stt, ended: !!this.get('ended'), open: this.langs(), listeners: this.ctx.getWebSockets('listener').length, readers: this.readers(), left: Math.max(0, +this.env.ROOM_MINUTES * 60 - (this.get('used') || 0)) }; }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch {} }
  all(m) { for (const ws of this.ctx.getWebSockets()) this.send(ws, m); }

  async fetch(req) {
    const q = new URL(req.url).searchParams, role = q.get('role') === 'host' ? 'host' : 'listener';
    if (!this.get('key')) return new Response('No such room', { status: 404 });
    if (role === 'host' && q.get('key') !== this.get('key')) return new Response('Not your room', { status: 403 });
    if (role === 'listener' && this.ctx.getWebSockets('listener').length >= +this.env.MAX_LISTENERS) return new Response('Room is full', { status: 429 });
    const [client, server] = Object.values(new WebSocketPair());
    if (role === 'host') for (const old of this.ctx.getWebSockets('host')) try { old.close(4001, 'Opened somewhere else'); } catch {}
    this.ctx.acceptWebSocket(server, [role]);
    const lang = has(q.get('lang')) ? q.get('lang') : this.from();
    server.serializeAttachment({ role, lang });
    this.send(server, this.state()); this.history(server, role === 'host' ? this.from() : lang, +q.get('since') || 0);
    this.all(this.state());
    return new Response(null, { status: 101, webSocket: client });
  }
  // Past captions. A locked language gets the speaker's own words, which are free.
  history(ws, lang, since = 0) {
    const rows = this.sql.exec('SELECT c.id, c.src, t.text FROM caps c LEFT JOIN tr t ON t.id=c.id AND t.lang=? WHERE c.id>? ORDER BY c.id', lang, since).toArray();
    const mine = lang !== this.from() && !!this.langs()[lang];
    this.send(ws, { type: 'history', lang, since, items: rows.map(r => ({ id: r.id, src: r.src, text: mine ? r.text : null })) });
  }
  async webSocketMessage(ws, m) {
    const me = ws.deserializeAttachment();
    if (typeof m !== 'string') { if (me.role === 'host' && m.byteLength <= 32000) this.audio(m); return; }
    let j; try { j = JSON.parse(m); } catch { return; }
    if (j.type === 'ping') return this.send(ws, { type: 'pong' });
    if (me.role === 'host') { if (j.type === 'start') return this.start(); if (j.type === 'stop') return this.stop(); if (j.type === 'end') return this.end(); if (j.type === 'from') return this.speak(j.lang); }
    else if (j.type === 'lang' && has(j.lang)) { ws.serializeAttachment({ ...me, lang: j.lang }); this.history(ws, j.lang); this.all(this.state()); }
  }
  async webSocketClose(ws) { try { ws.close(); } catch {} const me = ws.deserializeAttachment(); if (me.role === 'host' && this.ctx.getWebSockets('host').filter(x => x !== ws).length === 0 && this.want) { clearTimeout(this.grace); this.grace = setTimeout(() => this.stop(), 15000); } this.all(this.state()); }
  async webSocketError(ws) { return this.webSocketClose(ws); }

  async start() {
    clearTimeout(this.grace); if (this.want) return this.all(this.state()); if (this.get('ended')) return this.all(this.state());
    this.want = true; this.tries = 0; this.queue = []; await this.listen();
  }
  problem(text) { for (const ws of this.ctx.getWebSockets('host')) this.send(ws, { type: 'problem', text }); }
  async listen() {
    if (!this.want) return;
    if ((this.get('used') || 0) >= +this.env.ROOM_MINUTES * 60) { this.problem(this.env.FULL_URL ? `Test rooms last ${this.env.ROOM_MINUTES} minutes. Use the full One Mic for a real meeting.` : 'This room has used its full time.'); return this.end(); }
    const full = await this.spend(); if (full) { this.want = false; this.problem(full); return this.all(this.state()); }
    const q = new URLSearchParams({ model_id: 'scribe_v3_live', audio_format: 'pcm_16000', commit_strategy: 'vad', vad_silence_threshold_secs: '0.8', language_code: tag(this.from()).split('-')[0] });
    for (const k of KEYTERMS) q.append('keyterms', k);
    let ws; try { const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text/realtime?' + q, { headers: { Upgrade: 'websocket', 'xi-api-key': this.env.ELEVENLABS_API_KEY } }); ws = r.webSocket; if (!ws) console.log('speech service refused', r.status); } catch (e) { console.log('speech service', e.name); }
    if (!ws) return this.retry();
    if (!this.want) { ws.accept(); ws.close(); return; }
    ws.accept(); const mine = ws;
    ws.addEventListener('message', e => { if (this.link !== mine) return; let m; try { m = JSON.parse(e.data); } catch { return; } this.heard(m, mine); });
    const gone = () => { if (this.link !== mine) return; this.link = this.stt = null; clearInterval(this.tick); this.flush(); if (this.want) this.retry(); else this.all(this.state()); };
    ws.addEventListener('close', gone); ws.addEventListener('error', gone); this.link = ws;
  }
  retry() {
    if (!this.want) return; if (++this.tries > 5) { this.want = false; this.problem('The speech service is not answering. Tap Start to try again.'); return this.all(this.state()); }
    setTimeout(() => this.listen(), 400 * 2 ** this.tries);
  }
  meter() { return this.env.METER.get(this.env.METER.idFromName('all')); }
  // Counts 30 seconds of speech, first for this person and then for everyone. Says why when a limit is reached.
  async spend() {
    const uid = this.get('uid'), mine = +this.env.PERSON_MINUTES;
    if (uid && mine && !await this.meter().add('seconds-' + uid, 30, mine * 60)) return `You have used your ${mine} minutes of speaking for today. Please try again tomorrow.`;
    return await this.meter().add('seconds', 30, +this.env.DAILY_MINUTES * 60) ? '' : 'One Mic has reached its limit for today. Please try again tomorrow.';
  }
  audio(buf) {
    if (!this.want) return;
    if (!this.stt) { this.queue.push(buf); if (this.queue.length > 150) this.queue.shift(); return; }
    try { this.stt.send(JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: b64(buf), sample_rate: 16000 })); } catch {}
  }
  heard(m, ws) {
    if (m.message_type === 'session_started') {
      this.stt = ws; this.tries = 0; this.sen.reset(); const q = this.queue; this.queue = []; q.forEach(b => this.audio(b));
      this.tick = setInterval(() => this.clock(), 10000); this.all(this.state());
    } else if (m.message_type === 'partial_transcript') { const { out, rest } = this.sen.partial(m.text || ''); out.forEach(s => this.caption(s)); if (m.text) clearTimeout(this.loose); this.live(rest); }
    else if (m.message_type === 'committed_transcript') { this.sen.commit(m.text || '').forEach(s => this.caption(s)); this.live(this.sen.carry); clearTimeout(this.loose); if (this.sen.carry) this.loose = setTimeout(() => { const s = this.sen.drop(); this.live(''); this.caption(s); }, 1500); }
    else if (/error|exceeded|limit|throttled|unaccepted/i.test(m.message_type)) console.log('speech service says', m.message_type);
  }
  flush() { clearTimeout(this.loose); const s = this.partial || this.sen.drop(); this.sen.carry = ''; this.sen.reset(); this.live(''); this.caption(s); }
  live(text) { text = clean(text, this.from()); if (text === this.partial) return; this.partial = text; this.all({ type: 'partial', text }); }
  async clock() {
    const used = (this.get('used') || 0) + 10; this.set('used', used);
    if (used >= +this.env.ROOM_MINUTES * 60) { this.problem(this.env.FULL_URL ? `Test rooms last ${this.env.ROOM_MINUTES} minutes. Use the full One Mic for a real meeting.` : 'This room has used its full time.'); return this.end(); }
    if (used % 30 === 0) { const full = await this.spend(); if (full) { this.problem(full); this.stop(); } }
  }
  caption(src) {
    src = clean(src.trim(), this.from()); if (!src) return;
    const id = this.sql.exec('INSERT INTO caps(src, at) VALUES(?,?) RETURNING id', src, Date.now()).one().id;
    this.all({ type: 'caption', id, src }); this.fill([{ id, src }], Object.keys(this.langs()));
  }
  async fill(items, langs) {
    if (!langs.length || !items.length) return;
    const before = this.sql.exec('SELECT src FROM caps WHERE id<? ORDER BY id DESC LIMIT 2', items[0].id).toArray().reverse().map(r => r.src);
    try {
      const out = await translate(this.env, items, langs, before, this.from());
      for (const it of items) for (const l of langs) this.sql.exec('INSERT OR REPLACE INTO tr VALUES(?,?,?)', it.id, l, out[it.id][l]);
      for (const ws of this.ctx.getWebSockets('listener')) { const { lang } = ws.deserializeAttachment(); if (langs.includes(lang)) for (const it of items) this.send(ws, { type: 'text', id: it.id, lang, text: out[it.id][lang] }); }
      // The speaker sees each new sentence arrive in every open language.
      if (items.length === 1) for (const ws of this.ctx.getWebSockets('host')) this.send(ws, { type: 'said', id: items[0].id, text: out[items[0].id] });
    } catch (e) { console.log(e.message); for (const ws of this.ctx.getWebSockets('listener')) { const { lang } = ws.deserializeAttachment(); if (langs.includes(lang)) for (const it of items) this.send(ws, { type: 'text', id: it.id, lang, failed: true }); } }
  }
  // Opens a language for everyone, or adds an hour if it is already open. Only called after payment is checked.
  canOpen(lang) {
    if (!has(lang)) return { ok: false, why: 'Unknown language' };
    if (lang === this.from()) return { ok: false, why: 'The speaker is speaking this language, so it is already free' };
    if (!this.get('key') || this.get('ended')) return { ok: false, why: 'This room has ended' };
    const now = this.langs(); return !now[lang] && Object.keys(now).length >= MAX_OPEN ? { ok: false, why: 'Five languages are already open' } : { ok: true };
  }
  async open(lang, who, payment) {
    const done = this.sql.exec('SELECT until FROM paid WHERE id=?', payment).toArray()[0]; if (done) return { ok: true, until: done.until };
    const can = this.canOpen(lang); if (!can.ok) return can; const now = this.langs();
    const until = Math.max(Date.now(), now[lang]?.until || 0) + HOUR;
    this.sql.exec('INSERT OR REPLACE INTO open VALUES(?,?,?)', lang, until, who); this.sql.exec('INSERT INTO paid VALUES(?,?)', payment, until); this.all(this.state()); this.all({ type: 'opened', lang, who });
    const miss = this.sql.exec('SELECT c.id, c.src FROM caps c LEFT JOIN tr t ON t.id=c.id AND t.lang=? WHERE t.id IS NULL ORDER BY c.id', lang).toArray();
    this.ctx.waitUntil((async () => { for (let i = 0; i < miss.length; i += 12) await this.fill(miss.slice(i, i + 12), [lang]); })());
    return { ok: true, until };
  }
  stop() { clearTimeout(this.grace); this.want = false; clearInterval(this.tick); const l = this.link; this.link = this.stt = null; this.flush(); if (l) try { l.close(); } catch {} this.all(this.state()); }
  async end() { this.stop(); if (!this.get('ended')) { this.set('ended', Date.now()); await this.ctx.storage.setAlarm(Date.now() + DAY); } this.all(this.state()); }
  async alarm() {
    if (!this.get('ended')) { this.want = false; return this.end(); }
    for (const ws of this.ctx.getWebSockets()) try { ws.close(1000, 'Room deleted'); } catch {}
    await this.ctx.storage.deleteAll();
  }
}
