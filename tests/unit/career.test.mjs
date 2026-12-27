// The rules of a career, the month's table and the group's book: docs/SPEC-4.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RANKS, TROPHIES, PEOPLE, BEHIND, rankOf, patternsAt, blank, cleanLedger, add, sum, trophiesOf, topThree, wayOf, tryNext, factsOf, monthOf, monthBefore, monthAfter, daysLeft, Book } from '../../src/shared/career.js';
import { cleanJacket, anyJacket, PATTERNS, FREE } from '../../src/shared/stable.js';
import { makeRace, COURSES } from '../../src/shared/race.js';

const at = text => Date.parse(text + '+08:00'), NOV = at('2026-11-10T20:00'), DEC = at('2026-12-27T20:00'), JAN = at('2027-01-02T20:00'); let made = 0;
const fact = (place, more = {}) => ({ id: `r${++made}`, place, points: [12, 9, 7, 5, 4, 3, 2, 1, 0, 0][place - 1], style: 'stalker', course: 'valley1200', mode: 'normal', nose: false, at: place, gap: 0, cup: 0, vs: [], ...more });
const together = (book, places, ms, more = {}) => { const id = `t${++made}`; book.race(Object.entries(places).map(([person, place]) => ({ person: +person, jacket: [+person, 0, 0], fact: fact(place, { ...more, id, vs: Object.entries(places).filter(([m]) => m !== person).map(([m, p]) => [+m, place < p]) }) })), ms); };

