// Writes voice/clips.json (every clip to record) and voice/races.json (whole races, sentence by sentence, to listen to). Run it again after any change to calls.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { CALLS, Speaker } from '../src/client/tv/calls.js';
import { called } from '../next/call-race.mjs';
import { pieces, nameMark, horseMark, CALM, LIVELY, MOOD } from '../src/client/tv/pieces.js';
import { TEXT } from '../src/client/text.js';
import { NAMES } from './names.mjs';

const A = nameMark(0), B = nameMark(1), C = nameMark(2), H = horseMark(0), range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// in: a whole sentence with the piece in it, to record it in and cut it out of. Of all such sentences, the shortest
const plain = t => t.replace(/\s+/g, '').replaceAll(A, '梅姨').replaceAll(B, '電車伯').replaceAll(C, '老船錨').replaceAll(H, '晨星');
const need = new Map(), add = (mood, text, whole) => { const k = `${mood} ${text}`, old = need.get(k); if (!old || whole.length < old.in.length) need.set(k, { mood, text, in: whole, uses: 0 }); };
// ---- every value that a line can be given ----
const LENGTHS = [0.5, 1, 1.3, ...range(2, 9), 9.7, 12], N = range(2, 10);
const values = { behind: N.flatMap(n => LENGTHS.map(m => ({ n, m }))), pair: range(2, 9).map(n => ({ n })), mount: range(1, 10).map(n => ({ n })), moves: range(1, 10).map(n => ({ n })), field: [5, ...range(7, 12), 12.7, 14].map(n => ({ n })), home: N.map(n => ({ n })),
  half: [600, 800, 850, 500].map(m => ({ m })), bend: [{ n: 3 }, { n: 9 }], wins: [{ n: 1 }, { n: 3 }], photo: [{ n: 1 }, ...[0, 1].flatMap(m => [2, 3].map(n => ({ n, m })))],
  straight: [true, false].flatMap(straight => LENGTHS.map(n => ({ n, straight, m: 400 }))), clear: LENGTHS.map(n => ({ n })), two: LENGTHS.map(n => ({ n })), chase: LENGTHS.slice(0, 5).map(n => ({ n })),
  settled: [...['nose', 'shortHead', 'head', 'neck', 'halfLength', 'threeQuarters', 'length', 'oneAndHalf', 'two'].map(margin => ({ n: 1, margin })), { n: 2 }, { n: 3 }],
  welcome: [[1200, 'valley'], [1650, 'valley'], [1600, 'shatin'], [1000, 'shatin']].flatMap(([len, place]) => [true, false].flatMap(night => [{ of: 1, no: 1 }, ...range(1, 5).map(no => ({ no, of: 5 })), { final: true, no: 5, of: 5 }].map(q => ({ ...q, place, len, night, straight: len === 1000 })))),
  result: range(50, 130).flatMap(s => range(0, 9).map(q => ({ time: s + q / 10 + (9 - q) / 100 + 0.001 }))), table: range(1, 4).flatMap(n => range(1, 90).map(m => ({ n, m }))), level: range(1, 4).flatMap(n => range(1, 90).map(m => ({ n, m }))) };
