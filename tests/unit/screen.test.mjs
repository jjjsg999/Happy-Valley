// A big screen: a computer that watches a room. It must never take a riding place, change a race, or learn a secret.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, TICK, SCREENS_MAX, SILENT_LOBBY, EMPTY_GRACE } from '../../src/shared/room.js';
import { VERSION, parse } from '../../src/shared/protocol.js';
import { Predictor } from '../../src/shared/predict.js';

const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
function setup(seed = 5, settings = {}) {
  const out = [], room = new Room({ send: (cid, m) => out.push([cid, structuredClone(m)]), rnd: seeded(seed), code: 'ABCD', testing: true }), t = { now: 100, room, out };
  Object.assign(room.settings, settings);
  t.tell = (cid, m) => room.message(cid, JSON.stringify(m), t.now);
  t.join = (cid, extra = {}) => t.tell(cid, { k: 'join', v: VERSION, name: cid, style: 'stalker', token: `token-${cid}-0000`, create: false, ...extra });
  t.watch = (cid, create = false) => t.tell(cid, { k: 'watch', v: VERSION, create });
  t.got = (cid, k) => out.filter(([c, m]) => c === cid && m.k === k).map(([, m]) => m); t.last = (cid, k) => t.got(cid, k).at(-1);
  t.run = (seconds, alive = []) => { for (let i = 0; i < Math.round(seconds / TICK); i++) { t.now += TICK; if (i % 15 === 0) for (const c of alive) t.tell(c, { k: 'ping', c: 1 }); room.tick(t.now); } };
  t.go = (...cids) => { cids.forEach(c => t.tell(c, { k: 'ready', ready: true })); t.tell(cids[0], { k: 'start' }); };
  return t;
}

