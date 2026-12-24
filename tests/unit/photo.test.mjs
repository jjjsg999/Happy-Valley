// The acceptance test covers the photo's rules. Here: what the phone does with them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { contested, Recorder, REPLAY } from '../../src/shared/photo.js';

const o = (i, time, person = false) => ({ i, time, person });
test('a photo only for 1st, 2nd or 3rd, a person before a pair of AI horses', () => {
  assert.equal(contested([o(0, 60), o(1, 60.02), o(2, 61), o(3, 62)]).place, 1);
  assert.equal(contested([o(0, 60), o(1, 61), o(2, 61.01, true), o(3, 62)]).place, 2);
  assert.equal(contested([o(0, 60), o(1, 60.5), o(2, 61), o(3, 61.01, true)]).place, 3);
  assert.equal(contested([o(0, 60), o(1, 61), o(2, 61.01), o(3, 62)]), null, 'AI horses, not for first');
  assert.equal(contested([o(0, 60), o(1, 61), o(2, 62), o(3, 0)]), null);
  assert.equal(contested([o(0, 60, true), o(1, 60.1), o(2, 62), o(3, 63)]).margin, 'threeQuarters', 'most of a length is close enough for the win');
  assert.equal(contested([o(0, 60), o(1, 61, true), o(2, 61.06), o(3, 63)]), null, 'but not for 2nd');
});
test('a phone that was away for the finish goes straight to the photo', () => {
  const horses = t => Array.from({ length: 10 }, (_, i) => ({ s: 100 + 17 * t - i, x: 1, v: 17, vx: 0, ph: t, effort: 3, burst: 0, done: 0 }));
  const tape = new Recorder(); for (let t = 0; t < 3; t += 1 / 15) tape.add(t, horses(t));
  const shot = { time: 2, gap: 0.01 };
  assert.ok(tape.covers(shot)); assert.equal(tape.covers({ time: REPLAY.before - 0.1, gap: 0.01 }), false); assert.equal(tape.covers({ time: 3, gap: 0.01 }), false);
  assert.equal(new Recorder().covers(shot), false);
});
