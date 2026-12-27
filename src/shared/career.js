// A jockey's career: points, ranks, trophies, and the family's table for the month. Plain data and pure rules, so the room, the phones and the tests all count alike.
// Nothing here changes a race, and nobody's name is ever in it: a group's own people are only the numbers they have in the group. The words and pictures belong to the client.
import { STYLE_KEYS } from './field.js';
import { POINTS } from './cup.js';
import { COURSES } from './race.js';
import { contested } from './photo.js';
import { cleanJacket } from './stable.js';

// The ladder. from: career points. gift: the jacket pattern it opens (stable.js), null for the first.
export const RANKS = [{ from: 0, gift: null }, { from: 60, gift: 6 }, { from: 160, gift: 7 }, { from: 300, gift: 8 }, { from: 700, gift: 9 }];
export const rankOf = points => RANKS.findLastIndex(r => points >= r.from);
export const patternsAt = points => [0, 1, 2, 3, 4, 5, ...RANKS.filter(r => r.gift !== null && points >= r.from).map(r => r.gift)];
export const TROPHIES = ['champion', 'cup', 'first', 'nose', 'behind', 'valley1200', 'shatin1600', 'valley1650', 'shatin1000', 'styles', 'expert', 'cup5'];
export const BEHIND = 15; // metres behind the leader at the sprint sign, about six lengths, for the trophy for coming from behind. In 640 simulated races with four people somebody did it in one of eight; in 1,000 nobody ever won from last
const WAITS = 8;          // metres behind the leader at the sign that count as waiting

// ---- one career. Only counts, so that two parts of it can simply be added up ----
// n races, p points, pl how often in each place, ride and won by type of horse, on wins by course, the special wins, how they rode, and vs: { number of another of the group: [races together, times in front] }
const count = keys => Object.fromEntries(keys.map(k => [k, 0]));
const SINGLE = ['n', 'p', 'cup', 'cup5', 'nose', 'behind', 'expert', 'champion', 'front', 'back', 'passed'], LISTS = { ride: STYLE_KEYS, won: STYLE_KEYS, on: Object.keys(COURSES) };
export const PEOPLE = 40; // the most people of one group that are kept
export const blank = () => ({ ...count(SINGLE), pl: Array(10).fill(0), ...Object.fromEntries(Object.entries(LISTS).map(([k, keys]) => [k, count(keys)])), vs: {}, last: '' });
const whole = v => Number.isInteger(v) && v > 0 && v < 1e7 ? v : 0;
export function cleanLedger(v) { // whatever a phone or an old copy says, made into a career
  const out = blank(); if (!v || typeof v !== 'object') return out;
  for (const k of SINGLE) out[k] = whole(v[k]);
  for (let i = 0; i < 10; i++) out.pl[i] = whole(v.pl?.[i]);
  for (const k in LISTS) for (const q of LISTS[k]) out[k][q] = whole(v[k]?.[q]);
  if (v.vs && typeof v.vs === 'object') for (const m of Object.keys(v.vs).filter(m => /^[1-9]\d{0,3}$/.test(m)).slice(0, PEOPLE)) { const [n, a] = Array.isArray(v.vs[m]) ? v.vs[m].map(whole) : [0, 0]; if (n) out.vs[m] = [n, Math.min(n, a || 0)]; }
  out.last = typeof v.last === 'string' && /^[a-z0-9]{1,24}$/.test(v.last) ? v.last : ''; return out;
}
export function sum(a, b) {
  const out = blank(); for (const k of SINGLE) out[k] = a[k] + b[k]; for (let i = 0; i < 10; i++) out.pl[i] = a.pl[i] + b.pl[i];
  for (const k in LISTS) for (const q of LISTS[k]) out[k][q] = a[k][q] + b[k][q];
  for (const vs of [a.vs, b.vs]) for (const m in vs) { const o = out.vs[m] ||= [0, 0]; o[0] += vs[m][0]; o[1] += vs[m][1]; }
  return out;
}
// One more race. fact: from factsOf(). The same race is never counted twice.
export function add(L, fact) {
  if (L.last === fact.id) return L; const won = fact.place === 1; L.last = fact.id; L.n++; L.p += fact.points; L.pl[fact.place - 1]++; L.ride[fact.style]++;
  if (won) { L.won[fact.style]++; L.on[fact.course]++; if (fact.mode === 'expert') L.expert++; if (fact.nose) L.nose++; if (fact.gap >= BEHIND) L.behind++; }
  if (fact.cup) { L.cup++; if (fact.cup === 5) L.cup5++; }
  if (fact.at <= 2) L.front++; else if (fact.gap >= WAITS) L.back++; L.passed += Math.max(0, fact.at - fact.place);
  for (const [m, ahead] of fact.vs) { const o = L.vs[m] ||= [0, 0]; o[0]++; if (ahead) o[1]++; }
  return L;
}
export const trophiesOf = L => TROPHIES.filter(k => k === 'first' ? L.pl[0] : k === 'styles' ? STYLE_KEYS.every(s => L.won[s]) : k in COURSES ? L.on[k] : L[k]);
export const topThree = L => L.n ? Math.round(100 * (L.pl[0] + L.pl[1] + L.pl[2]) / L.n) : 0;
// How somebody rides, once there are three races to judge by: 'front', 'patience' or 'close'.
export const wayOf = L => L.n < 3 ? null : L.front * 2 > L.n && L.front >= L.back ? 'front' : L.back * 2 > L.n ? 'patience' : 'close';
export const tryNext = L => STYLE_KEYS.reduce((a, k) => L.ride[k] < L.ride[a] ? k : a); // the type they have ridden least

