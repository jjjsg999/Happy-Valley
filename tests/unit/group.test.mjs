// A group's own race: a room with no code, where a person keeps their number on any phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, TICK, SILENT_LOBBY } from '../../src/shared/room.js';
import { roomOf, isGroup, KEY } from '../../src/shared/group.js';
import { VERSION, parse, CODE_RE } from '../../src/shared/protocol.js';

const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647, CODE = await roomOf('abcdefgh1234');
function setup(code = CODE) {
  const out = [], room = new Room({ send: (cid, m) => out.push([cid, structuredClone(m)]), rnd: seeded(5), code }), t = { now: 100, room, out };
  t.tell = (cid, m) => room.message(cid, JSON.stringify(m), t.now);
  t.join = (cid, person, extra = {}) => { const m = { k: 'join', v: VERSION, name: `P${person}`, style: 'stalker', token: `token-${cid}-0000`, create: false, person, ...extra }; t.tell(cid, m); if (t.last(cid, 'none')) { out.splice(out.findIndex(([c, q]) => c === cid && q.k === 'none'), 1); t.tell(cid, { ...m, create: true }); } }; // as net.js does
  t.last = (cid, k) => out.filter(([c, m]) => c === cid && m.k === k).at(-1)?.[1];
  t.run = (seconds, alive = []) => { for (let i = 0; i < Math.round(seconds / TICK); i++) { t.now += TICK; if (i % 15 === 0) for (const c of alive) t.tell(c, { k: 'ping', c: 1 }); room.tick(t.now); } };
  t.go = (...cids) => { cids.forEach(c => t.tell(c, { k: 'ready', ready: true })); t.tell(cids[0], { k: 'start' }); };
  return t;
}

test('a key gives one room, always the same, that is no four-letter code and does not show the key', async () => {
  assert.equal(await roomOf('abcdefgh1234'), CODE); assert.notEqual(await roomOf('abcdefgh1235'), CODE); assert.ok(isGroup(CODE) && !CODE_RE.test(CODE) && !CODE.includes('abcdefgh'));
  for (const c of ['ABCD', 'g/ABCD', 'g/', '', `${CODE}0`]) assert.ok(!isGroup(c), c); assert.ok(KEY.test('abcdefgh1234') && !KEY.test('ABCD') && !KEY.test(''));
});
test('the first to arrive opens the race and hosts it, and the rest join it', () => {
  const t = setup(); t.join('a', 1); t.join('b', 3); const m = t.last('b', 'lobby'); assert.deepEqual(m.riders.map(r => [r.name, r.host]), [['P1', true], ['P3', false]]); assert.equal(m.code, CODE);
});
test('the library sees who is waiting, who is racing, and nobody once they have gone', () => {
  const t = setup(), look = () => t.room.peek(t.now); assert.deepEqual(look(), { phase: 'lobby', people: [], seated: [] });
  t.join('a', 1); t.join('b', 3); t.join('c', undefined, { name: 'Guest' }); assert.deepEqual(look(), { phase: 'lobby', people: [{ m: 1, name: 'P1' }, { m: 3, name: 'P3' }, { m: null, name: 'Guest' }], seated: [] });
  t.go('a', 'b', 'c'); assert.equal(look().phase, 'play'); assert.deepEqual(look().seated, [1, 3]);
  t.run(9, ['a', 'c']); assert.deepEqual(look().people.map(p => p.m), [1, null], 'a phone that has gone quiet is not shown'); assert.deepEqual(look().seated, [1, 3], 'but its horse is still in the race');
  for (const c of ['a', 'b', 'c']) t.tell(c, { k: 'leave' }); assert.deepEqual(look(), { phase: 'lobby', people: [], seated: [] });
});
test('looking changes nothing, and a phone that vanished from the waiting room is not shown', () => {
  const t = setup(); t.join('a', 1); const before = JSON.stringify(t.room.members), said = t.out.length; assert.deepEqual(t.room.peek(t.now + SILENT_LOBBY + 1).people, []); assert.equal(JSON.stringify(t.room.members), before); assert.equal(t.out.length, said);
});
test('the same person on a second phone takes their own horse along, and the first phone is told', () => {
  const t = setup(); t.join('a', 1); t.join('b', 3); t.go('a', 'b'); t.run(10, ['a', 'b']); const horse = t.room.horseOf(t.room.byCid('b')), s = horse.s; assert.ok(s > 0);
  t.join('b2', 3); assert.ok(t.last('b', 'moved')); assert.equal(t.room.members.length, 2); assert.equal(t.room.horseOf(t.room.byCid('b2')), horse); assert.ok(horse.human); assert.equal(t.last('b2', 'start').you, t.last('b', 'start').you);
  t.tell('b', { k: 'in', effort: 3, whip: 1 }); assert.notEqual(horse.whips, 2, 'the first phone rides no longer'); t.room.close('b', t.now); assert.ok(horse.human, 'and its line closing changes nothing');
});
test('a phone that lost its line does not take the horse back from the one in use', () => {
  const t = setup(); t.join('a', 1); t.join('b', 3); t.go('a', 'b'); t.run(9, ['a', 'b']); t.room.close('b', t.now); t.join('b2', 3); t.join('b', 3, { back: true });
  assert.ok(t.last('b', 'moved')); assert.equal(t.room.members.find(m => m.person === 3).cid, 'b2'); assert.ok(!t.last('b2', 'moved'));
  t.room.close('b2', t.now); t.join('b', 3, { back: true }); assert.equal(t.room.members.find(m => m.person === 3).cid, 'b', 'unless that one has gone');
});
test('two people are never taken for one: guests have no number, and one phone can change hands', () => {
  const t = setup(); t.join('a', undefined, { name: 'Guest' }); t.join('b', undefined, { name: 'Guest' }); assert.equal(t.room.members.length, 2);
  t.join('c', 1, { token: 'token-tab-0000-1' }); t.join('d', 2, { token: 'token-tab-0000-2' }); assert.deepEqual(t.room.members.map(m => m.person), [null, null, 1, 2]);
});
test('a fifth person is told it is full, and gets in when somebody leaves', () => {
  const t = setup(); for (const [c, n] of [['a', 1], ['b', 2], ['c', 3], ['d', 4], ['e', 5]]) t.join(c, n); assert.ok(t.last('e', 'full')); t.tell('b', { k: 'leave' }); t.join('e', 5); assert.equal(t.last('e', 'lobby').riders.length, 4);
});
test('races with a code take no notice of numbers', () => {
  const t = setup('ABCD'); t.join('a', 1); t.join('b', 1); assert.equal(t.room.members.length, 2); assert.ok(!t.last('a', 'moved')); assert.deepEqual(t.room.peek(t.now).people.map(p => p.m), [null, null]);
});
test('a number is a small whole number or nothing', () => {
  const j = person => parse(JSON.stringify({ k: 'join', v: VERSION, style: 'leader', token: 'token-x-0000', person })).person; assert.equal(j(7), 7); for (const v of [0, -1, 1.5, '7', 10000, null, undefined, {}]) assert.equal(j(v), null, String(v));
});
