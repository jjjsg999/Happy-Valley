// Does the coach help? A beginner who steers and rides at random, against the same beginner doing what the horse says (0.8 s late, and missing one line in four).
// Usage: node next/tune-coach.mjs [races] [mode]
import { makeRace, step, whip, COURSES, timeLimit, finishers } from './race.js';
import { seeded, shuffle, onePerson, KEYS, MIX } from './tune.mjs';
import { Coach } from './coach.js';
const DT = 1 / 30;
export function coached(course, style, mode, seed, opt = {}) {
  const rnd = seeded(seed), want = { ...MIX }; want[style]--; const bots = []; while (bots.length < 9) { const k = KEYS.slice().sort((a, b) => want[b] - want[a])[0]; want[k]--; bots.push({ style: k }); }
  const R = makeRace(shuffle([{ style, human: true, id: 0 }, ...bots], rnd), rnd, course, mode), h = R.horses.find(q => q.id === 0), C = new Coach(style, opt), log = [];
  let last = null, act = null, wait = 0, turn = 0, idle = 1; h.effort = { leader: 3, stalker: 2, closer: 1 }[style];
  while (R.finished < 10 && R.t < timeLimit(course)) {
    const key = C.look(R, h, DT), now = key && key + C.side; if (now !== last) { last = now; if (key) { log.push([R.t, key]); if (rnd() < 0.75) { act = [key, C.side]; wait = 0.8; } } }
    if (act && (wait -= DT) <= 0) { const [k, q] = act; act = null;
      if (['save', 'hold', 'breathe', 'down', 'steady'].includes(k)) h.effort = k === 'hold' ? 2 : k === 'save' && style === 'leader' ? 2 : 1; else if (['up', 'moveUp'].includes(k)) h.effort = 2; else if (k === 'dropBack') h.effort = Math.max(0, h.effort - 1); else if (k === 'drive') h.effort = 3; else if (k === 'whip') whip(R, h); else if (q) { h.steer = q; turn = 0.7; } }
    if ((turn -= DT) <= 0 && (idle -= DT) <= 0) { h.steer = h.steer ? 0 : rnd() < 0.5 ? (rnd() < 0.5 ? -1 : 1) : 0; idle = h.steer ? 0.3 + rnd() * 0.5 : 2 + rnd() * 3; }
    step(R, DT);
  }
  const place = finishers(R).indexOf(h) + 1; return { place, log, report: C.report(place), time: h.done };
}
if (process.argv[1]?.endsWith('tune-coach.mjs')) {
  const N = +process.argv[2] || 150, mode = process.argv[3] || 'normal';
  for (const key in COURSES) for (const s of KEYS) {
    let place = 0, win = 0, five = 0, lines = 0, heart = 0, t = 0; const count = {}, best = {}, next = {};
    for (let k = 1; k <= N; k++) { const r = coached(COURSES[key], s, mode, k * 9973); place += r.place; win += r.place === 1; five += r.place <= 5; lines += r.log.length; heart += r.report.heart; t += r.time; for (const [, q] of r.log) count[q] = (count[q] || 0) + 1; best[r.report.best[0]] = (best[r.report.best[0]] || 0) + 1; next[r.report.next[0]] = (next[r.report.next[0]] || 0) + 1; }
    const b = onePerson(COURSES[key], s, 'beginner', N, mode), g = onePerson(COURSES[key], s, 'careful', N, mode), show = (o, d) => Object.entries(o).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${(v / d).toFixed(d === N ? 1 : 0)}`).join(', ');
    console.log(`${key} ${s.padEnd(8)} place: beginner ${b.place.toFixed(1)}, coached ${(place / N).toFixed(1)}, careful ${g.place.toFixed(1)} | wins ${b.wins.toFixed(0)}% -> ${(100 * win / N).toFixed(0)}% | Heart ${(heart / N).toFixed(0)} | ${(lines / N).toFixed(0)} lines a race: ${show(count, N)}\n    best: ${show(best, N / 100)} | next: ${show(next, N / 100)}`);
  }
}
