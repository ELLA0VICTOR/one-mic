import { DurableObject } from 'cloudflare:workers'; import { Till, piApi } from './pay.js';
export const price = env => Number(env.PRICE_PI), network = env => env.PI_NETWORK === 'mainnet' ? 'Pi Network' : 'Pi Testnet';
// Named "pay:<id>" for one payment, or "user:<uid>" for unlocks owed to one person.
export class Payments extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.till = new Till({ store: ctx.storage, pi: piApi(env), price: price(env), network: network(env), room: c => env.ROOMS.get(env.ROOMS.idFromName(c)), credit: (uid, id) => env.PAYMENTS.get(env.PAYMENTS.idFromName('user:' + uid)).owe(id) }); }
  approve(id, me) { return this.till.approve(id, me); }
  complete(id, txid) { return this.till.complete(id, txid); }
  async owe(id) { if (!await this.ctx.storage.get('owed:' + id)) await this.ctx.storage.put('owed:' + id, 'yes'); }
  async owed() { return [...(await this.ctx.storage.list({ prefix: 'owed:' })).values()].filter(v => v === 'yes').length; }
  spend(code, lang, who) { return this.till.next(async () => {
    const e = [...await this.ctx.storage.list({ prefix: 'owed:' })].find(([, v]) => v === 'yes'); if (!e) return { ok: false, why: 'You have no free unlock' };
    const o = await this.env.ROOMS.get(this.env.ROOMS.idFromName(code)).open(lang, who, e[0]); if (o.ok) await this.ctx.storage.put(e[0], 'used'); return { ...o, opened: o.ok };
  }); }
}
