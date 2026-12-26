// The race caller: whatever it says must be true at that moment, well timed, and never unkind.
// Run: node --test acceptance/caller.test.mjs                 (checks src/shared/caller.js and src/client/tv/calls.js)
//      CALLER=next node --test acceptance/caller.test.mjs     (checks this test against the reference in next/)
// It checks the judgement, not the wording: the sentences in calls.js may be changed at any time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { called } from '../next/call-race.mjs';
const next = process.env.CALLER === 'next';
const { Caller } = await import(next ? '../next/caller.js' : '../src/shared/caller.js'), { CALLS, KEYS, Speaker, seconds } = await import(next ? '../next/calls.js' : '../src/client/tv/calls.js'), make = { Caller, Speaker };
const PEOPLE = [[['Ann', 'stalker', 'beginner']], [['Ann', 'leader', 'careful'], ['Ben', 'closer', 'beginner']], [['Ann', 'stalker', 'careful'], ['Ben', 'leader', 'careful'], ['Cat', 'closer', 'careful']], [['Ann', 'stalker', 'beginner'], ['Ben', 'leader', 'beginnerFlatOut'], ['Cat', 'closer', 'careful'], ['Dee', 'stalker', 'careful']]];
const COURSES = ['valley1200', 'valley1650', 'shatin1600', 'shatin1000'], races = [];
for (const language of ['zh', 'en']) for (const key of COURSES) PEOPLE.forEach((people, n) => { for (let seed = 1; seed <= 12; seed++) races.push({ at: `${language} ${key} ${n + 1} riding, seed ${seed * 7 + n}`, language, ...called({ language, key, seed: seed * 7 + n, people, mode: seed % 2 ? 'normal' : 'expert', make }) }); });
const live = r => r.lines.filter(l => !l.after), running = r => live(r).filter(l => l.t >= 0 && l.t < r.end[0].time), each = f => races.forEach(r => f(r, live(r)));

