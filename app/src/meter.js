import { DurableObject } from 'cloudflare:workers';
// One counter for the whole app, so a busy day cannot run up a bill.
export class Meter extends DurableObject {
  async add(kind, n, max) {
    const key = kind + ':' + new Date().toISOString().slice(0, 10), used = (await this.ctx.storage.get(key)) || 0;
    if (used + n > max) return false;
    await this.ctx.storage.put(key, used + n);
    if (!used) await this.ctx.storage.setAlarm(Date.now() + 2 * 864e5);
    return true;
  }
  async alarm() { const today = new Date().toISOString().slice(0, 10); for (const k of (await this.ctx.storage.list()).keys()) if (!k.endsWith(today)) await this.ctx.storage.delete(k); }
}