for (const [key, list] of Object.entries(CALLS.zh)) for (const make of list) for (const v of values[key] ?? (key === 'sits' || key === 'cover' || key === 'rail' || key === 'wide' || key === 'back' || key === 'other' ? N.map(n => ({ n })) : [{}])) {
  const names = [A, B, C], line = make({ a: A, b: B, c: C, names, horse: H, place: 'valley', night: false, len: 1200, ...v }); for (const p of pieces(key, line)) if (p.text) add(p.mood, p.text, plain(line));
}
// ---- how often each is used, and proof that nothing is missing: thousands of sentences from simulated races and cups ----
class Marked extends Speaker { constructor(k, o) { super(k, { ...o, names: o.names.map((_, i) => nameMark(i)), horses: o.names.map((_, i) => horseMark(i)) }); } }
class Made { constructor(...a) { return new Marked(...a); } }
const { Caller } = await import('../src/shared/caller.js'), make = { Caller, Speaker: Made }, missing = new Set(); let sentences = 0, joins = 0;
const PEOPLE = [[['1', 'stalker', 'beginner']], [['1', 'leader', 'careful'], ['2', 'closer', 'beginner']], [['1', 'stalker', 'careful'], ['2', 'leader', 'careful'], ['3', 'closer', 'careful']], [['1', 'stalker', 'beginner'], ['2', 'leader', 'beginnerFlatOut'], ['3', 'closer', 'careful'], ['4', 'stalker', 'careful']]];
const race = (key, seed, people, info) => called({ language: 'zh', key, seed, people, info, make, turn: seed });
const each = r => r.lines.map(l => ({ l, parts: pieces(l.call.key, l.text) }));
for (const key of ['valley1200', 'valley1650', 'shatin1600', 'shatin1000']) for (const people of PEOPLE) for (let seed = 1; seed <= 60; seed++) for (const { parts } of each(race(key, seed, people, [{}, { no: 1 + seed % 5, of: 5, night: seed % 2 === 0 }, { no: 5, of: 5, final: true, night: true }][seed % 3]))) {
  sentences++; joins += parts.length; for (const p of parts) if (p.text) { const q = need.get(`${p.mood} ${p.text}`); if (q) q.uses++; else missing.add(`${p.mood} ${p.text}`); }
}
// ---- what to write down ----
// The clips were recorded on 26 December 2026 under the ids in clips.json: a piece keeps its id for good, and a new one gets the next free number.
const id = (mood, i) => `${mood === CALM ? 'c' : 'x'}${String(i).padStart(3, '0')}`, clips = [], was = JSON.parse(readFileSync(new URL('./clips.json', import.meta.url))), old = new Map(was.pieces.map(q => [`${q.mood} ${q.text}`, q.id])), long = new Map([...was.pieces, ...was.names].map(q => [q.id, q.seconds])), next = { c: 0, x: 0 };
for (const q of old.values()) next[q[0]] = Math.max(next[q[0]], +q.slice(1)); const fresh = [...need.keys()].filter(k => !old.has(k)), gone = [...old.keys()].filter(k => !need.has(k));
for (const q of [...need.values()].sort((a, b) => b.uses - a.uses)) clips.push({ id: old.get(`${q.mood} ${q.text}`) ?? id(q.mood, ++next[q.mood === CALM ? 'c' : 'x']), mood: q.mood, text: q.text, ...(q.in !== q.text && { in: q.in }), uses: q.uses });
const spoken = [...TEXT.zh.rivals.map((t, i) => ({ id: `r${i}`, text: t, kind: 'rival' })), ...TEXT.zh.horses.map((t, i) => ({ id: `h${i}`, text: t, kind: 'horse' })), ...NAMES.map((t, i) => ({ id: `n${String(i).padStart(2, '0')}`, text: t, kind: 'name' }))];
const at = new Map(clips.map(q => [`${q.mood} ${q.text}`, q.id])), demo = [];
for (const [key, seed, names, info] of [['valley1650', 11, ['Ann', 'Ben', '阿明'], { night: true }], ['shatin1600', 4, ['Emily', '阿玲'], {}], ['shatin1000', 7, ['Tommy'], { no: 3, of: 5 }]]) {
  const people = names.map((n, i) => [n, ['stalker', 'leader', 'closer'][i], 'careful']), r = race(key, seed, people, info); let bot = 0; const who = r.R.horses.map(h => h.person ? spoken.find(q => q.text === names[h.id]).id : `r${bot++}`), horse = r.R.horses.map((h, i) => `h${i}`); let end = -7;
  demo.push({ course: key, sentences: each(r).filter(q => !q.l.cut || q.l.cut - q.l.t > 0.6).map(({ l, parts }) => { const gap = +Math.max(0.05, l.t - end).toFixed(2); end = l.t + l.took; const text = i => spoken.find(q => q.id === i).text; const list = parts.map(p => p.text ? at.get(`${p.mood} ${p.text}`) : `${p.name !== undefined ? who[p.name] : horse[p.horse]}-${p.mood === CALM ? 'c' : 'x'}`); return { gap, clips: list, rests: parts.map(p => p.stop ? 1 : 0), says: parts.map(p => (p.text ?? text(p.name !== undefined ? who[p.name] : horse[p.horse])) + (p.stop ?? '')).join('') }; }) });
}
const first = new Set(demo[0].sentences.flatMap(s => s.clips)); for (const q of clips) q.first = first.has(q.id);
writeFileSync(new URL('./clips.json', import.meta.url), JSON.stringify({ about: 'Every clip of the Cantonese caller. text: a piece of a sentence. names: recorded in both moods, <id>-c calm and <id>-x lively. in: a sentence with the piece in it. uses: how often in 960 races. first: needed for the first race in races.json. seconds: how long the recorded clip is, for a name calm and lively', pieces: clips.map(q => ({ ...q, seconds: long.get(q.id) })), names: spoken.map(q => ({ ...q, seconds: long.get(q.id), first: first.has(`${q.id}-c`) || first.has(`${q.id}-x`) })) }, null, 1));
writeFileSync(new URL('./races.json', import.meta.url), JSON.stringify(demo, null, 1));
const n = k => clips.filter(q => q.mood === k).length; console.log(`pieces: ${clips.length} (${n(CALM)} calm, ${n(LIVELY)} lively), names: ${spoken.length} x 2. Together ${clips.length + 2 * spoken.length} clips. For the first race: ${first.size}`);
console.log(`checked on ${sentences} sentences, ${(joins / sentences).toFixed(1)} clips each. Missing: ${missing.size ? [...missing].join(' | ') : 'none'}`); if (missing.size) process.exitCode = 1;
console.log('never used in those races:', clips.filter(q => !q.uses).length);
console.log(`new since the recording: ${fresh.length ? fresh.join(' | ') : 'none'}. No longer said: ${gone.length ? gone.join(' | ') : 'none'}`);
