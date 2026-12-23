// The cup in the room: every rule in the cup section of docs/SPEC-2.md that needs no screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, TICK, COUNTDOWN, PICK_TIME, OPENING_TIME, TABLE_TIME, CUP_GRACE } from '../../src/shared/room.js';
import { VERSION, parse } from '../../src/shared/protocol.js';
import { POINTS, PROGRAMMES, STYLE_KEYS, GATES, standings, cupTimes, programme } from '../../src/shared/cup.js';
import { COURSES } from '../../src/shared/race.js';

const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
function setup({ game = 3, riders = ['a', 'b', 'c'], seed = 9, mode = 'normal' } = {}) {
  const out = [], room = new Room({ send: (cid, m) => out.push([cid, structuredClone(m)]), rnd: seeded(seed), code: 'ABCD' });
  const t = { now: 100, room, out };
  t.tell = (cid, m) => room.message(cid, JSON.stringify(m), t.now);
  t.join = (cid, extra = {}) => t.tell(cid, { k: 'join', v: VERSION, name: cid.toUpperCase(), style: 'stalker', token: `token-${cid[0]}-0000`, create: room.members.length === 0, ...extra });
  t.got = (cid, k) => out.filter(([c, m]) => c === cid && m.k === k).map(([, m]) => m);
  t.last = (cid, k) => t.got(cid, k).at(-1);
  t.run = (seconds, alive = riders) => { for (let i = 0; i < Math.round(seconds / TICK); i++) { t.now += TICK; if (i % 45 === 0) for (const c of alive) t.tell(c, { k: 'ping', c: 1 }); room.tick(t.now); } };
  // as the Worker does between races: nothing until the one deadline
  t.wait = (seconds, alive = riders) => { const end = t.now + seconds; while (t.now < end) { const at = room.wakeAt; t.now = Math.min(end, t.now + 3, at ?? end); for (const c of alive) t.tell(c, { k: 'ping', c: 1 }); if (room.wakeAt !== null && t.now >= room.wakeAt) room.tick(t.now); if (room.running) break; } };
  t.id = cid => room.byCid(cid).id;
  t.cup = cid => t.last(cid, 'cup');
  t.pick = (cid, style, gate) => t.tell(cid, { k: 'pick', style, gate });
  t.pickAll = (cids = riders) => { for (const c of cids) { t.pick(c, STYLE_KEYS[(room.cup.next + cids.indexOf(c)) % 3]); } };
  t.race = (alive = riders) => { let n = 0; while (room.running && n++ < 40) t.run(10, alive); assert.ok(!room.running, 'the race ends'); };
  t.next = (cids = riders) => cids.forEach(c => t.tell(c, { k: 'next' }));
  riders.forEach(c => t.join(c));
  t.tell(riders[0], { k: 'setup', game, course: 'valley1200', mode });
  t.begin = () => { riders.forEach(c => t.tell(c, { k: 'ready', ready: true })); t.tell(riders[0], { k: 'start' }); };
  return t;
}

test('a cup of three runs Happy Valley 1200, Sha Tin 1600 and Happy Valley 1650, with ten riders', () => {
  const t = setup(); t.begin();
  assert.equal(t.room.phase, 'pick'); assert.deepEqual(t.cup('a').courses, ['valley1200', 'shatin1600', 'valley1650']); assert.equal(t.cup('a').riders.length, 10);
  for (let k = 0; k < 3; k++) { t.pickAll(); assert.equal(t.room.race.course.key, PROGRAMMES[3][k]); assert.equal(t.last('a', 'start').final, k === 2); t.race(); if (k < 2) t.next(); }
});

test('a cup of five: its programme, and any style in every race with nothing taken away', () => {
  const t = setup({ game: 5, riders: ['a'] }); t.begin();
  assert.deepEqual(t.cup('a').courses, ['shatin1000', 'valley1200', 'shatin1600', 'valley1200', 'valley1650']);
  for (let k = 0; k < 5; k++) {
    t.pick('a', 'leader'); const h = t.room.race.horses.find(q => q.id === t.id('a')); assert.equal(h.style, 'leader'); assert.equal(h.stamina, h.max);
    t.race(); t.next();
  }
  assert.equal(t.room.phase, 'podium');
});

