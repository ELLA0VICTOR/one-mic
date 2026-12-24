import test from 'node:test'; import assert from 'node:assert/strict'; import { Sentences, readReply } from '../src/text.js';
const run = (parts, final) => { const s = new Sentences(), out = []; for (const p of parts) out.push(...s.partial(p).out); out.push(...s.commit(final)); const c = s.drop(); if (c) out.push(c); return out; };
const grow = t => { const w = t.split(' '); return w.map((_, i) => w.slice(0, i + 1).join(' ')); };
test('sentences come out once, in order, before the speaker pauses', () => {
  const t = 'Good evening everyone. My name is Victor. If you have not finished your KYC, please do it.'; const s = new Sentences(), early = [];
  for (const p of grow(t)) early.push(...s.partial(p).out);
  assert.deepEqual(early, ['Good evening everyone.', 'My name is Victor.']); assert.deepEqual(s.commit(t), ['If you have not finished your KYC, please do it.']);
});
test('a full stop that later disappears is not sent early', () => {
  assert.deepEqual(run(['I like to see.', 'I like to see where this', 'I like to see where this goes.'], 'I like to see where this goes.'), ['I like to see where this goes.']);
});
test('an added word does not repeat or lose the next sentence', () => {
  const a = 'We meet today. Bring your phone.'; const out = run([...grow(a), a], 'Yes we meet today. Bring your phone.');
  assert.equal(out.at(-1), 'Bring your phone.'); assert.equal(out.filter(x => /Bring/.test(x)).length, 1);
});
test('titles do not split a sentence', () => { const t = 'Please welcome Mr. Ade to the stage now. Thank you.'; assert.deepEqual(run(grow(t), t), ['Please welcome Mr. Ade to the stage now.', 'Thank you.']); });
test('very long speech is cut at a comma', () => {
  const t = Array.from({ length: 20 }, (_, i) => 'one two' + (i === 10 ? ',' : '')).join(' ') + ' three four five six'; const s = new Sentences(); const early = [];
  for (const p of grow(t)) early.push(...s.partial(p).out); assert.equal(early.length, 1); assert.ok(early[0].endsWith(',')); assert.equal([...early, ...s.commit(t), s.drop()].join(' ').trim(), t);
});
test('a sentence closed halfway is joined to its other half', () => {
  const s = new Sentences(); assert.deepEqual(s.commit("Thank you. I'd like to see-"), ['Thank you.']); assert.equal(s.partial('where this').rest, "I'd like to see where this");
  assert.deepEqual(s.commit('where this goes.'), ["I'd like to see where this goes."]); assert.equal(s.drop(), '');
});
test('empty speech gives nothing', () => assert.deepEqual(run(['', ' '], ''), []));
test('a reply missing a language is refused', () => { assert.equal(readReply('{"1":{"fr":"Oui"}}', ['1'], ['fr', 'pt']), null); assert.equal(readReply('sorry', ['1'], ['fr']), null); assert.deepEqual(readReply('```json\n{"1":{"fr":"Oui"}}\n```', ['1'], ['fr']), { 1: { fr: 'Oui' } }); });
test('a reply that only repeats the English is refused, short names are not', () => { const src = { 1: 'Thank you for attending to us.', 2: 'My name, Victor.' }; assert.equal(readReply('{"1":{"fr":"Thank you for attending to us"}}', ['1'], ['fr'], src), null); assert.deepEqual(readReply('{"2":{"fr":"My name, Victor."}}', ['2'], ['fr'], src), { 2: { fr: 'My name, Victor.' } }); });
