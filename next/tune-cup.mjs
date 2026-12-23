// Plays whole cups with scripted people to see how the scoring behaves. Usage: node next/tune-cup.mjs [cups]. Prints both modes.
import { makeRace, COURSES, finishers } from './race.js';
import { makeCup, cupEntries, scoreRace, standings, STYLE_KEYS, POINTS } from './cup.js';
import { seeded, run, rideLike } from './tune.mjs';
// Ways to choose a horse: always the same one, the one that suits the course, or any.
export const only = k => () => k, suited = (cup, r, rnd) => COURSES[cup.courses[cup.next]].best ?? any(cup, r, rnd), any = (cup, r, rnd) => STYLE_KEYS[Math.floor(rnd() * 3)];
export function cups(races, choose, N, mode = 'normal', ride = 'careful', random = false) { // ride: one plan for everyone, or one for each person
  const n = choose.length, pts = Array(n).fill(0), won = Array(n).fill(0); let people = 0, change = 0, alive = 0, onPodium = 0;
  for (let i = 1; i <= N; i++) {
    const rnd = seeded(i * 7919 + 13), cup = makeCup(choose.map((_, k) => ({ id: k })), races, rnd, mode, random); let before, can = 0;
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
  const N = +process.argv[2] || 200, out = (t, r) => console.log('  ' + t.padEnd(58), JSON.stringify(r)), four = [suited, only('leader'), only('stalker'), only('closer')], new3 = ['beginner', 'careful', 'careful', 'careful'];
  for (const mode of ['normal', 'expert']) {
    console.log(mode.toUpperCase());
    for (const races of [3, 5]) {
      out(`${races} races: suits the course, all Leader, all Stalker, all Closer`, cups(races, four, N, mode));
      out(`${races} races: the same, courses drawn at random`, cups(races, four, N, mode, 'careful', true));
      out(`${races} races: one beginner, three careful`, cups(races, [any, any, any, any], N, mode, new3));
      out(`${races} races: four beginners`, cups(races, [any, any, any, any], N, mode, 'beginner'));
      out(`${races} races: one careful person alone`, cups(races, [any], N, mode));
      out(`${races} races: one beginner alone`, cups(races, [any], N, mode, 'beginner'));
    }
  }
}