// ---- what one race was for each of its riders ----
// race: as the rules left it. order: [{ i, id, time }], first to last. marks: for each horse, { at: its place, gap: metres behind the leader } at the sprint sign.
// riders: those who count, [{ id, person }], person: their number in the group or null. cup: { winner: rider id, races } after its last race. A race alone is practice: null.
export function factsOf({ race, order, marks, riders, cup = null, id }) {
  if (riders.length < 2) return null; const place = q => order.findIndex(o => o.id === q.id) + 1, shot = contested(order.map(o => ({ ...o, person: race.horses[o.i].person })));
  return riders.map(q => { const k = place(q), h = race.horses[order[k - 1].i], mark = marks[h.i] ?? { at: k, gap: 0 };
    return { id, place: k, points: POINTS[k - 1], style: h.style, course: race.course.key, mode: race.mode, nose: k === 1 && shot?.place === 1 && shot.margin === 'nose', at: mark.at, gap: Math.round(mark.gap), cup: cup?.winner === q.id ? cup.races : 0,
      vs: q.person === null ? [] : riders.filter(o => o !== q && o.person !== null).map(o => [o.person, k < place(o)]) }; });
}

// ---- the calendar: a month begins and ends at midnight in Hong Kong ----
const there = ms => new Date(ms + 8 * 3600e3), key = (y, m) => new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
export const monthOf = ms => there(ms).toISOString().slice(0, 7);
export const monthBefore = month => { const [y, m] = month.split('-').map(Number); return key(y, m - 2); };
export const monthAfter = month => { const [y, m] = month.split('-').map(Number); return key(y, m); };
export const daysLeft = ms => { const d = there(ms); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate() - d.getUTCDate(); }; // after today

