// The race rules were playtested and liked. Version 1 must keep them exactly.
// Run: node --test acceptance/rules.test.mjs   (checks src/shared/race.js)
//      RULES=../prototype/race.js node --test acceptance/rules.test.mjs   (checks this test against the original)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as original from '../prototype/race.js';
const game = await import(process.env.RULES || '../src/shared/race.js');

const MIX = ['leader', 'stalker', 'closer', 'stalker', 'leader', 'closer', 'stalker', 'leader', 'closer', 'stalker'];
const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

function run(rules, seed, riders) { // riders: gate numbers ridden by a scripted person
  const R = rules.makeRace(MIX.map((style, i) => ({ style, human: riders.includes(i) })), seeded(seed)), script = seeded(seed + 7);
  for (let n = 0; R.finished < 10 && n < 30 * 150; n++) {
    if (n % 20 === 0) for (const i of riders) { const h = R.horses[i], left = rules.TRACK.len - h.s; h.steer = Math.floor(script() * 3) - 1; h.effort = left < 330 ? 3 : 1 + Math.floor(script() * 2); if (left < 240 && script() < 0.3) rules.whip(h); }
    rules.step(R, 1 / 30);
  }
  return R.horses.map(h => [h.done, h.stamina, h.heart, h.x].map(v => v.toFixed(6)).join(' '));
}

test('same finishing times, stamina, heart and lines as the playtested rules', () => {
  for (let k = 1; k <= 12; k++) assert.deepEqual(run(game, k * 101, []), run(original, k * 101, []), `AI race ${k}`);
  for (let k = 1; k <= 12; k++) assert.deepEqual(run(game, k * 211, [0, 3, 5, 8].slice(0, 1 + (k % 4))), run(original, k * 211, [0, 3, 5, 8].slice(0, 1 + (k % 4))), `ridden race ${k}`);
});

test('styles stay balanced in the standard field of 3 leaders, 4 stalkers and 3 closers', () => {
  const N = 300, wins = { leader: 0, stalker: 0, closer: 0 }, count = { leader: 3, stalker: 4, closer: 3 };
  for (let k = 0; k < N; k++) {
    const rnd = seeded(5000 + k * 37), gates = MIX.slice(); for (let i = 9; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [gates[i], gates[j]] = [gates[j], gates[i]]; }
    const R = game.makeRace(gates.map(style => ({ style })), rnd); for (let n = 0; R.finished < 1 && n < 4500; n++) game.step(R, 1 / 30);
    wins[R.horses.find(h => h.done).style]++;
  }
  for (const s in wins) { const pct = 100 * wins[s] / N / count[s]; console.log(`  ${s}: ${pct.toFixed(1)}% of races won per horse (10% is even)`); assert.ok(pct >= 5 && pct <= 16, `${s} wins ${pct.toFixed(1)}% per horse`); }
});

test('going flat out all the way does not win', () => {
  let won = 0; for (let k = 0; k < 60; k++) { const R = game.makeRace(MIX.map((style, i) => ({ style, human: i === 3 })), seeded(900 + k * 53)); R.horses[3].effort = 3; for (let n = 0; R.finished < 1 && n < 4500; n++) game.step(R, 1 / 30); if (R.horses[3].done) won++; }
  assert.ok(won <= 3, `won ${won} of 60`);
});
