// The cup: which courses, who rides what, in which gate, and who is winning. Pure functions on plain data, so the room can store and send a cup as it is.
import { abilities, COURSES } from './race.js';
export const STYLE_KEYS = ['leader', 'stalker', 'closer'];
export const POINTS = [12, 9, 7, 5, 4, 3, 2, 1, 0, 0];     // by place. The final counts double
// The fixed order. Five races open with the course that suits everyone, visit each course once, and both cups end at Happy Valley over 1650 m.
export const PROGRAMMES = { 3: ['valley1200', 'shatin1600', 'valley1650'], 5: ['shatin1000', 'valley1200', 'shatin1600', 'valley1200', 'valley1650'] };
// Both places race by day and at night. usual: what a place is known for.
export const TIMES = ['day', 'night'], USUAL = { valley: 'night', shatin: 'day' };
export const usualTime = key => USUAL[COURSES[key].place];
// The time of each race of a cup: the first visit to a place at its usual time, the next at the other. The final is always at night.
export function cupTimes(courses) { const been = {}; return courses.map((k, i) => { const p = COURSES[k].place, n = been[p] = (been[p] || 0) + 1; return i === courses.length - 1 ? 'night' : n % 2 ? USUAL[p] : TIMES.find(t => t !== USUAL[p]); }); }
export const GATES = { inside: [0, 1, 2], middle: [3, 4, 5, 6], outside: [7, 8, 9] };
const WANT = { leader: 3, stalker: 4, closer: 3 };          // the mix of styles that tested as balanced
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// The courses of a cup. random: drawn at the start. No course comes twice until all four have been used, and never twice running.
export function programme(races, random = false, rnd = Math.random) {
  if (!random) return PROGRAMMES[races].slice();
  const out = shuffle(Object.keys(COURSES), rnd).slice(0, races), again = shuffle(Object.keys(COURSES), rnd);
  while (out.length < races) out.push(again.find(k => k !== out.at(-1)));
  return out;
}
// people: [{ id, ...}]. Ten riders in all. An AI rider's ability lasts the whole cup, so the same rivals come back in every race.
export function makeCup(people, races = 3, rnd = Math.random, mode = 'normal', random = false) {
  const blank = () => ({ ran: [], places: [], points: 0, wins: 0 });
  return { mode, races, random, courses: programme(races, random, rnd), next: 0, riders: [
    ...people.map(p => ({ ...p, person: true, ...blank() })),
    ...abilities(10 - people.length, mode, rnd).map((a, k) => ({ id: `ai${k}`, person: false, ability: a, ...blank() })),
  ] };
}
// For a person who ran out of time or lost their connection: the style they rode last, or one that suits the course.
export const autoPick = (cup, rider) => rider.ran.at(-1) ?? COURSES[cup.courses[cup.next]].best ?? 'stalker';

// picks: { [rider id]: { style, gate: 'inside' | 'middle' | 'outside' | undefined } } for people: any style, every race. Returns ten race entries in gate order.
// Styles: AI riders take whatever brings the field closest to 3 Leaders, 4 Stalkers and 3 Closers.
// Gates: the person with the fewest points is served first; then everyone else is drawn at random.
export function cupEntries(cup, picks, rnd = Math.random) {
  const free = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], rnd), gates = Array(10), riders = shuffle(cup.riders.slice(), rnd), want = { ...WANT }, style = {};
  for (const r of riders) if (r.person) { style[r.id] = picks[r.id].style; want[style[r.id]]--; }
  for (const r of riders) if (!r.person) { const k = STYLE_KEYS.slice().sort((a, b) => want[b] - want[a])[0]; style[r.id] = k; want[k]--; }
  const entry = r => ({ id: r.id, style: style[r.id], human: r.person, person: r.person, ...(r.person ? {} : { ability: r.ability }) });
  const wanting = riders.filter(r => r.person && GATES[picks[r.id].gate]).sort((a, b) => a.points - b.points), seated = new Set();
  for (const r of wanting) { const g = free.find(k => GATES[picks[r.id].gate].includes(k)); if (g === undefined) continue; free.splice(free.indexOf(g), 1); gates[g] = entry(r); seated.add(r.id); }
  for (const r of riders) if (!seated.has(r.id)) gates[free.shift()] = entry(r);
  return gates;
}

// order: rider ids from first to last. entries: what cupEntries returned. The final counts double.
export function scoreRace(cup, entries, order) {
  const times = cup.next === cup.races - 1 ? 2 : 1;
  order.forEach((id, k) => { const r = cup.riders.find(q => q.id === id); r.ran.push(entries.find(e => e.id === id).style); r.places.push(k + 1); r.points += POINTS[k] * times; if (!k) r.wins++; });
  cup.next++; return cup;
}
export const isOver = cup => cup.next >= cup.races;
// Most points, then most wins, then the better place in the latest race.
export const standings = cup => cup.riders.slice().sort((a, b) => b.points - a.points || b.wins - a.wins || (a.places.at(-1) ?? 0) - (b.places.at(-1) ?? 0));
export const podium = cup => standings(cup).slice(0, 3);
