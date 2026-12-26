// The recorded caller: which clips a sentence is made of, and that they follow each other exactly. How it sounds can only be judged by ear.
import test from 'node:test';
import assert from 'node:assert/strict';
import { everything, own, pack, LIST, rowsOf, wav } from '../pack.mjs';
import { Recorded, Pack, stretch, unzip, plain } from '../../src/client/tv/recorded.js';
import { Speaker, CALLS } from '../../src/client/tv/calls.js';
import { MOOD } from '../../src/client/tv/pieces.js';
import { Caller } from '../../src/shared/caller.js';
import { makeRace, step, COURSES, timeLimit } from '../../next/race.js';
import { seeded, shuffle, rideLike, KEYS, MIX } from '../../next/tune.mjs';
import { TEXT } from '../../src/client/text.js';

const buffer = b => new Uint8Array(b).buffer; let clock = 0, started = [];
class Clip { constructor(d, rate) { this.d = d; this.sampleRate = rate; this.length = d.length; this.duration = d.length / rate; } getChannelData() { return this.d; } copyToChannel(d) { this.d = d; } }
globalThis.OfflineAudioContext = class { async decodeAudioData(a) { const v = new DataView(a), n = v.getUint32(40, true) / 2, rate = v.getUint32(24, true); if (v.getUint32(0) !== 0x52494646) throw new Error('not a sound'); return new Clip(Float32Array.from({ length: n }, (_, i) => v.getInt16(44 + 2 * i, true) / 32768), rate); } };
const node = () => ({ gain: { value: 1, setTargetAtTime() {} }, connect() {}, disconnect() {} });
const ctx = { get currentTime() { return clock; }, createGain: node, createBuffer: (c, n, rate) => new Clip(new Float32Array(n), rate), createBufferSource: () => { const s = { connect() {}, start(t) { s.at = t; started.push(s); }, stop(t) { s.cut = t; } }; return s; } };
const whole = buffer(everything()), voice = async (file = whole) => { const r = new Recorded({ sound: { line: { ctx, out: {} } } }); r.main = await Pack.open(file); await r.main.warm(r.main.said.values()); return r; }; // as load() does: the names only when a race begins
const named = async r => { const all = [...r.cast, ...r.horses].filter(Boolean); while (!all.every(q => ['c', 'x'].every(m => q.pack.clips.has(`${q.base}-${m}`)))) await new Promise(f => setTimeout(f, 2)); }; // the names are loaded when a race begins, seven seconds before the off
const HORSES = TEXT.zh.horses, RIVALS = TEXT.zh.rivals, runner = (text, i, person = false) => ({ text, person, horse: HORSES[i] });
const speaker = (r, runners, race = {}) => new Speaker('zh', { ...r.begin(runners), race: { place: 'valley', night: true, len: 1650, straight: false, no: 1, of: 1, final: false, ...race } });
const call = (key, who = [], q = {}) => ({ key, who, n: 4, m: 2, level: 1, ...q });

