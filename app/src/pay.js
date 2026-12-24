// The payment rules. Pi's own answer decides everything; the phone is never trusted.
export function problem(p, want) {
  if (!p || typeof p !== 'object' || !p.status) return 'Pi does not know this payment';
  if (p.identifier !== want.id) return 'Wrong payment';
  if (p.direction !== 'user_to_app') return 'Wrong kind of payment';
  if (p.network !== want.network) return 'Wrong Pi network';
  if (Number(p.amount) !== want.price) return 'Wrong amount';
  if (p.status.cancelled || p.status.user_cancelled) return 'This payment was cancelled';
  if (!/^[a-z0-9]{6}$/.test(p.metadata?.room || '') || !/^[a-z]{2}$/.test(p.metadata?.lang || '')) return 'This payment is not for a room';
  return '';
}
const no = why => ({ ok: false, why });
// One Till handles one payment, one step at a time, so a repeat can never count twice.
export class Till {
  constructor(d) { this.d = d; this.line = Promise.resolve(); }
  next(job) { const r = this.line.then(job); this.line = r.catch(() => {}); return r; }
  approve(id, me) { return this.next(async () => {
    const { store, pi, room, price, network } = this.d, p = await pi.get(id), bad = problem(p, { id, price, network }); if (bad) return no(bad);
    if (p.user_uid !== me.uid) return no('This payment belongs to someone else');
    const can = await room(p.metadata.room).canOpen(p.metadata.lang); if (!can.ok) return can;
    await store.put('rec', { ...(await store.get('rec')), uid: me.uid, who: me.username || 'Someone' });
    if (!p.status.developer_approved) { const a = await pi.approve(id); if (!a?.status?.developer_approved) return no('Pi did not accept the approval'); }
    return { ok: true };
  }); }
  complete(id, txid) { return this.next(async () => {
    const { store, pi, room, credit, price, network } = this.d, rec = (await store.get('rec')) || {}; if (rec.result) return rec.result;
    let p = await pi.get(id), bad = problem(p, { id, price, network }); if (bad) return no(bad);
    if (!p.status.developer_completed) { if (!txid) return no('No transaction yet'); if (p.transaction && p.transaction.txid !== txid) return no('Wrong transaction'); await pi.complete(id, txid); p = await pi.get(id); bad = problem(p, { id, price, network }); if (bad) return no(bad); }
    if (!p.status.developer_completed || !p.status.transaction_verified || !p.transaction?.txid) return { ok: false, wait: true, why: 'Pi has not confirmed this payment yet' };
    const { room: code, lang } = p.metadata, o = await room(code).open(lang, rec.who || 'Someone', id);
    if (!o.ok) await credit(p.user_uid, id);
    const result = { ok: true, opened: !!o.ok, credit: !o.ok, room: code, lang };
    await store.put('rec', { ...rec, uid: p.user_uid, txid: p.transaction.txid, result }); return result;
  }); }
}
export function piApi(env, base = env.PI_API || 'https://api.minepi.com/v2') {
  const call = async (path, method = 'GET', body, auth = 'Key ' + env.PI_NETWORK_API_KEY) => {
    const r = await fetch(base + path, { method, signal: AbortSignal.timeout(15000), headers: { authorization: auth, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
    if (!r.ok) { console.log('Pi answered', r.status, 'to', method, path.replace(/payments\/[^/]+/, 'payments/…')); await r.body?.cancel(); return null; } return r.json();
  };
  const at = id => '/payments/' + encodeURIComponent(id);
  return { get: id => call(at(id)), approve: id => call(at(id) + '/approve', 'POST'), complete: (id, txid) => call(at(id) + '/complete', 'POST', { txid }), me: token => call('/me', 'GET', null, 'Bearer ' + token) };
}
