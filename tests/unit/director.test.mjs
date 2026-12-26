// The television director: every camera is given time to be looked at. On 26 December 2026 the owner saw a picture "stuck in a prior camera angle for half a second while it was flickering":
// at Happy Valley 1650 m the closer picture came on just before the bend and was cut off after a moment, in half of all races, and two blends of 0.42 s ran into each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRace, step, COURSES } from '../../src/shared/race.js';
import { Director } from '../../src/client/tv/director.js';
const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647, STYLES = ['leader', 'stalker', 'closer'];

function shots(key, seed) { // [name, seconds] of every picture until the last horse is home
  const rnd = seeded(seed * 7919 + 11), course = COURSES[key], R = makeRace(Array.from({ length: 10 }, (_, i) => ({ id: i, name: '', style: STYLES[(i + seed) % 3], human: false })), rnd, course, seed % 2 ? 'normal' : 'expert'), D = new Director(course), list = [];
  for (let k = 0; R.finished < 10 && R.t < 200; k++) { step(R, 1 / 30); const name = D.pick(R, 0); if (name !== D.shot) { D.shot = name; D.since = R.t; list.push([name, 0]); } list.at(-1)[1] += 1 / 30; }
  return list;
}
test('no picture is cut off: each camera stays on for at least three seconds, on every course', () => {
  for (const key of Object.keys(COURSES)) for (let seed = 1; seed <= 40; seed++) { const list = shots(key, seed); for (const [name, seconds] of list) assert.ok(seconds >= 3, `${key}, race ${seed}: ${name} for ${seconds.toFixed(2)} s in ${list.map(([n, t]) => `${n} ${t.toFixed(1)}`).join(', ')}`); }
});
test('the cameras come in the order of a broadcast', () => {
  for (const key of Object.keys(COURSES)) { const names = shots(key, 3).map(([n]) => n); assert.deepEqual(names.slice(0, 3), ['off', 'jump', 'wide']); assert.equal(names.at(-1), 'runin'); assert.equal(names.includes('corner'), COURSES[key].bends.length > 0); assert.equal(names.includes('headon'), COURSES[key].place === 'shatin', 'the straight at Happy Valley is too short for the head-on camera'); }
});
