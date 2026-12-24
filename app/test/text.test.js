import { clean } from '../src/clean.js'; import test from 'node:test'; import assert from 'node:assert/strict'; import { Sentences, readReply } from '../src/text.js'; import { LANGS, ENGLISH, FULL, fromPhone } from '../public/langs.js';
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
const chars = t => [...t].map((_, i) => [...t].slice(0, i + 1).join(''));
test('Chinese and Japanese sentences are split without spaces', () => {
  const t = '大家晚上好。今天我们谈谈 Pi Network 的新功能。请把手机准备好。', s = new Sentences({ lang: 'zh' }), early = []; for (const p of chars(t)) early.push(...s.partial(p).out);
  assert.deepEqual(early, ['大家晚上好。', '今天我们谈谈 Pi Network 的新功能。']); assert.deepEqual(s.commit(t), ['请把手机准备好。']);
  const j = new Sentences({ lang: 'ja' }); assert.deepEqual(j.commit('こんにちは。始めま'), ['こんにちは。']); assert.deepEqual(j.commit('しょう。'), ['始めましょう。']);
});
test('Hindi, Arabic and Urdu sentence marks end a sentence', () => { for (const t of ['सभी को नमस्ते। आज हम मिलेंगे।', 'هل أنتم مستعدون؟ لنبدأ الآن.', 'سب کو سلام۔ آج ہم ملیں گے۔']) assert.equal(run(grow(t), t).length, 2); });
test('close languages may share a sentence, others may not', () => { const src = { 1: 'Terima kasih kerana datang ke sini.' }, r = '{"1":{"id":"Terima kasih kerana datang ke sini.","fr":"Terima kasih kerana datang ke sini."}}'; assert.ok(readReply(r, ['1'], ['id'], src, 'ms')); assert.equal(readReply(r, ['1'], ['fr'], src, 'ms'), null); });
test('every language has all its names and a two-letter code', () => { assert.equal(Object.keys(LANGS).length, 40); for (const k in LANGS) assert.ok(/^[a-z]{2}$/.test(k) && LANGS[k] && ENGLISH[k] && FULL[k]); });
test('a phone set to Taiwan, Filipino or an unknown language is understood', () => { assert.equal(fromPhone('zh-TW'), 'tw'); assert.equal(fromPhone('zh-CN'), 'zh'); assert.equal(fromPhone('fil-PH'), 'tl'); assert.equal(fromPhone('fi'), ''); assert.equal(fromPhone('tw'), ''); });
test('strong swear words are hidden, ordinary words are not', () => { assert.equal(clean('What the FUCK, this is shit.', 'en'), 'What the F***, this is s***.'); assert.equal(clean('¡Mierda! La computadora disputa.', 'es'), '¡M***! La computadora disputa.'); for (const t of ['The class assumed a Scunthorpe cocktail.', 'Please pass the shitake.']) assert.equal(clean(t, 'en'), t); assert.equal(clean('shit', 'zh'), 'shit'); });