test('a cup in random order: four courses once each before any repeats, never the same twice running', () => {
  for (let seed = 1; seed < 40; seed++) {
    const t = setup({ riders: ['a'], seed }); t.tell('a', { k: 'setup', game: 5, course: 'valley1200', mode: 'normal', random: true }); t.begin();
    const c = t.cup('a').courses; assert.equal(c.length, 5); assert.equal(new Set(c.slice(0, 4)).size, 4); assert.notEqual(c[4], c[3]);
  }
});

test('a pick never reaches another phone before the reveal: only that a friend has picked', () => {
  const t = setup(); t.begin();
  t.out.length = 0; t.pick('a', 'closer', 'outside'); t.pick('b', 'leader', 'inside');
  for (const [cid, m] of t.out) {
    const text = JSON.stringify(m);
    if (cid === 'c') { assert.ok(!/closer|outside|inside|leader/.test(text), text); assert.equal(m.mine, null); }
    if (cid === 'b') assert.ok(!/closer|outside/.test(text), text);
  }
  assert.deepEqual(t.cup('c').picked, [t.id('a'), t.id('b')]); assert.deepEqual(t.cup('a').mine, { style: 'closer', gate: 'outside' });
  t.join('a', { token: 'token-c-0000' }); // even a phone that comes back
  t.pick('c', 'stalker'); const s = t.last('b', 'start'); assert.equal(s.roster.find(q => q.id === t.id('a')).style, 'closer', 'the reveal');
});

test('the pick lasts 30 seconds; whoever has not picked, or has dropped, is given a horse', () => {
  const t = setup(); t.begin(); assert.equal(t.cup('a').left, PICK_TIME + OPENING_TIME);
  t.pick('a', 'closer'); t.wait(PICK_TIME + OPENING_TIME - 2); assert.equal(t.room.phase, 'pick'); t.wait(3); assert.equal(t.room.phase, 'race');
  const course = t.room.race.course; for (const c of ['b', 'c']) assert.equal(t.room.race.horses.find(h => h.id === t.id(c)).style, course.best ?? 'stalker');
  t.race(); t.next(); assert.equal(t.cup('a').left, PICK_TIME, 'no opening after the first race');
  t.room.close('c', t.now); t.pickAll(['a', 'b']); assert.equal(t.room.phase, 'race', 'nobody waits for a dropped phone');
  const h = t.room.race.horses.find(q => q.id === 3); assert.equal(h.human, false); assert.equal(h.person, true);
});

test('points by place, doubled in the last race; the table holds old and new order', () => {
  const t = setup({ riders: ['a', 'b'] }); t.begin(); const totals = {};
  for (let k = 0; k < 3; k++) {
    t.pickAll(); t.race(); const res = t.last('a', 'result').order, times = k === 2 ? 2 : 1;
    res.forEach((o, i) => { assert.equal(o.points, POINTS[i] * times); totals[o.id] = (totals[o.id] || 0) + o.points; });
    assert.equal(t.room.phase, 'table'); const c = t.cup('b'); assert.equal(c.phase, 'table'); assert.equal(c.prev.length, 10);
    for (const r of c.riders) assert.equal(r.points, totals[r.id]);
    assert.deepEqual(c.order, standings(t.room.cup).map(r => r.id)); t.next();
  }
  assert.equal(t.room.phase, 'podium'); assert.equal(t.cup('a').order.length, 10); assert.deepEqual(t.cup('a').order, t.cup('b').order);
});

test('ties: more wins, then the better place in the last race', () => {
  const r = (id, points, wins, last) => ({ id, points, wins, places: [last] });
  assert.deepEqual(standings({ riders: [r('x', 20, 0, 1), r('y', 20, 1, 9), r('z', 20, 0, 3), r('w', 25, 0, 10)] }).map(q => q.id), ['w', 'y', 'x', 'z']);
});

test('the person with the fewest points gets the gate they asked for first', () => {
  const t = setup({ riders: ['a', 'b', 'c', 'd'] }); t.begin(); t.pickAll(); t.race(); t.next();
  const points = Object.fromEntries(t.room.cup.riders.map(r => [r.id, r.points])), last = ['a', 'b', 'c', 'd'].sort((p, q) => points[t.id(p)] - points[t.id(q)])[0];
  for (const c of ['a', 'b', 'c', 'd']) t.pick(c, 'stalker', 'inside');
  const gates = ['a', 'b', 'c', 'd'].map(c => t.room.race.horses.findIndex(h => h.id === t.id(c)));
  assert.ok(GATES.inside.includes(gates[['a', 'b', 'c', 'd'].indexOf(last)])); assert.equal(gates.filter(g => GATES.inside.includes(g)).length, 3);
});

