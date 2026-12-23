// Version 2 rules: races, courses and the cup must behave exactly as the tuned reference in next/.
// Run: node --test acceptance/rules2.test.mjs                 (checks src/shared/race.js and src/shared/cup.js)
//      RULES=../next node --test acceptance/rules2.test.mjs   (checks this test against the reference)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ref from '../next/race.js';
import * as refCup from '../next/cup.js';
import { seeded, shuffle, allAI, onePerson, party, KEYS } from '../next/tune.mjs';
import { cups } from '../next/tune-cup.mjs';
const from = process.env.RULES || '../src/shared', game = await import(`${from}/race.js`), cup = await import(`${from}/cup.js`);
const MIX = ['leader', 'leader', 'leader', 'stalker', 'stalker', 'stalker', 'stalker', 'closer', 'closer', 'closer'];

function race(rules, course, mode, seed, riders, tired) {
  const rnd = seeded(seed), script = seeded(seed + 7), f = shuffle(MIX.slice(), rnd).map((style, i) => ({ style, human: riders.includes(i), tired: tired.includes(i) })), c = rules.COURSES[course], R = rules.makeRace(f, rnd, c, mode);
  for (let n = 0; R.finished < 10 && R.t < rules.timeLimit(c); n++) {
    if (n % 20 === 0) for (const i of riders) { const h = R.horses[i], left = c.len - h.s; h.steer = Math.floor(script() * 3) - 1; h.effort = left < c.sprint ? 3 : 1 + Math.floor(script() * 3); if (script() < (left < 240 ? 0.3 : 0.01)) rules.whip(R, h); }
    if (n === 900 && riders.length) R.horses[riders[0]].human = false; // a phone drops: the AI rides on
    if (n === 1100 && riders.length) R.horses[riders[0]].human = true;
    rules.step(R, 1 / 30);
  }
  return R.horses.map(h => [h.done, h.stamina, h.heart, h.x, h.kick].map(v => v.toFixed(6)).join(' '));
}

