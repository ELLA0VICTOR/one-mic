import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
// The room class needs Cloudflare to run, so this lifts out the one function that counts time.
const src = fs.readFileSync(new URL('../src/room.js', import.meta.url), 'utf8'), body = src.match(/  async spend\(\) \{[\s\S]*?\n  \}/)[0];
const Spend = new Function(`return class { ${body} }`)();
const room = (uid, used, env) => Object.assign(new Spend(), { env, get: () => uid, meter: () => ({ add: async (k, n, max) => { if ((used[k] || 0) + n > max) return false; used[k] = (used[k] || 0) + n; return true; } }) });
test('one person cannot use up the day', async () => {
  const used = {}, env = { PERSON_MINUTES: '30', DAILY_MINUTES: '60' }, a = room('a', used, env), b = room('b', used, env); let n = 0; while (!await a.spend()) n++;
  assert.equal(n, 60); assert.match(await a.spend(), /your 30 minutes/); assert.equal(used.seconds, 1800); assert.equal(await b.spend(), ''); while (!await b.spend()); assert.match(await room('c', used, env).spend(), /One Mic has reached/);
});
