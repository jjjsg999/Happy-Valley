// Version 2 rules: races, courses, the cup, the coach and the photo finish must behave exactly as the tuned reference in next/.
// Run: node --test acceptance/rules2.test.mjs                 (checks race.js, cup.js, coach.js, photo.js and track.js in src/shared/)
//      RULES=../next node --test acceptance/rules2.test.mjs   (checks this test against the reference)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ref from '../next/race.js';
import * as refCup from '../next/cup.js';
import * as refPhoto from '../next/photo.js';
import * as refTrack from '../next/track.js';
import { Coach as RefCoach } from '../next/coach.js';
import { seeded, shuffle, allAI, onePerson, party, evened, sides, race as play, KEYS } from '../next/tune.mjs';
import { cups, suited, only, any } from '../next/tune-cup.mjs';
import { coached } from '../next/tune-coach.mjs';
const from = process.env.RULES || '../src/shared', load = f => import(`${from}/${f}.js`), game = await load('race'), cup = await load('cup'), photo = await load('photo'), track = await load('track'), { Coach } = await load('coach');
const MIX = ['leader', 'leader', 'leader', 'stalker', 'stalker', 'stalker', 'stalker', 'closer', 'closer', 'closer'], mean = a => a.reduce((x, y) => x + y, 0) / a.length;

// One race with scripted riders. watch(R) is called after every step.
function race(rules, course, mode, seed, riders, watch) {
  const rnd = seeded(seed), script = seeded(seed + 7), f = shuffle(MIX.slice(), rnd).map((style, i) => ({ style, human: riders.includes(i) })), c = rules.COURSES[course], R = rules.makeRace(f, rnd, c, mode);
  for (let n = 0; R.finished < 10 && R.t < rules.timeLimit(c); n++) {
    if (n % 20 === 0) for (const i of riders) { const h = R.horses[i], left = c.len - h.s; h.steer = Math.floor(script() * 3) - 1; h.effort = left < c.sprint ? 3 : 1 + Math.floor(script() * 3); if (script() < (left < 240 ? 0.3 : 0.01)) rules.whip(R, h); }
    if (n === 900 && riders.length) R.horses[riders[0]].human = false; // a phone drops: the AI rides on
    if (n === 1100 && riders.length) R.horses[riders[0]].human = true;
    rules.step(R, 1 / 30); watch?.(R, n);
  }
  return R;
}
const print = R => R.horses.map(h => [h.done, h.stamina, h.heart, h.x, h.kick].map(v => v.toFixed(6)).join(' '));

test('every course and both modes give the same times, Stamina, Heart and lines as the tuned reference', () => {
  assert.deepEqual(Object.keys(game.COURSES), ['valley1200', 'valley1650', 'shatin1600', 'shatin1000']); assert.deepEqual(Object.keys(game.MODES), ['normal', 'expert']);
  for (const mode of ['normal', 'expert']) for (const c in ref.COURSES) for (let k = 1; k <= 8; k++) { const riders = [0, 3, 5, 8].slice(0, k % 5); assert.deepEqual(print(race(game, c, mode, k * 211, riders)), print(race(ref, c, mode, k * 211, riders)), `${mode} ${c} race ${k}`); }
  assert.deepEqual(print(race(game, 'valley1200', undefined, 5, [1])), print(race(ref, 'valley1200', 'normal', 5, [1])), 'Normal is the mode when none is given');
});

test('every course turns right, with the rail on the rider\'s right', () => {
  for (const key in ref.COURSES) { const c = game.COURSES[key]; let bends = 0;
    for (let s = -20; s < c.len + 20; s += 10) { const p = track.rail(c, s), q = track.rail(c, s + 1), a = track.at(c, s, 0), b = track.at(c, s, 3), out = [b.x - a.x, b.z - a.z], on = [Math.sin(p.a), Math.cos(p.a)];
      assert.ok(q.a <= p.a + 1e-9, 'a left-hand bend'); if (q.a < p.a - 1e-6) bends++; assert.ok(on[1] * out[0] - on[0] * out[1] > 2.9, 'away from the rail must be to the left'); assert.deepEqual(p, refTrack.rail(ref.COURSES[key], s)); }
    assert.equal(bends > 0, key !== 'shatin1000'); }
  assert.deepEqual(track.STEER, { left: 1, right: -1 });
});