test('the ladder goes by points, and each step opens one pattern', () => {
  assert.deepEqual([0, 59, 60, 159, 160, 299, 300, 699, 700, 5000].map(rankOf), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.deepEqual(patternsAt(0), [0, 1, 2, 3, 4, 5]); assert.deepEqual(patternsAt(300), [0, 1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(patternsAt(700).length, PATTERNS); assert.equal(RANKS.length, 5);
});
test('a first jacket is never one that has to be earned, and the gold jacket keeps its colours', () => {
  for (let i = 0; i < 400; i++) assert.ok(anyJacket()[2] < FREE);
  assert.deepEqual(cleanJacket([1, 1, 9]), [7, 3, 9]); assert.deepEqual(cleanJacket([3, 0, 7]), [3, 0, 7]); assert.equal(cleanJacket([3, 0, 10]), null);
});
test('a race counts once, and everything is added up', () => {
  const L = blank(), one = fact(1, { style: 'closer', course: 'shatin1600', nose: true, at: 5, gap: BEHIND, cup: 5, vs: [[2, true], [3, false]] }); add(L, one); add(L, one);
  assert.equal(L.n, 1); assert.equal(L.p, 12); assert.equal(L.passed, 4); assert.deepEqual(L.vs, { 2: [1, 1], 3: [1, 0] });
  assert.deepEqual(trophiesOf(L), ['cup', 'first', 'nose', 'behind', 'shatin1600', 'cup5']);
  add(L, fact(4, { nose: true, gap: 30, at: 9 })); assert.equal(L.nose, 1, 'only a win counts'); assert.equal(L.behind, 1); assert.equal(topThree(L), 50);
  const both = sum(L, L); assert.equal(both.n, 4); assert.equal(both.p, 34); assert.deepEqual(both.vs[2], [2, 2]);
});
test('all twelve trophies can be won', () => {
  const L = blank(); for (const [i, course] of Object.keys(COURSES).entries()) add(L, fact(1, { course, style: ['leader', 'stalker', 'closer', 'leader'][i], mode: i ? 'normal' : 'expert', nose: !i, gap: 20, cup: i ? 0 : 5 }));
  L.champion = 1; assert.deepEqual(trophiesOf(L), TROPHIES);
});
test('how somebody rides is judged after three races, and the next thing to try is what they ride least', () => {
  const ride = (...list) => list.reduce((L, q) => add(L, fact(3, q)), blank());
  assert.equal(wayOf(ride({}, {})), null); assert.equal(wayOf(ride({ at: 1 }, { at: 2 }, { at: 6, gap: 12 })), 'front'); assert.equal(wayOf(ride({ at: 5, gap: 9 }, { at: 6, gap: 10 }, { at: 1 })), 'patience'); assert.equal(wayOf(ride({ at: 3, gap: 2 }, { at: 4, gap: 3 }, { at: 1 })), 'close');
  assert.equal(tryNext(ride({ style: 'leader' }, { style: 'stalker' })), 'closer');
});
test('what a race was for each rider, and a race alone is practice', () => {
  const race = makeRace(Array.from({ length: 10 }, (_, i) => ({ id: i < 3 ? i + 1 : null, style: ['leader', 'stalker', 'closer'][i % 3], human: i < 3 })), Math.random, COURSES.valley1650, 'expert');
  const order = [1, 0, 5, 2, 3, 4, 6, 7, 8, 9].map((i, k) => ({ i, id: race.horses[i].id, time: 100 + k * 0.006 })), marks = race.horses.map((_, i) => ({ at: 10 - i, gap: i * 2.4 })), say = riders => factsOf({ race, order, marks, riders, cup: { winner: 2, races: 3 }, id: 'x1' });
  assert.equal(say([{ id: 1, person: 7 }]), null);
  const [a, b, c] = say([{ id: 1, person: 7 }, { id: 2, person: 8 }, { id: 3, person: null }]);
  assert.deepEqual([a.place, b.place, c.place], [2, 1, 4]); assert.deepEqual([a.points, b.points, c.points], [9, 12, 5]); assert.ok(b.nose && !a.nose); assert.deepEqual([a.cup, b.cup], [0, 3]);
  assert.deepEqual(a.vs, [[8, false]], 'a guest is not one of the family'); assert.deepEqual(b.vs, [[7, true]]); assert.deepEqual(c.vs, []); assert.equal(b.course, 'valley1650'); assert.equal(b.mode, 'expert'); assert.equal(b.at, 9);
});
test('the calendar is Hong Kong\'s', () => {
  assert.equal(monthOf(at('2026-12-31T23:59')), '2026-12'); assert.equal(monthOf(at('2027-01-01T00:00')), '2027-01');
  assert.equal(daysLeft(DEC), 4); assert.equal(daysLeft(at('2026-12-31T23:59')), 0); assert.equal(daysLeft(at('2027-02-01T00:00')), 27); assert.equal(monthBefore('2027-01'), '2026-12'); assert.equal(monthAfter('2026-12'), '2027-01'); assert.equal(monthAfter('2026-01'), '2026-02');
});
test('the month\'s table: points, then wins, then second places. One of the family alone with a guest climbs the ladder but not the table', () => {
  const b = new Book(); together(b, { 1: 1, 2: 5 }, DEC); together(b, { 1: 5, 2: 2 }, DEC); together(b, { 1: 9, 2: 6 }, DEC); // 16 and 16 points: 1 has a win
  let s = b.season(DEC); assert.deepEqual(s.rows.map(r => [r.m, r.p, r.w]), [[1, 16, 1], [2, 16, 0]]); assert.equal(s.left, 4); assert.equal(s.champion, null);
  b.race([{ person: 2, jacket: [2, 0, 0], fact: fact(1) }], DEC); assert.equal(b.view(2, DEC).g.p, 28); assert.equal(b.season(DEC).rows[1].p, 16);
  const c = new Book(); together(c, { 1: 3, 2: 4 }, DEC); together(c, { 1: 6, 2: 5 }, DEC); together(c, { 1: 8, 2: 7 }, DEC); together(c, { 1: 9, 2: 10 }, DEC); assert.deepEqual(c.season(DEC).rows.map(r => r.p), [11, 11]); assert.equal(c.season(DEC).rows[0].m, 1, 'the better best place');
});
test('the champion is named once when the month is over, has the trophy, and rides the next month only', () => {
  const b = new Book(); together(b, { 1: 1, 2: 3 }, NOV); together(b, { 1: 4, 2: 2 }, NOV); assert.equal(b.champion(NOV), null);
  assert.deepEqual(b.champion(DEC), { month: '2026-11', m: 1, p: 17, w: 1, j: [1, 0, 0] }); assert.equal(b.settle(DEC), false, 'already done'); assert.equal(b.view(1, DEC).g.champion, 1); assert.deepEqual(b.season(DEC).rows, []);
  b.settle(JAN); assert.equal(b.champion(JAN), null, 'nobody raced in December');
});
test('the book survives being stored, holds no names, and does not trust what it is given', () => {
  const b = new Book(); together(b, { 1: 1, 2: 3 }, NOV); together(b, { 1: 1, 12: 3 }, DEC); b.settle(DEC); const kept = structuredClone(b.data), again = new Book(JSON.parse(JSON.stringify(kept))); assert.deepEqual(again.data, kept); assert.ok(JSON.stringify(kept).length < 3000);
  for (const junk of [undefined, null, 7, 'x', [], { people: { 1: null, x: {}, 99999: {} }, months: { 'last': {}, '2026-12': { 1: { p: -4, pl: 'no' } } }, champions: { '2026-11': 'Ann' } }]) assert.doesNotThrow(() => new Book(junk).view(1, DEC));
  assert.deepEqual(cleanLedger({ n: -1, p: 1.5, pl: [3], ride: { leader: 2, name: 4 }, vs: { 2: [3, 9], ann: [1, 1], 0: [1, 1] }, name: 'Ann', last: '<b>' }), { ...blank(), pl: [3, ...Array(9).fill(0)], ride: { leader: 2, stalker: 0, closer: 0 }, vs: { 2: [3, 3] } });
});
test('the safe copy of races elsewhere: the longer one stands, and a group has a limit', () => {
  const b = new Book(), own = add(add(blank(), fact(1)), fact(2)); assert.ok(b.keep(3, own)); assert.equal(b.keep(3, blank()), false); assert.equal(b.keep(3, add(blank(), fact(1))), false); assert.equal(b.view(3, DEC).own.p, 21);
  for (let m = 1; m <= PEOPLE + 20; m++) b.keep(m, own); assert.equal(Object.keys(b.data.people).length, PEOPLE);
});
test('a new year keeps the last fourteen months', () => { const b = new Book(); for (let k = 0; k < 20; k++) { const ms = Date.UTC(2026, k, 10); together(b, { 1: 1, 2: 2 }, ms); } b.settle(Date.UTC(2027, 8, 1)); assert.equal(Object.keys(b.data.months).length, 14); assert.equal(b.data.people[1].g.champion, 20); });

// ---- in the room ----
import { Room, TICK, COUNTDOWN, INTRO } from '../../src/shared/room.js';
import { VERSION } from '../../src/shared/protocol.js';
const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
function open({ group = true, book = group ? new Book() : null, date = DEC } = {}) {
  const out = [], t = { now: 100, date, out, saves: 0, book }, room = t.room = new Room({ send: (cid, m) => out.push([cid, structuredClone(m)]), rnd: seeded(5), looks: seeded(6), code: group ? `g/${'a1'.repeat(12)}` : 'ABCD', book, save: () => t.saves++, date: () => t.date });
  t.tell = (cid, m) => room.message(cid, JSON.stringify(m), t.now); t.join = (cid, person, extra = {}) => t.tell(cid, { k: 'join', v: VERSION, name: cid, style: 'stalker', token: `token-${cid}-0000`, create: !room.members.length && !room.screens.size, ...(person ? { person } : {}), ...extra });
  t.got = (cid, k) => out.filter(([c, m]) => c === cid && m.k === k).map(([, m]) => m); t.alive = [];
  t.run = (seconds, fn = () => {}) => { for (let i = 0; i < seconds / TICK; i++) { t.now += TICK; if (i % 15 === 0) for (const c of t.alive) t.tell(c, { k: 'ping', c: 1 }); fn(i * TICK); room.tick(t.now); if (!room.race) return; } };
  t.start = () => { for (const q of room.members) if (q.role === 'jockey') t.tell(q.cid, { k: 'ready', ready: true }); t.tell(room.members.find(q => q.id === room.hostId).cid, { k: 'start' }); };
  t.race = fn => { t.start(); t.run(240, fn); assert.equal(room.race, null, 'the race is over'); return t; };
  return t;
}
test('two of the family and a guest: each hears what the race was worth, only the family is in the book, and nobody is told a number they should not have', () => {
  const t = open(); t.join('Ann', 1); t.join('Ben', 2); t.join('Gus'); t.tell('tv', { k: 'watch', v: VERSION }); t.alive = ['Ann', 'Ben', 'Gus', 'tv']; t.race();
  const order = t.got('Ann', 'result')[0].order.map(o => o.id), news = Object.fromEntries(['Ann', 'Ben', 'Gus'].map((c, i) => { const all = t.got(c, 'career'); assert.equal(all.length, 1, c); assert.equal(all[0].fact.place, order.indexOf(i + 1) + 1); return [c, all[0]]; }));
  assert.equal(t.saves, 1); assert.deepEqual(Object.keys(t.book.data.people), ['1', '2']); assert.equal(news.Ann.view.g.n, 1); assert.equal(news.Gus.view, undefined); assert.deepEqual(news.Gus.fact.vs, []); assert.deepEqual(news.Ann.fact.vs.map(v => v[0]), [2]); assert.equal(news.Ann.view.season.rows.length, t.book.season(DEC).rows.length);
  assert.ok(!JSON.stringify(t.book.data).match(/Ann|Ben|Gus/)); assert.equal(t.got('Gus', 'lobby').at(-1).riders[0].m, undefined); assert.equal(t.got('Ann', 'lobby').at(-1).riders[1].m, 2); assert.equal(t.got('tv', 'lobby').at(-1).riders[1].m, 2); assert.equal(t.got('tv', 'season').length, 2, 'once on arrival, once after the race');
});
test('alone against the computer nothing counts, also in the group\'s own room, and a friend who left before the off is not company', () => {
  const t = open(); t.join('Ann', 1); t.alive = ['Ann']; t.race(); assert.equal(t.got('Ann', 'career').length, 0); assert.equal(t.saves, 0);
  t.join('Ben', 2); t.alive = ['Ann', 'Ben']; t.start(); t.tell('Ben', { k: 'leave' }); t.alive = ['Ann']; t.run(240); assert.equal(t.got('Ann', 'career').length, 0);
});
test('one of the family with a guest: rank yes, month no', () => { const t = open(); t.join('Ann', 1); t.join('Gus'); t.alive = ['Ann', 'Gus']; t.race(); assert.equal(t.book.view(1, DEC).g.n, 1); assert.deepEqual(t.book.data.months, {}); });
test('a race with a code keeps no book: each phone is told and counts for itself', () => { const t = open({ group: false }); t.join('Ann'); t.join('Ben'); t.alive = ['Ann', 'Ben']; t.race(); for (const c of t.alive) { const [m] = t.got(c, 'career'); assert.equal(m.view, undefined); assert.equal(m.fact.points, POINTS_[m.fact.place - 1]); } });
const POINTS_ = [12, 9, 7, 5, 4, 3, 2, 1, 0, 0];
test('a phone that drops after the off keeps its race, and hears of it when it is back', () => {
  const t = open(); t.join('Ann', 1); t.join('Ben', 2); t.tell('Ann', { k: 'setup', game: 3, course: 'valley1200', time: 'night', mode: 'normal', random: false }); t.alive = ['Ann', 'Ben']; t.start(); for (const c of t.alive) t.tell(c, { k: 'pick', style: 'stalker' }); assert.ok(t.room.race);
  let cut = false; t.run(240, s => { if (s > COUNTDOWN + 5 && !cut) { cut = true; t.alive = ['Ann']; t.room.close('Ben', t.now); } }); assert.equal(t.got('Ben', 'career').length, 0); assert.equal(t.book.view(2, DEC).g.n, 1);
  t.tell('Ben2', { k: 'join', v: VERSION, name: 'Ben', style: 'stalker', token: 'token-Ben-0000', person: 2 }); assert.equal(t.got('Ben2', 'career').length, 1); assert.equal(t.got('Ben2', 'career')[0].view.g.n, 1);
});
test('winning the last race table of a cup counts as a cup won, for one rider at most', () => {
  const t = open(); t.join('Ann', 1); t.join('Ben', 2); t.join('Cat', 3); t.join('Dan', 4); t.alive = ['Ann', 'Ben', 'Cat', 'Dan']; t.tell('Ann', { k: 'setup', game: 3, course: 'valley1200', time: 'night', mode: 'normal', random: false }); t.start();
  for (let k = 0; k < 3; k++) { for (const c of t.alive) t.tell(c, { k: 'pick', style: 'stalker' }); t.run(240); for (const c of t.alive) t.tell(c, { k: 'next' }); }
  const cup = t.got('Ann', 'cup').at(-1), first = cup.order[0]; assert.equal(cup.phase, 'podium'); const won = [1, 2, 3, 4].filter(m => t.book.view(m, DEC).g.cup); assert.deepEqual(won, typeof first === 'number' ? [first] : []); assert.equal(t.book.view(1, DEC).g.n, 3);
});
test('last month\'s champion: marked for everyone, in a gold cloth, and introduced only if a big screen is there', () => {
  const book = new Book(); together(book, { 2: 1, 1: 4 }, NOV); const t = open({ book }); t.join('Ann', 1); t.join('Ben', 2); t.join('Gus'); t.alive = ['Ann', 'Ben', 'Gus']; assert.deepEqual(t.got('Gus', 'lobby').at(-1).riders.map(r => r.gold), [false, true, false]);
  t.start(); let m = t.got('Gus', 'start').at(-1); assert.deepEqual(m.roster.filter(e => e.gold).map(e => e.id), [2]); assert.equal(m.wait, COUNTDOWN); t.run(240);
  t.tell('tv', { k: 'watch', v: VERSION }); assert.equal(t.got('tv', 'season')[0].season.champion.m, 2); t.alive.push('tv'); t.start(); m = t.got('tv', 'start').at(-1); assert.equal(m.wait, COUNTDOWN + INTRO); t.run(240);
  t.date = JAN; t.start(); assert.deepEqual(t.got('Ann', 'start').at(-1).roster.filter(e => e.gold).map(e => e.id), [t.book.champion(JAN).m], 'a new month, a new champion');
});
