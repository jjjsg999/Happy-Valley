// Measures the balance of the rules by running thousands of races. Usage: node next/tune.mjs [races] [mode] [course,...]
import { makeRace, step, whip, ai, finishers, gradeAt, COURSES, timeLimit } from './race.js';
export const seeded = s => { const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let k = 0; k < 5; k++) r(); return r; };
export const KEYS = ['leader', 'stalker', 'closer'], MIX = { leader: 3, stalker: 4, closer: 3 };
export const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DT = 1 / 30;
// Scripted people. "careful" rides as the AI does. The next two steer well but use effort badly. The rest are beginners: they steer little and badly, bump into others, and whip at any time.
export const PLANS = {
  careful: null,
  hillsWrong: (R, h, final) => { const g = gradeAt(R.course, h.s); if (g > 0) h.effort = 1; if (g < 0 && !final) h.effort = 2; },
  flatOut: (R, h) => { h.effort = 3; },
  beginner: (R, h, final, left, m) => { m.wait ??= R.rnd() * 200; m.e = (m.e ?? 0) - DT; if (m.e <= 0) { m.e = 3 + R.rnd() * 3; const q = R.rnd(); m.mood = q < 0.05 ? 0 : q < 0.4 ? 1 : q < 0.75 ? 2 : 3; } h.effort = left < R.course.sprint - m.wait ? 3 : m.mood; },
  beginnerFlatOut: (R, h) => { h.effort = 3; },
  beginnerPress: (R, h, final) => { h.effort = final ? 3 : 2; },
  beginnerSettle: (R, h, final) => { h.effort = final ? 3 : 1; },
};
function steerBadly(R, h, final, m) {
  m.s = (m.s ?? 0) - DT; if (m.s <= 0) { m.on = !m.on; m.s = m.on ? 0.3 + R.rnd() * 0.5 : 1.5 + R.rnd() * 3; h.steer = m.on && R.rnd() < 0.5 ? (R.rnd() < 0.5 ? -1 : 1) : 0; }
  if (h.whips && R.rnd() < (final ? 0.25 : 0.02) * DT) whip(R, h);
}
export function run(R, ride) { while (R.finished < R.horses.length && R.t < timeLimit(R.course)) { if (ride) ride(R); step(R, DT); } return finishers(R); }
export function rideLike(plan, h) {
  const m = {}; return R => { if (h.done) return; const left = R.course.len - h.s, final = left <= R.course.sprint;
    if (plan.startsWith('beginner')) steerBadly(R, h, final, m); else { ai(R, h, DT); h.steer = Math.max(-1, Math.min(1, (h.goalX - h.x) * 1.4)); }
    PLANS[plan]?.(R, h, final, left, m); };
}
// people: [[style, plan], ...]. Everyone else is AI, keeping the field near 3 Leaders, 4 Stalkers and 3 Closers.
export function race(course, mode, people, seed, tweak) {
  const rnd = seeded(seed), want = { ...MIX }; for (const [s] of people) want[s]--;
  const bots = []; while (bots.length < 10 - people.length) { const k = KEYS.slice().sort((a, b) => want[b] - want[a])[0]; want[k]--; bots.push({ style: k }); }
  const R = makeRace(shuffle([...people.map(([style], k) => ({ style, human: true, id: k })), ...bots], rnd), rnd, course, mode), mine = people.map((_, k) => R.horses.find(h => h.id === k)), rides = mine.map((h, k) => rideLike(people[k][1], h));
  const o = run(R, R => { tweak?.(R, mine); rides.forEach(f => f(R)); });
  return { order: o, mine, place: mine.map(h => o.indexOf(h) + 1) };
}
// The same course with Normal's gates, raced by Expert's even field: shows whether Normal really evens the gates out.
export const evened = c => ({ ...c, gate: { normal: c.gate.normal, expert: c.gate.normal } });
export const sides = g => [(g[0] + g[1] + g[2]) / 3, (g[3] + g[4] + g[5] + g[6]) / 4, (g[7] + g[8] + g[9]) / 3]; // inside, middle, outside
export function allAI(course, N, mode = 'expert', from = 0) { // Expert's even field is the fair test of gates and styles
  const gate = Array(10).fill(0), place = Array(10).fill(0), style = { leader: 0, stalker: 0, closer: 0 }; let time = 0, spread = 0, photo = 0;
  for (let k = 1; k <= N; k++) { const { order: o } = race(course, mode, [], (k + from) * 9973); gate[o[0].i]++; style[o[0].style]++; o.forEach((h, q) => { place[h.i] += q + 1; }); time += o[0].done; spread += o[9].done - o[0].done; photo += o[1].done - o[0].done < 0.05; }
  return { gate: gate.map(w => 100 * w / N), place: place.map(p => p / N), style: Object.fromEntries(KEYS.map(k => [k, 100 * style[k] / N / MIX[k]])), time: time / N, spread: spread / N, photo: 100 * photo / N };
}
export function onePerson(course, style, plan, N, mode, heart) { // heart: force this much Heart at the sprint point
  let place = 0, wins = 0, time = 0, five = 0;
  for (let k = 1; k <= N; k++) { let set = heart === undefined;
    const r = race(course, mode, [[style, plan]], k * 9973, (R, [h]) => { if (!set && course.len - h.s <= course.sprint) { set = true; h.heart = heart; h.kick = 0.35 + 0.65 * heart / 100; } });
    place += r.place[0]; five += r.place[0] <= 5; wins += r.place[0] === 1; time += r.mine[0].done || timeLimit(course); }
  return { place: place / N, wins: 100 * wins / N, five: 100 * five / N, time: time / N };
}
export function party(course, mode, plans, N) { // friends together, each with a random style
  const wins = { leader: 0, stalker: 0, closer: 0 }, rode = { leader: 0, stalker: 0, closer: 0 }, place = plans.map(() => 0), five = plans.map(() => 0); let person = 0;
  for (let k = 1; k <= N; k++) { const rnd = seeded(k * 7717), st = plans.map(() => KEYS[Math.floor(rnd() * 3)]), r = race(course, mode, st.map((s, i) => [s, plans[i]]), k * 9973);
    r.place.forEach((p, i) => { place[i] += p; five[i] += p <= 5; rode[st[i]]++; if (p === 1) { wins[st[i]]++; person++; } }); }
  return { place: place.map(p => p / N), five: five.map(p => 100 * p / N), person: 100 * person / N, style: Object.fromEntries(KEYS.map(k => [k, 100 * wins[k] / Math.max(1, rode[k])])) };
}
const row = (o, d = 0) => KEYS.map(k => `${k} ${o[k].toFixed(d)}`).join(', ');
if (process.argv[1]?.endsWith('tune.mjs')) {
  const N = +process.argv[2] || 200, modes = process.argv[3] && process.argv[3] !== 'both' ? [process.argv[3]] : ['normal', 'expert'];
  for (const key of (process.argv[4] || Object.keys(COURSES).join()).split(',')) {
    const c = COURSES[key], a = allAI(c, N * 3), e = allAI(evened(c), N * 3);
    console.log(`\n${key} ${c.len} m, ten AI horses: winner ${a.time.toFixed(1)} s, last ${a.spread.toFixed(1)} s later, first two within 0.05 s ${a.photo.toFixed(0)}%\n  wins by gate %, inside / middle / outside  Expert ${sides(a.gate).map(x => x.toFixed(0)).join(' / ')}, Normal's gates ${sides(e.gate).map(x => x.toFixed(0)).join(' / ')}\n  wins per horse %  ${row(a.style)}`);
    for (const mode of modes) {
      console.log(`  ${mode.toUpperCase()}`);
      for (const s of KEYS) { const f = p => { const r = onePerson(c, s, p, N, mode); return `${p} ${r.place.toFixed(1)} (${r.five.toFixed(0)}%)`; }, good = onePerson(c, s, 'careful', N, mode), full = onePerson(c, s, 'careful', N, mode, 100), none = onePerson(c, s, 'careful', N, mode, 0);
        console.log(`    ${s.padEnd(8)} alone, average place (in first five): careful ${good.place.toFixed(1)} wins ${good.wins.toFixed(0)}% | ${['beginner', 'beginnerSettle', 'beginnerPress', 'beginnerFlatOut', ...(c.hills.length ? ['hillsWrong'] : [])].map(f).join(', ')} | full Heart against empty ${(none.time - full.time).toFixed(2)} s, ${(none.place - full.place).toFixed(1)} places`); }
      const four = party(c, mode, Array(4).fill('careful'), N), new4 = party(c, mode, Array(4).fill('beginner'), N), one = party(c, mode, ['beginner', 'careful', 'careful', 'careful'], N);
      console.log(`    four careful people: a person wins ${four.person.toFixed(0)}%; wins by style % ${row(four.style)}\n    four beginners: a person wins ${new4.person.toFixed(0)}% | one beginner with three careful friends: average place ${one.place[0].toFixed(1)}, in first five ${one.five[0].toFixed(0)}%`);
    }
  }
}