// ---- a group's book: the career of each of its people, and the table of each month. Kept by the server (worker/index.js) ----
const MONTHS_KEPT = 14, MONTH = /^\d{4}-\d\d$/;
export class Book {
  // data: { v: 1, people: { number: { g: races in the group's own room, own: what their phone counted elsewhere, jacket } }, months: { month: { number: { p, pl } } }, champions: { month: number } }
  constructor(data) {
    const num = m => /^[1-9]\d{0,3}$/.test(m), out = this.data = { v: 1, people: {}, months: {}, champions: {} }; if (!data || typeof data !== 'object') return;
    for (const [m, q] of Object.entries(data.people ?? {})) if (num(m)) out.people[m] = { g: cleanLedger(q?.g), own: cleanLedger(q?.own), jacket: cleanJacket(q?.jacket) };
    for (const [k, t] of Object.entries(data.months ?? {})) if (MONTH.test(k)) { out.months[k] = {}; for (const [m, r] of Object.entries(t ?? {})) if (num(m)) out.months[k][m] = { p: whole(r?.p), pl: Array.from({ length: 10 }, (_, i) => whole(r?.pl?.[i])) }; }
    for (const [k, m] of Object.entries(data.champions ?? {})) if (MONTH.test(k) && num(m)) out.champions[k] = +m;
  }
  person(m) { const all = this.data.people; return all[m] ?? (Object.keys(all).length < PEOPLE ? all[m] = { g: blank(), own: blank(), jacket: null } : null); }
  // Most points; then more wins, then more second places, and so on. (Still level: the lower number, so that every screen shows the same.)
  table(month) { return Object.entries(this.data.months[month] ?? {}).map(([m, r]) => ({ m: +m, p: r.p, pl: r.pl })).sort((a, b) => b.p - a.p || b.pl.reduce((d, n, i) => d || n - a.pl[i], 0) || a.m - b.m); }
  settle(ms) { // months that are over get their champion, once. Returns true if anything changed
    const now = monthOf(ms), { months, champions } = this.data; let changed = false;
    for (const k of Object.keys(months)) if (k < now && !(k in champions)) { const [first] = this.table(k); changed = true; if (!first?.p) { delete months[k]; continue; } champions[k] = first.m; const q = this.person(first.m); if (q) q.g.champion++; }
    for (const all of [months, champions]) for (const k of Object.keys(all).sort().slice(0, -MONTHS_KEPT)) { delete all[k]; changed = true; }
    return changed;
  }
  champion(ms) { this.settle(ms); const month = monthBefore(monthOf(ms)), m = this.data.champions[month]; if (!m) return null; const r = this.data.months[month]?.[m]; return { month, m, p: r?.p ?? 0, w: r?.pl[0] ?? 0, j: this.data.people[m]?.jacket ?? null }; }
  // A race in the group's own room. list: [{ person, jacket, fact }] for the group's own people who rode in it. The month's table needs two of them.
  race(list, ms) {
    this.settle(ms); const month = list.length > 1 && (this.data.months[monthOf(ms)] ||= {});
    for (const { person, jacket, fact } of list) {
      const q = this.person(person); if (!q) continue; add(q.g, fact); q.jacket = cleanJacket(jacket) ?? q.jacket;
      if (month) { const r = month[person] ||= { p: 0, pl: Array(10).fill(0) }; r.p += fact.points; r.pl[fact.place - 1]++; }
    }
  }
  keep(m, own) { const L = cleanLedger(own), q = L.n && this.person(m); if (!q || L.n <= q.own.n) return false; q.own = L; return true; } // the safe copy of what a phone has counted elsewhere: the longer one stands
  season(ms) { const month = monthOf(ms), P = this.data.people; return { month, left: daysLeft(ms), champion: this.champion(ms), rows: this.table(month).filter(r => r.p).map(r => ({ m: r.m, p: r.p, w: r.pl[0], j: P[r.m]?.jacket ?? null })) }; }
  view(m, ms) { const season = this.season(ms), q = this.data.people[m]; return { g: q?.g ?? blank(), own: q?.own ?? blank(), season, jackets: Object.fromEntries(Object.keys(q?.g.vs ?? {}).map(k => [k, this.data.people[k]?.jacket ?? null])) }; }
}
