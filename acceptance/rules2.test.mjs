// Version 2 rules: races, courses and the cup must behave exactly as the tuned reference in next/.
// Run: node --test acceptance/rules2.test.mjs                 (checks src/shared/race.js and src/shared/cup.js)
//      RULES=../next node --test acceptance/rules2.test.mjs   (checks this test against the reference)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ref from '../next/race.js';
import * as refCup from '../next/cup.js';
import { seeded, field, allAI, onePerson, KEYS } from '../next/tune.mjs';
import { cups } from '../next/tune-cup.mjs';
const from = process.env.RULES || '../src/shared', game = await import(`${from}/race.js`), cup = await import(`${from}/cup.js`);

function race(rules, course, seed, riders, tired) {
  const rnd = seeded(seed), script = seeded(seed + 7), f = field(rnd).map((e, i) => ({ ...e, human: riders.includes(i), tired: tired.includes(i) })), c = rules.COURSES[course], R = rules.makeRace(f, rnd, c);
  for (let n = 0; R.finished < 10 && R.t < rules.timeLimit(c); n++) {
    if (n % 20 === 0) for (const i of riders) { const h = R.horses[i], left = c.len - h.s; h.steer = Math.floor(script() * 3) - 1; h.effort = left < c.sprint ? 3 : 1 + Math.floor(script() * 2); if (left < 240 && script() < 0.3) rules.whip(R, h); }
    rules.step(R, 1 / 30);
  }
  return R.horses.map(h => [h.done, h.stamina, h.heart, h.x, h.kick].map(v => v.toFixed(6)).join(' '));
}

test('every course gives the same times, Stamina, Heart and lines as the tuned reference', () => {
  assert.deepEqual(Object.keys(game.COURSES), Object.keys(ref.COURSES));
  for (const c in ref.COURSES) for (let k = 1; k <= 8; k++) { const riders = [0, 3, 5, 8].slice(0, k % 5), tired = k % 2 ? [3, 6] : []; assert.deepEqual(race(game, c, k * 211, riders, tired), race(ref, c, k * 211, riders, tired), `${c} race ${k}`); }
});

test('no gate and no style is unfair, and each course favours its own style', () => {
  for (const key in ref.COURSES) {
    const c = ref.COURSES[key], a = allAI(c, 700);
    console.log(`  ${key}: wins by gate ${a.gate.map(x => x.toFixed(0)).join(' ')}% | per horse ${KEYS.map(k => `${k} ${a.style[k].toFixed(0)}%`).join(', ')}`);
    a.gate.forEach((w, i) => assert.ok(w >= 4 && w <= 17, `${key} gate ${i + 1} wins ${w.toFixed(1)}%`));
    for (const k of KEYS) assert.ok(a.style[k] >= 3 && a.style[k] <= 21, `${key} ${k} wins ${a.style[k].toFixed(1)}% per horse`);
    if (c.best) for (const k of KEYS) if (k !== c.best) assert.ok(a.style[c.best] > a.style[k] + 1, `${key} should favour the ${c.best}`);
  }
});

test('Heart matters, flat out never wins, and hills punish the wrong effort', () => {
  for (const key in ref.COURSES) for (const s of KEYS) {
    const c = ref.COURSES[key], full = onePerson(c, s, 'careful', 100, 100), none = onePerson(c, s, 'careful', 100, 0), flat = onePerson(c, s, 'flatOut', 60);
    console.log(`  ${key} ${s}: a full Heart gains ${(none.time - full.time).toFixed(2)} s and ${(none.place - full.place).toFixed(1)} places`);
    assert.ok(none.time - full.time >= 0.25 && none.place - full.place >= 1, `${key} ${s}: Heart is too weak`); assert.ok(flat.wins <= 3, `${key} ${s}: flat out wins ${flat.wins}%`);
    if (c.hills.length) { const good = onePerson(c, s, 'careful', 100), bad = onePerson(c, s, 'hillsWrong', 100); assert.ok(bad.place - good.place >= 2, `${s}: riding the hill wrongly costs only ${(bad.place - good.place).toFixed(1)} places`); }
  }
});

test('the cup keeps score, horses, tiredness and gates as the reference does', () => {
  for (const races of [3, 5]) for (let k = 1; k <= 60; k++) {
    const play = rules => { const rnd = seeded(k * 613 + races), n = 1 + k % 4, C = rules.makeCup(Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'R' + i })), races, rnd), log = [];
      while (!rules.isOver(C)) { const picks = {}; for (const r of C.riders.filter(q => q.person)) { const ok = KEYS.filter(s => rules.canRide(C, r, s)); assert.ok(ok.length, 'a rider always has a horse to ride'); picks[r.id] = { style: rnd() < 0.3 ? rules.autoPick(C, r, ref.COURSES[C.courses[C.next]].best) : ok[Math.floor(rnd() * ok.length)], gate: ['inside', 'middle', 'outside', undefined][Math.floor(rnd() * 4)] }; }
        const e = rules.cupEntries(C, picks, rnd), order = e.map(q => q.id); for (let i = 9; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        log.push(JSON.stringify(e)); rules.scoreRace(C, e, order); log.push(rules.standings(C).map(r => [r.id, r.points, r.wins].join(':')).join(' ')); }
      for (const r of C.riders) { const c = KEYS.map(s => r.ran.filter(x => x === s).length); assert.ok(c.every(x => x >= 1 && x <= (races === 3 ? 1 : 2)), 'every horse runs at least once and not too often'); }
      return [...log, JSON.stringify(rules.podium(C)), JSON.stringify(C)]; };
    assert.deepEqual(play(cup), play(refCup), `${races} races, cup ${k}`);
  }
});

test('in a cup, matching horses to courses beats doing the opposite, and the final can change the winner', () => {
  const plan = (...o) => c => o[c.next], r = cups(3, [plan('leader', 'stalker', 'closer'), plan('closer', 'leader', 'stalker'), plan('stalker', 'closer', 'leader'), plan('leader', 'closer', 'stalker')], 120);
  console.log('  ' + JSON.stringify(r)); assert.ok(r.points[0] > r.points[1] + 2, 'the suited order should score more'); assert.ok(r['final changes winner %'] >= 35);
});