test('a screen opens an empty room, and the first phone to scan the code becomes the host', () => {
  const t = setup(); t.watch('tv', true); assert.deepEqual(t.last('tv', 'lobby').riders, []); assert.equal(t.last('tv', 'lobby').you, null);
  t.join('a'); const m = t.last('a', 'lobby'); assert.equal(m.riders.length, 1); assert.ok(m.riders[0].host); assert.equal(m.screens, 1, 'the phone is told that a screen is on');
  assert.equal(t.last('tv', 'lobby').riders[0].name, 'a');
});
test('a screen joins by code, and a code nobody has is refused', () => {
  const t = setup(); t.watch('tv'); assert.ok(t.last('tv', 'none')); t.join('a', { create: true }); t.watch('tv'); assert.equal(t.last('tv', 'lobby').riders[0].name, 'a');
  t.watch('tv2', true); assert.ok(t.last('tv2', 'taken'), 'a new screen cannot take over a live code');
});
test('screens take no riding place, and there is a limit to them', () => {
  const t = setup(); t.join('a', { create: true }); for (let k = 0; k < SCREENS_MAX; k++) t.watch(`tv${k}`); for (const c of ['b', 'c', 'd']) t.join(c);
  assert.equal(t.last('d', 'lobby').riders.length, 4); assert.equal(t.last('d', 'lobby').screens, SCREENS_MAX); t.watch('tv9'); assert.ok(t.last('tv9', 'full'));
});
test('a screen cannot ride, choose, start or whip', () => {
  const t = setup(); t.watch('tv', true); t.join('a'); const before = structuredClone(t.room.settings);
  for (const m of [{ k: 'join', v: VERSION, name: 'x', style: 'leader', token: 'token-x-0000', create: false }, { k: 'setup', game: 5, course: 'shatin1600', time: 'day', mode: 'expert', random: true }, { k: 'ready', ready: true }, { k: 'start' }, { k: 'again' }, { k: 'test', speed: 8, close: 1 }]) t.tell('tv', m);
  assert.equal(t.room.members.length, 1); assert.deepEqual(t.room.settings, before); assert.equal(t.room.race, null); assert.equal(t.room.test.speed, 1);
  t.go('a'); t.run(8, ['a', 'tv']); const h = structuredClone(t.room.race.horses.map(q => [q.effort, q.whips])); t.tell('tv', { k: 'in', steer: 1, effort: 3, whip: 1 }); assert.deepEqual(t.room.race.horses.map(q => [q.effort, q.whips]), h);
});
test('a screen sees the same race and the same result as the phones, and the race is the same without it', () => {
  const orders = [true, false].map(tv => {
    const t = setup(9); t.join('a', { create: true }); t.join('b'); if (tv) t.watch('tv'); t.go('a', 'b'); t.run(170, ['a', 'b', 'tv']);
    if (tv) { assert.deepEqual(t.got('tv', 's'), t.got('a', 's')); assert.deepEqual(t.last('tv', 'result'), t.last('a', 'result')); assert.equal(t.last('tv', 'start').you, null); assert.deepEqual(t.last('tv', 'start').roster, t.last('a', 'start').roster); }
    return t.last('a', 'result').order;
  });
  assert.deepEqual(orders[0], orders[1]);
});
test('a screen that comes in mid-race is given the race at once, and can show it', () => {
  const t = setup(); t.join('a', { create: true }); t.go('a'); t.run(25, ['a']); t.watch('tv'); const m = t.last('tv', 'start'); assert.ok(m.t > 15 && m.wait === 0); t.run(0.2, ['a']);
  const p = new Predictor(m); p.rtt = 0; assert.equal(p.me, -1); p.snapshot(1, t.last('tv', 's')); const R = p.frame(1.05, 0.05); assert.ok(R.horses.every((h, i) => Math.abs(h.s - t.room.race.horses[i].s) < 2)); assert.doesNotThrow(() => p.snapshot(1.1, t.last('tv', 's')));
});
test('a screen may come and go: nobody loses a place, and the phones are told', () => {
  const t = setup(); t.join('a', { create: true }); t.watch('tv'); t.go('a'); t.run(12, ['a', 'tv']); t.room.close('tv', t.now);
  assert.ok(t.room.horseOf(t.room.byCid('a')).human); assert.equal(t.last('a', 'lobby').screens, 0); assert.ok(t.room.running);
});
test('a hidden screen no longer counts, until it is seen again', () => {
  const t = setup(); t.join('a', { create: true }); t.watch('tv'); t.tell('tv', { k: 'away' }); assert.equal(t.last('a', 'lobby').screens, 0); t.tell('tv', { k: 'ping', c: 1 }); assert.equal(t.last('a', 'lobby').screens, 1);
  t.now += SILENT_LOBBY + 1; t.tell('a', { k: 'ping', c: 1 }); assert.ok(t.last('tv', 'dropped'), 'one that has gone silent is dropped'); assert.equal(t.last('a', 'lobby').screens, 0);
});
test('a screen does not keep a race going, and is still there for the next one', () => {
  const t = setup(); t.watch('tv', true); t.join('a'); t.go('a'); t.run(12, ['a', 'tv']); t.room.close('a', t.now); t.run(EMPTY_GRACE + 1, ['tv']);
  assert.ok(!t.room.running, 'the timer has stopped'); assert.deepEqual(t.last('tv', 'lobby').riders, []); t.join('b'); assert.equal(t.last('tv', 'lobby').riders[0].name, 'b'); assert.ok(t.last('b', 'lobby').riders[0].host);
});
test('in a cup a screen sees who has picked, never what', () => {
  const t = setup(3, { game: 3 }); t.watch('tv', true); t.join('a'); t.join('b'); t.go('a', 'b'); t.tell('a', { k: 'pick', style: 'closer', gate: 'inside' });
  const m = t.last('tv', 'cup'); assert.equal(m.phase, 'pick'); assert.deepEqual([m.you, m.mine], [null, null]); assert.equal(m.picked.length, 1); assert.ok(!JSON.stringify(t.got('tv', 'cup')).includes('closer'));
  t.tell('b', { k: 'pick', style: 'leader' }); while (t.room.running) t.run(1, ['a', 'b', 'tv']); const u = t.last('tv', 'cup'); assert.equal(u.phase, 'table'); assert.deepEqual(u.order, t.last('a', 'cup').order);
  t.tell('a', { k: 'next' }); t.tell('b', { k: 'next' }); assert.equal(t.last('tv', 'cup').phase, 'pick'); assert.equal(t.last('tv', 'cup').race, 1);
});
test('the message is checked like the others', () => {
  assert.deepEqual(parse('{"k":"watch","v":4,"create":"yes","name":"x"}'), { k: 'watch', v: 4, create: false }); const t = setup(); t.tell('tv', { k: 'watch', v: 1, create: true }); assert.ok(t.last('tv', 'old'));
});