test('AI riders keep one name and one ability for the whole cup, and play by the same rules', () => {
  const t = setup({ game: 5, riders: ['a'] }); t.begin(); const seen = {};
  for (let k = 0; k < 5; k++) { t.pickAll(); for (const h of t.room.race.horses) if (!h.person) { seen[h.id] ??= []; seen[h.id].push(h.ability); } t.race(); t.next(); }
  assert.equal(Object.keys(seen).length, 9); for (const list of Object.values(seen)) { assert.equal(list.length, 5); assert.equal(new Set(list).size, 1); }
});

test('the next race starts when every person taps it, or 35 seconds after the result', () => {
  const t = setup(); t.begin(); t.pickAll(); t.race();
  t.next(['a', 'b']); assert.equal(t.room.phase, 'table'); t.next(['c']); assert.equal(t.room.phase, 'pick');
  t.pickAll(); t.race(); assert.equal(TABLE_TIME, 35); assert.ok(t.cup('a').left > TABLE_TIME - 1 && t.cup('a').left <= TABLE_TIME);
  t.wait(t.room.wakeAt - t.now - 2); assert.equal(t.room.phase, 'table'); t.wait(4); assert.equal(t.room.phase, 'pick');
});

test('between races no race timer runs: one deadline is enough', () => {
  const t = setup(); assert.equal(t.room.wakeAt, null, 'nothing to wake for in the lobby'); t.begin();
  assert.equal(t.room.running, false); assert.equal(t.room.wakeAt, t.now + PICK_TIME + OPENING_TIME);
  t.pickAll(); assert.equal(t.room.running, true); assert.equal(t.room.wakeAt, null); t.race(); assert.equal(t.room.running, false); assert.ok(t.room.wakeAt > t.now);
  t.next(); t.pickAll(); t.race(); t.next(); t.pickAll(); t.race(); t.next(); assert.equal(t.room.phase, 'podium'); assert.equal(t.room.wakeAt, null);
});

test('a phone that drops keeps its points and gets its horses back, at any stage, on the right screen', () => {
  const t = setup(); t.begin(); const id = t.id('b');
  t.room.close('b', t.now); assert.equal(t.room.members.length, 3); assert.equal(t.cup('a').riders.find(r => r.id === id).away, true);
  t.join('b2'); assert.equal(t.cup('b2').phase, 'pick'); assert.equal(t.id('b2'), id);
  t.pickAll(['a', 'b2', 'c']); t.run(COUNTDOWN + 2, ['a', 'b2', 'c']); t.room.close('b2', t.now); assert.equal(t.room.race.horses.find(h => h.id === id).human, false);
  t.join('b3'); assert.equal(t.last('b3', 'start').cup.race, 0); assert.equal(t.room.race.horses.find(h => h.id === id).human, true);
  t.room.close('b3', t.now); t.race(['a', 'c']); assert.equal(t.room.phase, 'table');
  const points = t.cup('a').riders.find(r => r.id === id).points;
  t.join('b4'); assert.equal(t.cup('b4').phase, 'table'); assert.equal(t.cup('b4').riders.find(r => r.id === id).points, points); assert.equal(t.cup('b4').riders.find(r => r.id === id).ran.length, 1);
});

test('a silent phone in a cup is waited for no longer than the deadline, and is not removed', () => {
  const t = setup(); t.begin(); t.pickAll(['a', 'b']); t.wait(50, ['a', 'b']); assert.equal(t.room.phase, 'race'); assert.equal(t.room.members.length, 3);
});

test('a rider who leaves is ridden on by the AI under the same name', () => {
  const t = setup(); t.begin(); const id = t.id('c');
  t.tell('c', { k: 'leave' }); assert.equal(t.cup('a').riders.find(r => r.id === id).gone, true);
  for (let k = 0; k < 3; k++) { t.pickAll(['a', 'b']); const h = t.room.race.horses.find(q => q.id === id); assert.equal(h.human, false); assert.equal(h.name, 'C'); t.race(['a', 'b']); t.next(['a', 'b']); }
  assert.equal(t.room.phase, 'podium'); assert.equal(t.cup('a').riders.find(r => r.id === id).ran.length, 3);
});

