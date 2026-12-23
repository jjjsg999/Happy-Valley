// Measures the balance of the rules by running thousands of races. Usage: node next/tune.mjs [races] [course,...]
import { makeRace, step, ai, finishers, gradeAt, COURSES, STYLES, timeLimit } from './race.js';
export const seeded = s => { const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let k = 0; k < 5; k++) r(); return r; };
export const KEYS = ['leader', 'stalker', 'closer'], MIX = { leader: 3, stalker: 4, closer: 3 };
export const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DT = 1 / 30;
// Scripted people. They all steer like the AI; only their use of effort differs.
export const PLANS = {
  careful: null,
  casual: (R, h, final, left, m) => { m.wait ??= R.rnd() * 150; m.next = (m.next ?? 0) - DT; if (m.next <= 0) { m.next = 5; m.mood = R.rnd() < 0.5 ? 1 : 2; } h.effort = left < R.course.sprint - m.wait ? 3 : m.mood; },
  flatOut: (R, h) => { h.effort = 3; },
  pressAll: (R, h, final) => { h.effort = final ? 3 : 2; },
  settleAll: (R, h, final) => { h.effort = final ? 3 : 1; },
  hillsWrong: (R, h, final) => { const g = gradeAt(R.course, h.s); if (g > 0) h.effort = 1; if (g < 0 && !final) h.effort = 2; },
};
export function run(R, ride) { while (R.finished < R.horses.length && R.t < timeLimit(R.course)) { if (ride) ride(R); step(R, DT); } return finishers(R); }
export function rideLike(plan, h) { const memory = {}; return R => { if (h.done) return; const left = R.course.len - h.s; ai(R, h, DT); PLANS[plan]?.(R, h, left <= R.course.sprint, left, memory); h.steer = Math.max(-1, Math.min(1, (h.goalX - h.x) * 1.4)); }; }
export function field(rnd, without) { const w = { ...MIX }; if (without) w[without]--; return shuffle(KEYS.flatMap(k => Array.from({ length: w[k] }, () => ({ style: k }))), rnd); }

export function allAI(course, N, from = 0) {
  const gate = Array(10).fill(0), place = Array(10).fill(0), style = { leader: 0, stalker: 0, closer: 0 }; let time = 0, spread = 0, photo = 0;
  for (let k = 1; k <= N; k++) { const rnd = seeded((k + from) * 9973), o = run(makeRace(field(rnd), rnd, course)); gate[o[0].i]++; style[o[0].style]++; o.forEach((h, q) => { place[h.i] += q + 1; }); time += o[0].done; spread += o[9].done - o[0].done; photo += o[1].done - o[0].done < 0.05; }
  return { gate: gate.map(w => 100 * w / N), place: place.map(p => p / N), style: Object.fromEntries(KEYS.map(k => [k, 100 * style[k] / N / MIX[k]])), time: time / N, spread: spread / N, photo: 100 * photo / N };
}
export function onePerson(course, style, plan, N, heart) { // heart: force this much Heart at the sprint point
  let place = 0, wins = 0, time = 0;
  for (let k = 1; k <= N; k++) {
    const rnd = seeded(k * 9973), g = Math.floor(rnd() * 10), f = field(rnd, style); f.splice(g, 0, { style, human: true });
    const R = makeRace(f, rnd, course), h = R.horses[g], ride = rideLike(plan, h); let set = heart === undefined;
    const o = run(R, R => { if (!set && course.len - h.s <= course.sprint) { set = true; h.heart = heart; h.kick = 0.35 + 0.65 * heart / 100; } ride(R); });
    place += o.indexOf(h) + 1; wins += o[0] === h; time += h.done || timeLimit(course);
  }
  return { place: place / N, wins: 100 * wins / N, time: time / N };
}
if (process.argv[1]?.endsWith('tune.mjs')) {
  const N = +process.argv[2] || 300;
  for (const key of (process.argv[3] || Object.keys(COURSES).join()).split(',')) {
    const c = COURSES[key], a = allAI(c, N * 3);
    console.log(`\n${key} ${c.len} m: winner ${a.time.toFixed(1)} s, last ${a.spread.toFixed(1)} s later, first two within 0.05 s ${a.photo.toFixed(0)}%`);
    console.log(`  wins by gate %  ${a.gate.map(x => x.toFixed(0)).join(' ')}\n  average place   ${a.place.map(x => x.toFixed(1)).join(' ')}\n  wins per horse %  ${KEYS.map(k => `${k} ${a.style[k].toFixed(0)}`).join(', ')}`);
    for (const s of KEYS) { const f = p => { const r = onePerson(c, s, p, N); return `${p} ${r.place.toFixed(1)}`; }, full = onePerson(c, s, 'careful', N, 100), none = onePerson(c, s, 'careful', N, 0), good = onePerson(c, s, 'careful', N);
      console.log(`  ${s.padEnd(8)} average place: careful ${good.place.toFixed(1)} (wins ${good.wins.toFixed(0)}%), ${['casual', 'settleAll', 'pressAll', 'flatOut', ...(c.hills.length ? ['hillsWrong'] : [])].map(f).join(', ')} | full Heart against empty: ${(none.time - full.time).toFixed(2)} s, ${(none.place - full.place).toFixed(1)} places`); }
  }
}