test('gates: even in Normal, inside at Happy Valley in Expert. Each course favours its own style', () => {
  for (const key in ref.COURSES) {
    const c = ref.COURSES[key], e = allAI(c, 700), n = allAI(evened(c), 700), E = sides(e.gate), N = sides(n.gate);
    console.log(`  ${key}: wins by gate, inside / middle / outside: Normal ${N.map(x => x.toFixed(0)).join(' / ')}%, Expert ${E.map(x => x.toFixed(0)).join(' / ')}% | per horse ${KEYS.map(k => `${k} ${e.style[k].toFixed(0)}%`).join(', ')}`);
    assert.ok(Math.abs(N[0] - N[2]) <= 4.5, `${key}: Normal's gates are uneven`); if (c.place === 'valley') assert.ok(E[0] > E[2] + 2, `${key}: Expert should favour the inside`); if (!c.bends.length) assert.ok(Math.abs(E[0] - E[2]) <= 4.5, 'no bend, no gate advantage');
    for (const k of KEYS) assert.ok(e.style[k] >= 3 && e.style[k] <= 21, `${key} ${k} wins ${e.style[k].toFixed(1)}% per horse`);
    if (c.best) for (const k of KEYS) if (k !== c.best) assert.ok(e.style[c.best] > e.style[k] + 0.5, `${key} should favour the ${c.best}`);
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
  for (const mode of ['normal', 'expert']) for (const key in ref.COURSES) { const c = ref.COURSES[key], gain = [], lost = [];
    for (const s of KEYS) { const full = onePerson(c, s, 'careful', 60, mode, 100), none = onePerson(c, s, 'careful', 60, mode, 0); gain.push(none.time - full.time); assert.ok(none.time - full.time >= 0.2, `${mode} ${key} ${s}: Heart is too weak`);
      if (mode === 'expert') { assert.ok(onePerson(c, s, 'flatOut', 40, mode).wins <= 3); if (c.hills.length) lost.push(onePerson(c, s, 'hillsWrong', 60, mode).place - onePerson(c, s, 'careful', 60, mode).place); } }
    if (lost.length) assert.ok(mean(lost) >= 1.2, `${key}: the hills hardly matter (${mean(lost).toFixed(1)} places)`);
    console.log(`  ${mode} ${key}: a full Heart gains ${gain.map((g, i) => `${KEYS[i]} ${g.toFixed(2)} s`).join(', ')}`); }
});

test('the cup keeps courses, score, styles and gates as the reference does', () => {
  assert.deepEqual(cup.programme(3), ['valley1200', 'shatin1600', 'valley1650']); assert.deepEqual(cup.programme(5), ['shatin1000', 'valley1200', 'shatin1600', 'valley1200', 'valley1650']);
  for (const races of [3, 5]) for (let k = 1; k <= 80; k++) {
    const random = k % 3 === 0, all = rules => { const rnd = seeded(k * 613 + races), n = 1 + k % 4, C = rules.makeCup(Array.from({ length: n }, (_, i) => ({ id: i + 1, name: 'R' + i })), races, rnd, k % 2 ? 'normal' : 'expert', random), log = [JSON.stringify(C.courses)];
      assert.equal(C.courses.length, races); assert.ok(C.courses.every((c, i) => c !== C.courses[i + 1]), 'the same course twice running'); if (random) assert.equal(new Set(C.courses).size, Math.min(races, 4));
      while (!rules.isOver(C)) { const picks = {}; for (const r of C.riders.filter(q => q.person)) picks[r.id] = { style: rnd() < 0.3 ? rules.autoPick(C, r) : KEYS[Math.floor(rnd() * 3)], gate: ['inside', 'middle', 'outside', undefined][Math.floor(rnd() * 4)] };
        const e = rules.cupEntries(C, picks, rnd), order = e.map(q => q.id); for (let i = 9; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        for (const q of e) if (q.person) assert.equal(q.style, picks[q.id].style, 'every person rides the style they picked');
        const low = C.riders.filter(r => r.person && picks[r.id].gate).sort((a, b) => a.points - b.points); if (low.length && low[0].points < (low[1]?.points ?? 1e9)) assert.ok(rules.GATES[picks[low[0].id].gate].includes(e.findIndex(q => q.id === low[0].id)), 'the person with the fewest points gets the gate they asked for');
        log.push(JSON.stringify(e)); rules.scoreRace(C, e, order); log.push(rules.standings(C).map(r => [r.id, r.points, r.wins].join(':')).join(' ')); }
      return [...log, JSON.stringify(rules.podium(C)), JSON.stringify(C)]; };
    assert.deepEqual(all(cup), all(refCup), `${races} races, cup ${k}`);
  }
});

test('in a cup, no style is a losing habit, reading the course pays, and the final can change the winner', () => {
  const worst = { valley1200: 'closer', valley1650: 'leader', shatin1600: 'leader', shatin1000: 'leader' }, poor = c => worst[c.courses[c.next]];
  for (const mode of ['normal', 'expert']) { const same = cups(3, [suited, only('leader'), only('stalker'), only('closer')], 100, mode), read = cups(3, [suited, poor, any, any], 100, mode);
    console.log(`  ${mode}: reads the course, always Leader, always Stalker, always Closer ${same.points.join(' / ')} points | reads the course ${read.points[0]}, picks the worst ${read.points[1]} | the final changes the leader in ${same['final changes winner %']}% of cups`);
    assert.ok(Math.max(...same.points) - Math.min(...same.points) <= 7, 'always riding one style should not cost the cup'); assert.ok(read.points[0] > read.points[1] + 2); assert.ok(same['final changes winner %'] >= 30); }
});

const COACH = ['save', 'down', 'breathe', 'up', 'steady', 'moveUp', 'dropBack', 'tuck', 'good', 'drive', 'round', 'whip', 'hold', 'home', 'keepWhip'];
test('the coach says the same as the reference, not too often, never in the way, and it helps', () => {
  for (const c in ref.COURSES) for (let k = 1; k <= 6; k++) { const hear = (K, rules) => { const who = [0, 3, 5].slice(0, 1 + k % 3), coaches = [], log = []; const R = race(rules, c, 'normal', k * 97, who, (R, n) => { for (const i of who) { const h = R.horses[i], C = coaches[i] ||= new K(h.style, { goodRuns: k % 4 }); log.push(`${C.look(R, h, 1 / 30)}${C.side}`); } }); return [log.join(), JSON.stringify(who.map(i => coaches[i].report(1 + refPhoto.home(R.horses).findIndex(o => o.i === i))))]; }; assert.deepEqual(hear(Coach, game), hear(RefCoach, ref)); }
  const N = 60; for (const key in ref.COURSES) { const line = []; for (const s of KEYS) { let place = 0; for (let k = 1; k <= N; k++) { const r = coached(ref.COURSES[key], s, 'normal', k * 9973); place += r.place / N; r.log.forEach(([t, q], i) => { assert.ok(COACH.includes(q), q); if (i) assert.ok(t - r.log[i - 1][0] >= 1.1, 'lines come too fast'); }); assert.ok(r.log.length <= 30); assert.ok(r.report.best[0] && r.report.next[0]); }
      const alone = onePerson(ref.COURSES[key], s, 'beginner', N, 'normal').place; line.push(`${s} ${alone.toFixed(1)} -> ${place.toFixed(1)}`); assert.ok(place < alone - 0.1, `${key} ${s}: listening to the horse makes things worse (${alone.toFixed(2)} -> ${place.toFixed(2)})`); }
    console.log(`  ${key}: a beginner's average place without and with the horse's advice: ${line.join(', ')}`); }
});

test('a photo is rare enough to be special, agrees with the result, and the replay puts every horse on the line on time', () => {
  assert.deepEqual(photo.CLOSE, refPhoto.CLOSE); let near = 0, races = 0, off = 0, late = 0;
  for (const mode of ['normal', 'expert']) for (const c in ref.COURSES) for (let k = 1; k <= 40; k++) { const rec = new photo.Recorder(), R = race(game, c, mode, k * 389, [1, 6], (R, n) => { if (n % 2) rec.add(R.t, R.horses); }), order = photo.home(R.horses), p = photo.contested(order); races++; late = Math.max(late, order.at(-1).time - order[0].time);
    assert.deepEqual(order, refPhoto.home(R.horses)); assert.deepEqual(p, refPhoto.contested(order)); if (!p) continue; near++;
    assert.ok(p.place >= 1 && p.place <= 3 && p.gap <= (p.place === 1 ? 0.12 : 0.014) + 1e-9 && order[p.place - 1].i === p.first && order[p.place].i === p.second); assert.ok(['nose', 'shortHead', 'head', 'neck', 'halfLength', 'threeQuarters', 'length'].includes(p.margin)); assert.ok(p.place === 1 || order[p.place - 1].person || order[p.place].person);
    assert.ok(rec.covers(p), 'the finish must still be on the tape'); for (const o of order.slice(0, 4)) { off = Math.max(off, Math.abs(rec.raw(o.time, o.i).s - R.course.len)); assert.ok(Math.abs(rec.at(o.time, R.course.len, order)[o.i].s - R.course.len) < 1e-6); }
    const s = photo.strip(order, p); assert.equal(s.find(o => o.i === p.first).d, 0); assert.ok(s.find(o => o.i === p.second).d >= 0 && s.find(o => o.i === p.second).d <= 2.05); assert.equal(photo.replayTime(p, 99), null); }
  console.log(`  a photo in ${(100 * near / races).toFixed(0)}% of ${races} races; the recording is within ${(off * 100).toFixed(1)} cm of the line before correction; the last horse came in up to ${late.toFixed(0)} s after the winner`); assert.ok(near / races > 0.02 && near / races < 0.5); assert.ok(off < 0.05);
  const at = (...t) => t.map((time, i) => ({ i, time, person: i === 2 })); assert.equal(photo.contested(at(60, 60.2, 60.21, 60.5)).place, 2); assert.equal(photo.contested(at(60, 60.01, 60.3, 60.6)).place, 1); assert.equal(photo.contested(at(60, 60.01, 60.02, 60.6)).place, 2, 'a place with a person in it comes first'); assert.equal(photo.contested(at(60, 60.13, 60.26, 60.4)), null); assert.equal(photo.contested(at(60, 60.1, 60.11, 60.12)).place, 2, 'one photo, however many finish together');
  const won = (gap, ...people) => [60, 60 + gap, 62, 64].map((time, i) => ({ i, time, person: people.includes(i) })); assert.equal(photo.contested(won(0.06, 0)).margin, 'halfLength', 'a person who wins by 0.06 s gets a photo'); assert.equal(photo.contested(won(0.04, 1)).margin, 'neck'); assert.equal(photo.contested(won(0.1, 0)).margin, 'threeQuarters', 'and so does one who wins by 0.10 s'); assert.equal(photo.contested(won(0.12, 0)).margin, 'length'); assert.equal(photo.contested(won(0.13, 0)), null); assert.equal(photo.contested(won(0.1)).place, 1, 'a close win between AI horses is worth one too');
});