test('every course and both modes give the same times, Stamina, Heart and lines as the tuned reference', () => {
  assert.deepEqual(Object.keys(game.COURSES), Object.keys(ref.COURSES)); assert.deepEqual(Object.keys(game.MODES), ['normal', 'expert']);
  for (const mode of ['normal', 'expert']) for (const c in ref.COURSES) for (let k = 1; k <= 8; k++) { const riders = [0, 3, 5, 8].slice(0, k % 5), tired = k % 2 ? [3, 6] : []; assert.deepEqual(race(game, c, mode, k * 211, riders, tired), race(ref, c, mode, k * 211, riders, tired), `${mode} ${c} race ${k}`); }
  assert.deepEqual(race(game, 'classic', undefined, 5, [1], []), race(ref, 'classic', 'normal', 5, [1], []), 'Normal is the mode when none is given');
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

test('NORMAL: riding badly still finishes in the first five, people beat the AI, and riding well still pays', () => {
  for (const key in ref.COURSES) {
    const c = ref.COURSES[key], N = 60;
    for (const s of KEYS) { const bad = onePerson(c, s, 'beginner', N, 'normal'), good = onePerson(c, s, 'careful', N, 'normal'); console.log(`  ${key} ${s} alone: beginner ${bad.place.toFixed(1)}, in first five ${bad.five.toFixed(0)}% | careful ${good.place.toFixed(1)}, wins ${good.wins.toFixed(0)}%`);
      assert.ok(bad.five >= 85, `${key} ${s}: a beginner is in the first five only ${bad.five.toFixed(0)}% of the time`); assert.ok(bad.place - good.place >= 0.4, `${key} ${s}: riding well hardly pays`); assert.ok(good.wins <= 95, `${key} ${s}: too easy`); }
    const one = party(c, 'normal', ['beginner', 'careful', 'careful', 'careful'], N), flat = party(c, 'normal', ['beginnerFlatOut', 'careful', 'careful', 'careful'], N), four = party(c, 'normal', Array(4).fill('beginner'), N);
    console.log(`  ${key} with three careful friends: beginner in first five ${one.five[0].toFixed(0)}%, flat out all the way ${flat.five[0].toFixed(0)}% | four beginners: a person wins ${four.person.toFixed(0)}%`);
    assert.ok(one.five[0] >= 85); assert.ok(flat.five[0] >= 60); assert.ok(one.person >= 90); assert.ok(four.person >= 65);
    assert.ok(party(c, 'normal', ['beginnerPress', 'careful', 'careful', 'careful'], N).place[0] >= 2, 'holding Press all the way must not be the best plan');
  }
});

test('Heart matters in both modes; in Expert flat out never wins and hills punish the wrong effort', () => {
  for (const mode of ['normal', 'expert']) for (const key in ref.COURSES) { const c = ref.COURSES[key], gain = [];
    for (const s of KEYS) { const full = onePerson(c, s, 'careful', 60, mode, 100), none = onePerson(c, s, 'careful', 60, mode, 0); gain.push(none.time - full.time); assert.ok(none.time - full.time >= 0.2, `${mode} ${key} ${s}: Heart is too weak`);
      if (mode === 'expert') { assert.ok(onePerson(c, s, 'flatOut', 40, mode).wins <= 3); if (c.hills.length) assert.ok(onePerson(c, s, 'hillsWrong', 60, mode).place - onePerson(c, s, 'careful', 60, mode).place >= 2); } }
    console.log(`  ${mode} ${key}: a full Heart gains ${gain.map((g, i) => `${KEYS[i]} ${g.toFixed(2)} s`).join(', ')}`); }
});

test('the cup keeps score, horses, tiredness and gates as the reference does', () => {
  for (const races of [3, 5]) for (let k = 1; k <= 60; k++) {
    const play = rules => { const rnd = seeded(k * 613 + races), n = 1 + k % 4, C = rules.makeCup(Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'R' + i })), races, rnd, k % 2 ? 'normal' : 'expert'), log = [];
      while (!rules.isOver(C)) { const picks = {}; for (const r of C.riders.filter(q => q.person)) { const ok = KEYS.filter(s => rules.canRide(C, r, s)); assert.ok(ok.length, 'a rider always has a horse to ride'); picks[r.id] = { style: rnd() < 0.3 ? rules.autoPick(C, r, ref.COURSES[C.courses[C.next]].best) : ok[Math.floor(rnd() * ok.length)], gate: ['inside', 'middle', 'outside', undefined][Math.floor(rnd() * 4)] }; }
        const e = rules.cupEntries(C, picks, rnd), order = e.map(q => q.id); for (let i = 9; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        log.push(JSON.stringify(e)); rules.scoreRace(C, e, order); log.push(rules.standings(C).map(r => [r.id, r.points, r.wins].join(':')).join(' ')); }
      for (const r of C.riders) { const c = KEYS.map(s => r.ran.filter(x => x === s).length); assert.ok(c.every(x => x >= 1 && x <= (races === 3 ? 1 : 2)), 'every horse runs at least once and not too often'); }
      return [...log, JSON.stringify(rules.podium(C)), JSON.stringify(C)]; };
    assert.deepEqual(play(cup), play(refCup), `${races} races, cup ${k}`);
  }
});

test('in a cup, matching horses to courses beats doing the opposite, and the final can change the winner', () => {
  const plan = (...o) => c => o[c.next], four = [plan('leader', 'stalker', 'closer'), plan('closer', 'leader', 'stalker'), plan('stalker', 'closer', 'leader'), plan('leader', 'closer', 'stalker')];
  for (const mode of ['normal', 'expert']) { const r = cups(3, four, 120, mode); console.log(`  ${mode} ${JSON.stringify(r)}`); assert.ok(r.points[0] > r.points[1] + 2, 'the suited order should score more'); assert.ok(r['final changes winner %'] >= 30); }
});
