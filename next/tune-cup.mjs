// Plays whole cups with scripted people to see whether the choice of horses matters. Usage: node next/tune-cup.mjs [cups]. Prints both modes.
import { makeRace, COURSES, finishers } from './race.js';
import { makeCup, cupEntries, scoreRace, standings, canRide, isTired, STYLE_KEYS, POINTS } from './cup.js';
import { seeded, run, rideLike } from './tune.mjs';
const L = 'leader', S = 'stalker', C = 'closer';
const any = (cup, r, rnd) => { const ok = STYLE_KEYS.filter(k => canRide(cup, r, k)); return ok[Math.floor(rnd() * ok.length)]; }, plan = (...o) => cup => o[cup.next];
export function cups(races, choose, N, mode = 'normal', ride = 'careful') { // ride: one plan for everyone, or one for each person
  const n = choose.length, pts = Array(n).fill(0), won = Array(n).fill(0); let people = 0, change = 0, alive = 0, onPodium = 0;
  for (let i = 1; i <= N; i++) {
    const rnd = seeded(i * 7919 + 13), cup = makeCup(choose.map((_, k) => ({ id: k })), races, rnd, mode); let before, can = 0;
    while (cup.next < races) {
      if (cup.next === races - 1) { const t = standings(cup); before = t[0].id; can = cup.riders.filter(r => r.person && t[0].points - r.points <= 2 * POINTS[0]).length; }
      const picks = {}; choose.forEach((f, k) => { picks[k] = { style: f(cup, cup.riders[k], rnd) }; });
      const e = cupEntries(cup, picks, rnd), R = makeRace(e, rnd, COURSES[cup.courses[cup.next]], mode), rides = R.horses.filter(h => h.person).map(h => rideLike(Array.isArray(ride) ? ride[h.id] : ride, h));
      run(R, R => rides.forEach(f => f(R))); scoreRace(cup, e, finishers(R).map(h => h.id));
    }
    const t = standings(cup); if (t[0].person) { people++; won[t[0].id]++; } if (t[0].id !== before) change++; alive += can; onPodium += t.slice(0, 3).filter(r => r.person).length; choose.forEach((_, k) => { pts[k] += cup.riders[k].points; });
  }
  return { points: pts.map(p => +(p / N).toFixed(1)), 'wins %': won.map(w => Math.round(100 * w / N)), 'a person wins %': Math.round(100 * people / N), 'people on podium': +(onPodium / N).toFixed(1), 'final changes winner %': Math.round(100 * change / N), 'people who can still win': +(alive / N).toFixed(1) };
}
if (process.argv[1]?.endsWith('tune-cup.mjs')) {
  const N = +process.argv[2] || 200, out = (t, r) => console.log('  ' + t.padEnd(52), JSON.stringify(r)), suited = plan(L, S, C);
  for (const mode of ['normal', 'expert']) {
    console.log(mode.toUpperCase());
    out('3 races: suited, reversed, any, any', cups(3, [suited, plan(C, L, S), any, any], N, mode));
    out('3 races: one goes L C S against three suited', cups(3, [plan(L, C, S), suited, suited, suited], N, mode));
    out('3 races: one beginner, three careful', cups(3, [any, any, any, any], N, mode, ['beginner', 'careful', 'careful', 'careful']));
    out('3 races: four beginners', cups(3, [any, any, any, any], N, mode, 'beginner'));
    out('3 races: one careful person alone', cups(3, [any], N, mode));
    out('3 races: one beginner alone', cups(3, [any], N, mode, 'beginner'));
    out('5 races: rested + suited, tired horses, any, any', cups(5, [plan(C, L, S, C, S), plan(S, S, L, L, C), any, any], N, mode));
  }
}