test('the host leaving never stops a cup; a host who only drops for a moment keeps the role until a pick opens', () => {
  const t = setup(); t.begin(); t.tell('a', { k: 'leave' }); assert.equal(t.last('b', 'lobby').riders.find(r => r.host).name, 'B'); assert.equal(t.room.phase, 'pick');
  t.pickAll(['b', 'c']); assert.equal(t.room.phase, 'race');
  t.room.close('b', t.now); assert.equal(t.last('c', 'lobby').riders.find(r => r.host).name, 'B', 'keeps the role in the race'); t.race(['c']);
  assert.equal(t.last('c', 'lobby').riders.find(r => r.host).name, 'B'); t.next(['c']); assert.equal(t.room.phase, 'pick');
  assert.equal(t.last('c', 'lobby').riders.find(r => r.host).name, 'C', 'still gone when the pick opens');
});

test('a late arrival waits and sees which race of how many is running', () => {
  const t = setup({ riders: ['a', 'b'] }); t.begin(); t.pickAll(); t.race(); t.next(); t.pickAll();
  t.join('z'); const l = t.last('z', 'lobby'); assert.equal(l.racing, true); assert.deepEqual(l.cup, { race: 2, of: 3 }); assert.equal(t.got('z', 'start').length, 0); assert.equal(t.got('z', 'cup').length, 0);
  t.race(); assert.equal(t.got('z', 'result').length, 0);
});

test('after the podium: another cup takes everyone there, or back to the lobby', () => {
  const t = setup({ riders: ['a', 'b'] }); t.begin(); for (let k = 0; k < 3; k++) { t.pickAll(); t.race(); t.next(); }
  t.join('z'); t.tell('b', { k: 'again' }); assert.equal(t.room.phase, 'pick'); assert.equal(t.cup('z').riders.filter(r => r.person).length, 3); assert.ok(t.cup('a').riders.every(r => r.points === 0));
  const u = setup({ riders: ['a', 'b'] }); u.begin(); for (let k = 0; k < 3; k++) { u.pickAll(); u.race(); u.next(); }
  u.tell('a', { k: 'lobby' }); assert.equal(u.room.phase, 'lobby'); assert.ok(u.last('b', 'again')); assert.equal(u.last('b', 'lobby').racing, false); assert.equal(u.last('b', 'lobby').game, 3);
});

test('if every phone is gone for 60 seconds the cup is forgotten', () => {
  for (const stage of ['pick', 'table', 'race']) {
    const t = setup({ riders: ['a', 'b'] }); t.begin();
    if (stage !== 'pick') t.pickAll(); if (stage === 'table') t.race();
    t.room.close('a', t.now); t.room.close('b', t.now);
    const step = s => { if (t.room.running) t.run(s, []); else t.wait(s, []); };
    step(CUP_GRACE - 2); assert.ok(t.room.cup, `${stage}: kept for a minute`);
    for (let i = 0; i < 40 && t.room.cup; i++) step(5);
    assert.equal(t.room.cup, null, stage); assert.equal(t.room.members.length, 0);
  }
});

test('the mode holds for the whole cup, and no lobby style is used', () => {
  const t = setup({ mode: 'expert' }); t.begin();
  for (let k = 0; k < 2; k++) { t.tell('a', { k: 'setup', game: 3, course: 'shatin1000', mode: 'normal' }); t.pickAll(); assert.equal(t.room.race.mode, 'expert'); t.race(); t.next(); }
});

test('the new messages are checked like the old ones', () => {
  for (const raw of ['{"k":"pick","style":"dragon"}', '{"k":"setup","game":4,"course":"valley1200","mode":"normal"}', '{"k":"setup","game":3,"course":"__proto__","mode":"normal"}', '{"k":"setup","game":3,"course":"valley1200","mode":"toString"}']) assert.equal(parse(raw), null, raw);
  assert.deepEqual(parse('{"k":"pick","style":"leader","gate":"constructor"}'), { k: 'pick', style: 'leader', gate: undefined });
});

test('every cup has day and night, changes the light when it returns to a place, and ends at night', () => {
  for (const n of [3, 5]) { const t = cupTimes(PROGRAMMES[n]); assert.equal(t.length, n); assert.equal(t.at(-1), 'night'); assert.ok(t.includes('day')); }
  assert.deepEqual(cupTimes(PROGRAMMES[5]), ['day', 'night', 'night', 'day', 'night']);
  for (let k = 1; k <= 200; k++) assert.equal(cupTimes(programme(5, true, seeded(k))).at(-1), 'night');
});
