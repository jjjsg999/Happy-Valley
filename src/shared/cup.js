// The cup: who rides which horse, in which gate, and who is winning. Pure functions on plain data, so the room can store and send a cup as it is.
import { abilities } from './race.js';
export const STYLE_KEYS = ['leader', 'stalker', 'closer'];
export const POINTS = [12, 9, 7, 5, 4, 3, 2, 1, 0, 0];
export const PROGRAMMES = { 3: ['dash', 'hill', 'long'], 5: ['classic', 'dash', 'hill', 'long', 'classic'] };
export const GATES = { inside: [0, 1, 2], middle: [3, 4, 5, 6], outside: [7, 8, 9] };
const RUNS_MAX = { 3: 1, 5: 2 };                       // times each horse may run
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(o => o.map(k => STYLE_KEYS[k]));
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// people: [{ id, ...}]. Ten riders in all. The AI riders share out every possible order of horses, so each race gets an even mix from them.
// An AI rider's ability lasts the whole cup, so the same rivals come back in every race.
export function makeCup(people, races = 3, rnd = Math.random, mode = 'normal') {
  const bots = 10 - people.length, orders = shuffle(ORDERS.map(o => o.slice()), rnd), rest = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].map(o => o.map(k => STYLE_KEYS[k]));
  const ability = abilities(bots, mode, rnd), blank = () => ({ ran: [], places: [], points: 0, wins: 0 });
  return { mode, races, courses: PROGRAMMES[races], next: 0, riders: [
    ...people.map(p => ({ ...p, person: true, ...blank() })),
    ...ability.map((a, k) => { const o = orders[k] || rest[k % 3]; return { id: `ai${k}`, person: false, ability: a, plan: races === 5 ? [...o, o[0], o[1]] : o, ...blank() }; }),
  ] };
}

export const runsLeft = (cup, rider) => Object.fromEntries(STYLE_KEYS.map(k => [k, RUNS_MAX[cup.races] - rider.ran.filter(s => s === k).length]));
export const isTired = (rider, style) => rider.ran.at(-1) === style;
// A horse may run if it has a run left and every horse can still run at least once.
export function canRide(cup, rider, style) {
  if (runsLeft(cup, rider)[style] < 1) return false;
  const after = [...rider.ran, style], unused = STYLE_KEYS.filter(k => !after.includes(k)).length;
  return unused <= cup.races - after.length;
}
// For a person who ran out of time or lost their connection: a rested horse, the one that suits the course if possible.
export function autoPick(cup, rider, best) {
  const ok = STYLE_KEYS.filter(k => canRide(cup, rider, k)), fresh = ok.filter(k => !isTired(rider, k)), from = fresh.length ? fresh : ok;
  return from.includes(best) ? best : from[0];
}

// picks: { [rider id]: { style, gate: 'inside' | 'middle' | 'outside' | undefined } } for people. Returns ten race entries in gate order.
// Gates: the person with the fewest points is served first; then everyone else is drawn at random.
export function cupEntries(cup, picks, rnd = Math.random) {
  const free = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], rnd), gates = Array(10), riders = shuffle(cup.riders.slice(), rnd);
  const entry = r => { const style = r.person ? picks[r.id].style : r.plan[cup.next]; return { id: r.id, style, human: r.person, person: r.person, ...(r.person ? {} : { ability: r.ability }), tired: isTired(r, style) }; };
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