test('every call is true when it is made', () => each((r, lines) => {
  for (const l of lines) {
    const { key, who, n } = l.call, say = `${r.at}: ${l.t.toFixed(1)} s "${l.text}"`, at = i => l.order.indexOf(i), ahead = (l.s[l.order[0]] - l.s[l.order[1]]) / 2.4;
    if (['early', 'takes', 'pass', 'clear', 'half', 'bend', 'straight', 'two', 'one', 'holds', 'duel', 'order', 'run', 'fifty', 'last', 'wins'].includes(key)) assert.equal(who[0], l.order[0], `leads? ${say}`);
    if (['early', 'straight', 'two', 'duel', 'order', 'run'].includes(key)) assert.equal(who[1], l.order[1], `second? ${say}`);
    if (['order', 'run'].includes(key)) assert.equal(who[2], l.order[2], `third? ${say}`); if (key === 'third') assert.equal(who[0], l.order[2], `third? ${say}`);
    if (['then', 'tail'].includes(key)) { assert.equal(at(who[0]) + 1, n, say); assert.ok(at(who[0]) >= 3, `the first three have been called. ${say}`); assert.deepEqual(who, [...who].sort((p, q) => at(p) - at(q)), `in running order? ${say}`); if (key === 'tail') assert.ok(who.length <= 4 && who.length > 0, say); }
    if (key === 'chase') { assert.equal(who[0], l.order[1], say); assert.equal(who[1], l.order[0], say); }
    if (key === 'pair') { assert.equal(at(who[0]) + 1, n, say); assert.equal(at(who[1]), at(who[0]) + 1, say); assert.ok(l.s[who[0]] - l.s[who[1]] < 0.6, `side by side? ${say}`); }
    if (key === 'behind') assert.ok(Math.abs(l.call.m - (l.s[l.order[0]] - l.s[who[0]]) / 2.4) < 0.05, `how far from the leader? ${say}`);
    if (key === 'fifty') assert.ok(l.left <= 56 && l.left > 34, say); if (key === 'last') assert.ok(l.left < 26 && l.left > 7, say);
    if (['sits', 'cover', 'rail', 'wide', 'back', 'moves', 'charge', 'other', 'behind', 'mount'].includes(key)) { assert.equal(at(who[0]) + 1, n, `place? ${say}`); assert.ok(at(who[0]) > 0, `the leader is called as the leader. ${say}`); }
    if (['clear', 'straight', 'two', 'chase'].includes(key) || (key === 'holds' && l.call.level === 3)) assert.ok(Math.abs(n - ahead) < 0.05, `how far clear? ${say}`);
    if (key === 'two') assert.ok(l.left <= 205 && l.left > 172, say); if (key === 'one') assert.ok(l.left <= 105 && l.left > 78, say); if (key === 'half') assert.ok(Math.abs(l.left - l.call.m) <= 40, say);
    if (key === 'straight') assert.ok(Math.abs(l.left - r.course.sprint) < 4, say);
    if (['wins', 'tight'].includes(key)) assert.ok(l.t - r.end[0].time < 0.2, `late at the line. ${say}`);
    for (const i of who) assert.ok(key !== 'whip' || l.person[i], `the whip is called for people only. ${say}`);
  }
}));
test('it never talks over itself: only the off, the straight and the line may cut a sentence short', () => each((r, lines) => {
  lines.forEach((l, k) => { const before = lines[k - 1]; if (before && l.t < before.t + before.took - 1e-6) assert.ok(['off', 'straight', 'wins', 'tight'].includes(l.call.key) && before.cut === l.t, `${r.at}: "${l.text}" over "${before.text}"`); });
}));
test('it knows when to talk and when to stop', () => {
  let talk = 0; each(r => { const L = running(r);
    L.forEach((l, k) => { const end = l.cut ?? l.t + l.took; talk += end - l.t; if (L[k + 1]) assert.ok(L[k + 1].t - end < 4, `${r.at}: ${(L[k + 1].t - end).toFixed(1)} s of silence after "${l.text}"`); });
    for (const key of ['off', 'early', 'straight', 'two', 'one', 'fifty']) assert.equal(L.filter(l => l.call.key === key).length, 1, `${r.at}: "${key}" is called once`);
    assert.equal(live(r).filter(l => ['wins', 'tight'].includes(l.call.key)).length, 1, `${r.at}: the line is called once`); });
  const share = talk / races.reduce((a, r) => a + r.end[0].time, 0); assert.ok(share > 0.68 && share < 0.85, `it talks for ${(100 * share).toFixed(0)}% of a race`);
});
test('it runs through the whole field, and every runner is named in the race', () => { let all = 0; each(r => { const L = running(r), runs = L.filter(l => l.call.key === 'run').length; assert.ok(runs >= 1, `${r.at}: no run through the field`); assert.ok(runs <= 4, `${r.at}: ${runs} runs`); const named = new Set(L.flatMap(l => l.call.who)).size; assert.ok(named >= 9, `${r.at}: only ${named} are named`); if (named === 10) all++; }); assert.ok(all / races.length > 0.98, `all ten are named in ${all} of ${races.length} races`); });
test('it speaks as fast as a race caller: about 8 characters a second when calm and 9 or more when shouting', () => { const text = '馬群落斜個個順勢放馬群落斜個個順勢放馬群', pace = level => text.length / (seconds(text, level) - 0.15); assert.ok(pace(1) >= 8 && pace(3) >= 9 && pace(3) <= 11, `${pace(1).toFixed(1)}, ${pace(3).toFixed(1)}`); });
test('there is time to greet the riders by name before every race, the cup final too', () => { for (const language of ['zh', 'en']) for (const [key, night] of [['valley1650', true], ['shatin1000', false], ['shatin1600', true]]) for (const info of [{}, { no: 2, of: 5 }, { no: 5, of: 5, final: true }]) { const r = called({ language, key, seed: 9, people: PEOPLE[3], info: { night, ...info }, make }), hello = r.lines.find(l => l.call.key === 'people'), off = r.lines.find(l => l.call.key === 'off'); assert.ok(hello, `${language} ${key} ${JSON.stringify(info)}`); assert.ok(!hello.cut, 'and it is over before the off'); assert.ok(off.t < 0.2); } });
test('sentences are short, and shorter near the line', () => each((r, lines) => { for (const l of lines) { assert.ok(l.took < 5, `${r.at}: "${l.text}" takes ${l.took.toFixed(1)} s`); if (l.left < 200 && l.left > 0) assert.ok(l.took < 2.5, `${r.at}: too long near the line: "${l.text}"`); } }));
test('it does not repeat itself', () => each(r => { const L = running(r); L.forEach((l, k) => { for (const q of L.slice(k + 1)) if (q.t - l.t < 10) assert.notEqual(q.text, l.text, `${r.at}: "${l.text}" at ${l.t.toFixed(0)} s and ${q.t.toFixed(0)} s`); }); }));
test('in Cantonese a name is never said twice in one sentence, and seldom twice in a row', () => { // the owner, 26 December 2026: a recorded name that comes again at once is what sounds least like a person
  const zh = races.filter(r => r.language === 'zh'); let row = 0; for (const r of zh) { let end = ''; for (const l of r.lines) { const said = l.call.names ?? l.call.who.map(k => r.names[k]); for (const q of new Set(said)) { const n = l.text.split(q).length - 1; assert.ok(n <= 1, `${r.at}: "${l.text}"`); } if (end && l.text.startsWith(end)) row++; const bare = l.text.replace(/[，。！？、呀\s]+$/, ''); end = said.find(q => bare.endsWith(q)) ?? ''; } }
  assert.ok(row / zh.length < 0.6, `the same name twice in a row ${row} times in ${zh.length} races`); });