test('every zip is read, stored or compressed, in a folder or not, and rubbish is refused', async () => {
  const z = await unzip(whole); assert.equal(z.size, 1 + LIST.pieces.length + 2 * LIST.names.length); const p = await Pack.open(buffer(pack(rowsOf([{ id: 'p00', text: 'Zoe' }]), { top: 'our-names-pack/' }))); assert.equal(p.names.get('zoe').base, 'p00');
  for (const bad of [new ArrayBuffer(0), buffer(Buffer.from('hello, this is not a zip file at all')), buffer(wav(0.1, 200))]) await assert.rejects(Pack.open(bad)); const r = await voice(); await assert.rejects(r.keep(buffer(pack([]))), /no names/);
});
test('people are called by the name they typed, their own people’s file first, and by their horse’s name if it was never recorded', async () => {
  const r = await voice(); await r.keep(buffer(own(['阿寶', 'Ann']))); r.begin([runner('  ANN 🏇', 0, true), runner('阿寶', 1, true), runner('Tommy Chan', 2, true), runner('Xqzy', 3, true), runner('🔥', 4, true), runner(RIVALS[2], 5)]);
  assert.deepEqual(r.cast.map(q => [q.base[0], q.text]), [['p', 'Ann'], ['p', '阿寶'], ['n', 'Tommy'], ['h', HORSES[3]], ['h', HORSES[4]], ['r', RIVALS[2]]]); assert.equal(plain('Ａnn  Lee!'), 'ann lee');
  r.own = null; r.begin([runner('阿寶', 1, true)]); assert.equal(r.cast[0].text, HORSES[1], 'forgotten');
});
test('nobody rides themselves: with no name recorded, the horse is named once', async () => {
  const r = await voice(), s = speaker(r, [runner('Xqzy', 3, true), runner('Ann', 4, true)]); await named(r); assert.equal(r.tell(s, call('mount', [0])), null); assert.match(r.tell(s, call('mount', [1])), /Ann/);
  assert.equal(r.tell(s, call('result', [0], { time: 104.36 })), `頭馬${HORSES[3]}，時間一分四十四秒三六`); assert.equal(r.tell(s, call('result', [1], { time: 64.05 })), `頭馬Ann，策騎${HORSES[4]}，時間一分零四秒零五`);
});
test('the clips of a sentence follow each other to the millisecond, with a short rest at a comma after a name', async () => {
  const r = await voice(), s = speaker(r, RIVALS.map((t, i) => runner(t, i))); await named(r); clock = 100; started = []; const text = r.tell(s, call('then', [0, 1, 2])); assert.match(text, /梅姨，電車伯，錦鯉船長。$/); assert.ok(r.busy);
  started.forEach((q, i) => { if (!i) return; const was = started[i - 1], gap = q.at - (was.at + was.buffer.duration); assert.ok(Math.abs(gap - (i > 1 ? 0.06 : 0)) < 1e-9, `gap ${gap}`); }); const last = started.at(-1); clock = last.at + last.buffer.duration + 0.05; assert.ok(!('until' in (r.said ?? {})) || clock < r.said.until || !r.busy); clock += 0.1; assert.ok(!r.busy, 'and then it is quiet');
  started = []; r.tell(s, call('then', [3, 4, 5])); const cut = [...started]; r.tell(s, call('off')); assert.ok(cut.every(q => q.cut <= clock + 0.08), 'a call that may interrupt does so at once');
});
test('a clip that is missing never leaves a hole: another wording is used, or nothing is said', async () => {
  const bad = LIST.pieces.find(q => q.text === '帶頭，' && q.mood === 'calm').id, r = await voice(buffer(everything({ without: q => q.id === bad }))), s = speaker(r, RIVALS.map((t, i) => runner(t, i))); await named(r);
  for (let k = 0; k < 6; k++) { const t = r.tell(s, call('order', [0, 1, 2])); assert.ok(t && !t.includes('帶頭'), t); } const none = await voice(buffer(everything({ without: q => q.text.includes('落斜') }))); assert.equal(none.tell(speaker(none, RIVALS.map((t, i) => runner(t, i))), call('dip')), null);
});
test('in a browser that cannot play the clips, the browser’s own voice goes on', async () => {
  const was = globalThis.fetch, ctxWas = globalThis.OfflineAudioContext; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => whole }); try {
    let told = 0; const good = new Recorded({ sound: {}, changed: () => told++ }); await good.load('x'); assert.ok(good.has('zh')); globalThis.OfflineAudioContext = class { async decodeAudioData() { throw new Error('no Ogg here'); } };
    const bad = new Recorded({ sound: {}, changed: () => told++ }); await bad.load('x'); assert.ok(!bad.has('zh') && !bad.loading); assert.equal(told, 2); } finally { globalThis.fetch = was; globalThis.OfflineAudioContext = ctxWas; }
});
test('if the computer’s sound stands still, the sentence is given up', async () => {
  const r = await voice(), s = speaker(r, RIVALS.map((t, i) => runner(t, i))), real = performance.now.bind(performance); let skip = 0; performance.now = () => real() + skip;
  try { clock = 50; assert.ok(r.tell(s, call('dip'))); const long = r.said.until - r.said.from; skip = (long * 1.4 + 1) * 1000; assert.ok(r.busy, 'a little late is no reason'); skip = (long * 1.5 + 2) * 1000; assert.ok(!r.busy); } finally { performance.now = real; }
});
test('faster and slower keep the pitch', () => {
  const rate = 32000, d = Float32Array.from({ length: rate }, (_, i) => Math.sin(2 * Math.PI * 220 * i / rate)), crossings = q => { let n = 0; for (let i = 1; i < q.length; i++) if (q[i - 1] < 0 && q[i] >= 0) n++; return n / (q.length / rate); };
  for (const speed of [0.85, 1.2]) { const q = stretch(d, speed); assert.ok(Math.abs(q.length / rate - 1 / speed) < 0.03, `${speed}: ${q.length / rate} s`); assert.ok(Math.abs(crossings(q) - 220) < 5, `${speed}: ${crossings(q)} Hz`); assert.ok(Math.max(...q.slice(2000, -2000).map(Math.abs)) < 1.15); } assert.equal(stretch(d, 1), d); assert.ok(stretch(new Float32Array(200), 1.2).length > 0);
});
test('every kind of call has a mood', () => { assert.deepEqual(Object.keys(MOOD).sort(), Object.keys(CALLS.zh).sort()); });
test('whole races: nothing is ever missing, the riders are greeted in time, and it is seldom silent', async () => {
  const r = await voice(), share = []; let longest = 0, races = 0, greeted = 0;
  for (const [key, info] of [['valley1200', {}], ['valley1650', { no: 5, of: 5, final: true }], ['shatin1600', { no: 2, of: 5, place: 'shatin', night: false }], ['shatin1000', { place: 'shatin', straight: true }]]) for (const names of [['Ann'], ['Ann', 'Ben', '阿明', 'Xqzy']]) for (let seed = 1; seed <= 6; seed++) {
    const rnd = seeded(seed), course = COURSES[key], styles = ['stalker', 'leader', 'closer', 'stalker'], want = { ...MIX }, bots = []; names.forEach((_, i) => want[styles[i]]--); while (bots.length < 10 - names.length) { const k = KEYS.slice().sort((a, b) => want[b] - want[a])[0]; want[k]--; bots.push({ style: k, name: RIVALS[bots.length] }); }
    const R = makeRace(shuffle([...names.map((name, id) => ({ name, style: styles[id], human: true, id })), ...bots], rnd), rnd, course, 'normal'), rides = names.map((_, k) => rideLike('careful', R.horses.find(h => h.id === k))), caller = new Caller({ course, runners: R.horses.map(h => ({ person: h.person })) }), s = speaker(r, R.horses.map((h, i) => ({ text: h.name, person: h.person, horse: HORSES[i] })), { len: course.len, ...info }); await named(r);
    let wait = 7, talk = 0, quiet = 0, busy = false; clock = 0; r.said = null; const keys = [];
    const look = at => { const now = r.busy; if (busy && !now) caller.spoken(at); busy = now; const c = caller.look(R, Math.max(0, wait), now); if (c) { const t = r.tell(s, c); assert.ok(t || (c.key === 'mount' && r.cast[c.who[0]].byHorse), `${key} ${seed}: nothing for ${c.key}`); if (t) { busy = true; keys.push([c.key, at]); if (c.key === 'people') greeted++; } } if (at > 0 && !R.finished) { if (r.busy) { talk += 0.1; quiet = 0; } else { quiet += 0.1; longest = Math.max(longest, quiet); } } };
    while (wait > 0) { look(-wait); wait -= 0.1; clock += 0.1; } wait = 0; for (let n = 0; R.finished < 10 && R.t < timeLimit(course); n++) { rides.forEach(f => f(R)); step(R, 1 / 30); clock += 1 / 30; if (n % 3 === 0) look(R.t); }
    const end = R.horses.map(h => ({ i: h.i, time: h.done })).sort((x, y) => x.time - y.time); r.said = null; if (caller.contest) assert.ok(r.tell(s, caller.settled(caller.contest)), `${key} ${seed}: the photo`); assert.match(r.tell(s, caller.result(end)) ?? `nothing for ${end[0].time}`, /^頭馬.+時間/, `${key} ${seed}: the result`);
    races++; share.push(talk / Math.min(...R.horses.map(h => h.done).filter(Boolean)));
  }
  const mean = share.reduce((a, b) => a + b) / share.length; console.log(`    ${races} races: talking ${(100 * mean).toFixed(0)}% of the time, longest silence ${longest.toFixed(1)} s, riders greeted in ${greeted}`); assert.equal(greeted, races); assert.ok(mean > 0.65 && mean < 0.9); assert.ok(longest < 4.5, `${longest}`);
});
