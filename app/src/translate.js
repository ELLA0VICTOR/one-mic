import { prompt, readReply } from './text.js';
const wait = ms => new Promise(r => setTimeout(r, ms));
let turn = 0;
// items: [{id, src}]. Tries each model in turn; a busy or broken reply moves to the next one.
export async function translate(env, items, langs, before = [], from = 'en') {
  const models = env.MODELS.split(','), ids = items.map(i => String(i.id));
  const body = (before.length ? 'Said just before, for context only: ' + before.join(' ') + '\n\n' : '') + items.map(i => `${i.id}: ${i.src}`).join('\n');
  let why = '';
  const first = turn++;
  for (let n = 0; n < models.length * 2; n++) {
    const model = models[(first + n) % models.length].trim();
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(items.length > 1 ? 25000 : 8000),
        headers: { authorization: 'Bearer ' + env.AI_GATEWAY_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ model, temperature: 0.2, max_tokens: 200 + items.length * langs.length * 320, messages: [{ role: 'system', content: prompt(langs, from) }, { role: 'user', content: body }] }) });
      if (r.ok) { const out = readReply((await r.json()).choices?.[0]?.message?.content || '', ids, langs, Object.fromEntries(items.map(i => [i.id, i.src])), from); if (out) return out; why = model + ' gave an unusable reply'; }
      else { why = model + ' ' + r.status; await r.body?.cancel(); }
    } catch (e) { why = model + ' ' + e.name; }
    if (n >= models.length - 1) await wait(1200);
  }
  throw new Error('translation failed: ' + why);
}