test('everyone who rides is named before the race, and again during it', () => each(r => { const hello = r.lines.find(l => l.call.key === 'people'); for (const h of r.R.horses) if (h.person) { assert.ok(hello.call.who.includes(h.i), r.at); assert.ok(running(r).some(l => l.call.who.includes(h.i)), `${r.at}: ${h.name} is never mentioned`); } }));
test('while a photo decides, it gives nothing away', () => {
  let photos = 0; each((r, lines) => { if (!r.contest) return; photos++;
    const { first, second, place } = r.contest, home = lines.filter(l => l.t >= r.end[0].time), photo = home.find(l => l.call.key === 'photo');
    assert.ok(photo, `${r.at}: the photo is announced`); assert.deepEqual(photo.call.who.slice(0, 2), [first, second].sort((a, b) => a - b), `${r.at}: names in gate order`);
    if (place === 1) for (const l of home) assert.ok(!['wins', 'placed', 'winsAfter'].includes(l.call.key) && !photo.call.m, `${r.at}: "${l.text}" names a winner too early`);
    else assert.ok(photo.call.m || home.some(l => l.call.key === 'wins'), `${r.at}: only a place is in doubt, so the winner is named`);
    assert.ok(!home.some(l => l.call.key === 'home' && [first, second].includes(l.call.who[0])), r.at); assert.deepEqual(r.lines.find(l => l.call.key === 'settled').call.who, [first, second]); });
  assert.ok(photos > 40, `${photos} photos seen`);
});
test('a screen that comes in late goes on from there', () => { for (const [from, never] of [[20, ['welcome', 'people', 'off', 'early']], [66, ['welcome', 'people', 'off', 'early', 'bend', 'straight', 'two']], [80, ['welcome', 'off', 'early', 'straight', 'one', 'wins', 'tight']]]) for (let seed = 1; seed <= 30; seed++) {
  const r = called({ key: 'valley1200', seed, from, make }), L = r.lines; assert.ok(L.length, `${from} s, seed ${seed}`); for (const l of L) assert.ok(!never.includes(l.call.key), `came in at ${from} s: "${l.text}" at ${l.t.toFixed(1)} s`); } });
test('it only watches: the same race runs the same with and without it', () => { for (const key of COURSES) { const a = called({ key, seed: 44, make }), b = called({ key, seed: 44, make, listen: false }); assert.deepEqual(a.end, b.end); assert.equal(b.lines.length, 0); } });
test('every call has words in both languages, and none of them is unkind', () => {
  const unkind = /落後|包尾|最尾|最後一名|第尾|跑得差|好差|失誤|錯|攰|冇力|\b(last|worst|poor|bad|badly|mistake|wrong|tired|beaten|struggling|weak|slow)\b/i, race = { place: 'valley', night: true, len: 1200, straight: false, no: 2, of: 3, final: false };
  assert.deepEqual(Object.keys(CALLS.zh).sort(), Object.keys(CALLS.en).sort()); const need = ['welcome', 'people', 'off', 'early', 'takes', 'clear', 'order', 'sits', 'cover', 'rail', 'wide', 'back', 'moves', 'field', 'other', 'dip', 'rise', 'half', 'bend', 'straight', 'pass', 'two', 'one', 'fifty', 'last', 'run', 'then', 'tail', 'behind', 'pair', 'mount', 'chase', 'third', 'duel', 'holds', 'charge', 'whip', 'wins', 'tight', 'placed', 'winsAfter', 'photo', 'home', 'settled', 'result', 'table', 'level', 'champion']; for (const k of need) assert.ok(KEYS.includes(k), k);
  for (const language of ['zh', 'en']) for (const key of KEYS) for (const n of [1, 2, 3, 6, 10]) for (let v = 0; v < CALLS[language][key].length; v++) for (const margin of ['nose', 'shortHead', 'head', 'neck', 'halfLength', 'threeQuarters', 'length', 'oneAndHalf', 'two']) {
    const voice = new Speaker(language, { names: ['Ann', 'Ben', 'Cat'], horses: ['H1', 'H2', 'H3'], race }); let text; for (let k = 0; k <= v; k++) text = voice.say({ key, who: [0, 1, 2], names: ['table', 'level', 'champion'].includes(key) ? ['Ann', 'Ben'] : undefined, n, m: ['table', 'level', 'champion'].includes(key) ? 45 : 600, margin, time: 74.11 });
    assert.ok(text.length > 1 && !/undefined|NaN|null/.test(text), `${language} ${key} ${n}: ${text}`); const words = text.replace(/Ann|Ben|Cat|H\d/g, ''); assert.ok(!unkind.test(words), text); if (language === 'zh') assert.ok(!/[a-z]/i.test(words), text); else assert.ok(!/[\u4e00-\u9fff]/.test(words), text); assert.ok(seconds(text) > 0);
  }
});
test('the next race opens in other words', () => { for (const language of ['zh', 'en']) { const first = turn => called({ language, seed: 44, make, turn }).lines.find(l => l.call.key === 'early').text; assert.notEqual(first(0), first(1)); assert.notEqual(first(1), first(2)); } });
test('a cup: the table and the champion', () => { const c = new Caller({ course: races[0].course, runners: [] }), race = { place: 'valley', night: true, len: 1200, no: 1, of: 3 }; for (const language of ['zh', 'en']) { const v = new Speaker(language, { names: [], horses: [], race }); assert.match(v.say(c.table(['Ann'], 12, 1)), /Ann/); assert.match(v.say(c.table(['Ann', 'Ben'], 12, 1, true)), /Ann.*Ben/); assert.match(v.say(c.champion(['Cat'], 33)), /Cat/); } });
