// Names, jackets and spectators must not change a race. acceptance/results.json holds results of the game as it was live on 24 December 2026
// (commit c3c08be), played through the room with fixed random numbers. The same riders with the same numbers must still get the same results.
// Run: node --test acceptance/results.test.mjs
// If this fails after adding names or jackets, something new is drawing from the room's own random numbers (`rnd`). Give it random numbers of its own.
// It also relies on the 7 second countdown staying as it is when nobody is spectating.
// It relies on: new Room({ send, rnd, code }), message(), tick(), TICK; a join without a role riding as a jockey in a ready-made jacket; `start` with a roster in gate order holding id, human, style and ability; `result` with order [{ i, time }].
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { Room, TICK } from '../src/shared/room.js';
import { VERSION } from '../src/shared/protocol.js';
const FILE = new URL('./results.json', import.meta.url), COURSES = ['valley1200', 'valley1650', 'shatin1600', 'shatin1000'], STYLES = ['leader', 'stalker', 'closer'], seeded = s => () => (s = (s * 48271) % 2147483647) / 2147483647;

function play(seed, riders, setup, extra = []) { // riders ride by a script of their own. extra: more joins, for the build's own tests
  const got = {}, all = [], room = new Room({ send: (cid, m) => { (got[cid] ??= []).push(structuredClone(m)); }, rnd: seeded(seed), code: 'ABCD' }), script = seeded(seed + 99), names = ['a', 'b', 'c', 'd'].slice(0, riders); let now = 100;
  const tell = (cid, m) => room.message(cid, JSON.stringify(m), now), last = k => (got.a || []).filter(m => m.k === k).at(-1), count = k => (got.a || []).filter(m => m.k === k).length;
  names.forEach((c, i) => tell(c, { k: 'join', v: VERSION, name: c, style: STYLES[(seed + i) % 3], token: `token-${c}-0000`, create: i === 0 })); extra.forEach(f => f(tell));
  tell('a', { k: 'setup', time: 'night', random: false, ...setup }); names.forEach(c => tell(c, { k: 'ready', ready: true })); tell('a', { k: 'start' });
  const races = setup.game === 'single' ? 1 : setup.game;
  for (let r = 0; r < races; r++) {
    if (races > 1) names.forEach((c, i) => tell(c, { k: 'pick', style: STYLES[(seed + i + r) % 3], gate: ['inside', undefined, 'outside', 'middle'][i] }));
    const before = r; for (let n = 0; count('result') <= before && n < 30 * 400; n++) { now += TICK; if (n % 12 === 0) for (const c of names) tell(c, { k: 'in', steer: Math.floor(script() * 3) - 1, effort: 1 + Math.floor(script() * 3), ...(script() < 0.02 ? { whip: 1 } : {}) }); room.tick(now); }
    const start = last('start'), result = last('result'); all.push({ course: start.course, field: start.roster.map(q => `${q.human ? q.id : '-'} ${q.style} ${q.ability.toFixed(3)}`), order: result.order.map(o => [o.i, +o.time.toFixed(3)]) });
    if (races > 1) names.forEach(c => tell(c, { k: 'next' }));
  }
  return all;
}
const CASES = []; for (const mode of ['normal', 'expert']) { COURSES.forEach((course, k) => { for (const riders of [1, 3, 4]) CASES.push([1000 + 17 * k + riders, riders, { game: 'single', course, mode }]); }); CASES.push([501, 3, { game: 3, course: 'valley1200', mode }], [502, 2, { game: 5, course: 'valley1200', mode }]); }
if (process.env.RECORD === 'yes') writeFileSync(FILE, JSON.stringify(CASES.map(c => play(...c))) + '\n');
const kept = JSON.parse(readFileSync(FILE, 'utf8'));
CASES.forEach((c, k) => test(`${c[2].game === 'single' ? c[2].course : `cup of ${c[2].game}`}, ${c[2].mode}, ${c[1]} riding: the same field and the same result as before`, () => assert.deepEqual(play(...c), kept[k])));
