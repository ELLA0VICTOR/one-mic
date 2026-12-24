import { Room } from './room.js'; import { Meter } from './meter.js'; import { Payments, price } from './till.js'; import { piApi } from './pay.js';
export { Room, Meter, Payments };
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const rnd = n => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 248 && s.length < n) s += ABC[b % 31]; return s; };
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });
const pay = (env, name) => env.PAYMENTS.get(env.PAYMENTS.idFromName(name)), ID = /^[\w-]{6,80}$/;
const meter = env => env.METER.get(env.METER.idFromName('all'));
// Asks Pi who is calling. Nothing the phone says about itself is used.
async function who(req, env) { const t = (req.headers.get('authorization') || '').match(/^Bearer ([\w.\-~+/=]{10,2000})$/)?.[1]; const me = t && await piApi(env).me(t).catch(() => null); return me?.uid ? { uid: me.uid, username: me.username } : null; }
const room = (env, code) => env.ROOMS.get(env.ROOMS.idFromName(code));
export default {
  async fetch(req, env) {
    const u = new URL(req.url), origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== u.host) return json({ error: 'Wrong site' }, 403);
    if (u.pathname === '/api/rooms' && req.method === 'POST') {
      let me; if (env.SIGNIN !== 'no') { me = await who(req, env); if (!me) return json({ error: 'Please sign in with Pi to start a room.' }, 401); if (!await meter(env).add('rooms-' + me.uid, 1, 10)) return json({ error: 'You have started 10 rooms today. Please try again tomorrow.' }, 429); }
      if (!await meter(env).add('rooms', 1, +env.ROOMS_PER_DAY)) return json({ error: 'No more rooms today. Please try again tomorrow.' }, 429);
      const code = rnd(6), key = rnd(32); if (!await room(env, code).create(code, key, me?.uid)) return json({ error: 'Please try again' }, 503);
      return json({ code, key });
    }
    const local = ['localhost', '127.0.0.1'].includes(u.hostname);
    if (u.pathname === '/validation-key.txt') return env.VALIDATION_KEY ? new Response(env.VALIDATION_KEY.trim(), { headers: { 'content-type': 'text/plain' } }) : new Response('Not found', { status: 404 });
    if (u.pathname === '/api/config') return json({ price: price(env), test: env.PI_NETWORK !== 'mainnet', share: local ? '' : env.SHARE_URL || '', full: env.FULL_URL || '', minutes: +env.ROOM_MINUTES, sandbox: local, pay: !!env.PI_NETWORK_API_KEY, signin: env.SIGNIN !== 'no', dev: local && env.DEV_UNLOCK === 'yes' });
    if (u.pathname.startsWith('/api/pi/') && req.method === 'POST') {
      if (!env.PI_NETWORK_API_KEY) return json({ ok: false, why: 'Pi payments are not switched on yet.' }, 503);
      const b = await req.json().catch(() => ({})), good = /^[a-z0-9]{6}$/.test(b.room || '') && /^[a-z]{2}$/.test(b.lang || '');
      try {
        // Safe without sign-in: it only finishes a payment that Pi itself confirms, for the person who made it.
        if (u.pathname === '/api/pi/complete') return ID.test(b.id || '') && (!b.txid || /^[a-f0-9]{64}$/i.test(b.txid)) ? json(await pay(env, 'pay:' + b.id).complete(b.id, b.txid)) : json({ ok: false, why: 'Bad request' }, 400);
        const me = await who(req, env); if (!me) return json({ ok: false, why: 'Please sign in with Pi again.' }, 401);
        if (u.pathname === '/api/pi/ready') return good ? json({ ...(await room(env, b.room).canOpen(b.lang)), credit: await pay(env, 'user:' + me.uid).owed() }) : json({ ok: false, why: 'Bad request' }, 400);
        if (u.pathname === '/api/pi/approve') return ID.test(b.id || '') ? json(await pay(env, 'pay:' + b.id).approve(b.id, me)) : json({ ok: false, why: 'Bad request' }, 400);
        if (u.pathname === '/api/pi/credit') return good ? json(await pay(env, 'user:' + me.uid).spend(b.room, b.lang, me.username || 'Someone')) : json({ ok: false, why: 'Bad request' }, 400);
      } catch (e) { console.log('payment step failed', u.pathname, e.name); return json({ ok: false, wait: true, why: 'Pi did not answer. Please try again.' }, 502); }
    }
    let m = u.pathname.match(/^\/ws\/([a-z0-9]{6})$/);
    if (m) return req.headers.get('upgrade') === 'websocket' ? room(env, m[1]).fetch(req) : json({ error: 'Use the app' }, 426);
    // Stands in for the Pi payment on this computer only. DEV_UNLOCK is never set on the live site.
    m = u.pathname.match(/^\/api\/rooms\/([a-z0-9]{6})\/dev-open$/);
    if (m && req.method === 'POST' && env.DEV_UNLOCK === 'yes' && local) { const b = await req.json().catch(() => ({})); return json(await room(env, m[1]).open(b.lang, 'Test user', 'dev-' + rnd(12))); }
    if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/ws/')) return json({ error: 'Not found' }, 404);
    return env.ASSETS.fetch(req);
  }
};
