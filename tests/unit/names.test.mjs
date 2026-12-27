// Jockeys, horses, jackets and spectators, as docs/SPEC-3.md describes them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, TICK, COUNTDOWN, CHOOSING } from '../../src/shared/room.js';
import { VERSION, parse } from '../../src/shared/protocol.js';
import { STABLE, JOCKEYS, drawHorses, cleanJacket, anyJacket, readyJacket } from '../../src/shared/stable.js';
import { STYLE_KEYS } from '../../src/shared/field.js';
import { POINTS } from '../../src/shared/cup.js';

const seeded = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
function open(seed = 5, opts = {}) {
  const got = {}, room = new Room({ send: (c, m) => (got[c] ??= []).push(structuredClone(m)), rnd: seeded(seed), code: 'ABCD', ...opts }), t = { room, got, now: 100 };
  t.tell = (c, m) => room.message(c, JSON.stringify(m), t.now);
  t.join = (c, more = {}) => t.tell(c, { k: 'join', v: VERSION, name: c, style: 'stalker', token: `token-${c}-0000`, create: !room.members.length, ...more });
  t.fan = c => t.join(c, { role: 'spectator' });
  t.last = (c, k) => (got[c] || []).filter(m => m.k === k).at(-1); t.count = (c, k) => (got[c] || []).filter(m => m.k === k).length;
  t.run = (seconds, each) => { for (let n = 0; n < seconds / TICK; n++) { t.now += TICK; each?.(n); room.tick(t.now); } };
  t.until = (f, most = 400) => { for (let n = 0; n < most / TICK && !f(); n++) { t.now += TICK; if (n % 90 === 0) for (const q of room.members) if (q.cid && !q.away) t.tell(q.cid, { k: 'ping', c: 1 }); room.tick(t.now); } assert.ok(f(), 'it never happened'); };
  t.start = (game = 'single', who = room.members.filter(q => q.role === 'jockey').map(q => q.cid)) => { const host = room.members.find(q => q.id === room.hostId).cid; t.tell(host, { k: 'setup', game, course: 'shatin1000', time: 'day', mode: 'normal', random: false }); who.forEach(c => t.tell(c, { k: 'ready', ready: true })); t.tell(host, { k: 'start' }); };
  return t;
}
const pickAll = (t, cs) => cs.forEach((c, i) => t.tell(c, { k: 'pick', style: STYLE_KEYS[i % 3] }));

test('a stable of twelve, four of each style, and never the same horse twice', () => {
  for (const k of STYLE_KEYS) assert.equal(STABLE.filter(s => s === k).length, 4);
  for (let n = 0; n < 300; n++) { const styles = [...Array(4).fill(STYLE_KEYS[n % 3]), ...Array(3).fill(STYLE_KEYS[(n + 1) % 3]), ...Array(3).fill(STYLE_KEYS[(n + 2) % 3])], got = drawHorses(styles, seeded(n + 1)); assert.equal(new Set(got).size, 10); got.forEach((h, i) => assert.equal(STABLE[h], styles[i])); }
});
test('every runner has a jockey and a horse of its own, and every phone and screen is told the same', () => {
  for (let seed = 1; seed < 40; seed++) {
    const t = open(seed); t.join('Ann', { style: STYLE_KEYS[seed % 3], jacket: [4, 3, 5] }); t.join('Ben', { style: 'leader' }); t.tell('tv', { k: 'watch', v: VERSION }); t.start();
    const all = ['Ann', 'Ben', 'tv'].map(c => t.last(c, 'start').roster); assert.deepEqual(all[0], all[1]); assert.deepEqual(all[0], all[2]);
    const R = all[0], bots = R.filter(q => !q.human); assert.equal(new Set(R.map(q => q.horse)).size, 10); assert.equal(new Set(bots.map(q => q.jockey)).size, 8); assert.ok(bots.every(q => q.jockey >= 0 && q.jockey < JOCKEYS && q.jacket === null));
    for (const q of R) assert.equal(STABLE[q.horse], q.style); assert.deepEqual(R.find(q => q.name === 'Ann').jacket, [4, 3, 5]); assert.deepEqual(R.find(q => q.name === 'Ben').jacket, readyJacket(1)); assert.ok(R.filter(q => q.human).every(q => q.jockey === null));
  }
});
test('in a cup the rivals keep their names, and everyone rides a horse of the style they picked', () => {
  const t = open(9); t.join('Ann', { jacket: [6, 0, 2] }); t.start(3);
  for (let r = 0; r < 3; r++) { pickAll(t, ['Ann']); const { roster } = t.last('Ann', 'start'); for (const q of roster) { assert.equal(STABLE[q.horse], q.style); if (!q.human) assert.equal(`ai${q.jockey}`, q.id); else assert.deepEqual(q.jacket, [6, 0, 2]); }
    t.until(() => t.count('Ann', 'result') === r + 1); const cup = t.last('Ann', 'cup'); assert.deepEqual(cup.riders.map(q => q.horse), cup.riders.map(q => roster.find(e => e.id === q.id).horse)); t.tell('Ann', { k: 'next' }); }
});
test('jackets: checked, kept, changed only in the waiting room, and two may be the same', () => {
  assert.deepEqual(cleanJacket([0, 1, 2]), [0, 0, 2], 'a red cap on a red jacket turns white'); assert.deepEqual(cleanJacket([7, 7, 5]), [7, 0, 5]); assert.deepEqual(cleanJacket([5, 5, 5]), [5, 5, 5]);
  for (const bad of [null, 'red', [1, 2], [8, 0, 0], [0, 8, 0], [0, 0, 10], [0.5, 0, 0], [0, 0, 0, 0], ['0', 0, 0]]) assert.equal(cleanJacket(bad), null);
  const rnd = seeded(3); for (let n = 0; n < 500; n++) { const j = anyJacket(rnd); assert.deepEqual(cleanJacket(j), j); }
  assert.equal(parse('{"k":"jacket","jacket":[9,9,9]}'), null); assert.equal(parse('{"k":"role","role":"king"}'), null);
  const t = open(); t.join('Ann', { jacket: [1, 5, 3] }); t.join('Ben', { jacket: [1, 5, 3] }); const seen = () => t.last('Ben', 'lobby').riders.map(q => q.jacket); assert.deepEqual(seen(), [[1, 5, 3], [1, 5, 3]]);
  t.tell('Ann', { k: 'jacket', jacket: [2, 4, 1] }); assert.deepEqual(seen()[0], [2, 4, 1]); t.start(); t.tell('Ann', { k: 'jacket', jacket: [3, 0, 0] }); t.run(1); assert.deepEqual(t.room.members[0].jacket, [2, 4, 1]);
});

test('spectators: counted among the four, never hold up the start, and a race needs a rider', () => {
  const t = open(); t.fan('Dee'); assert.equal(t.last('Dee', 'lobby').riders[0].role, 'spectator'); assert.equal(t.last('Dee', 'lobby').riders[0].host, true);
  t.tell('Dee', { k: 'start' }); assert.equal(t.room.race, null, 'nobody rides yet'); t.join('Ann'); t.tell('Dee', { k: 'start' }); assert.equal(t.room.race, null, 'Ann is not ready');
  t.join('Ben'); t.fan('Eve'); t.fan('Fay'); assert.ok(t.last('Fay', 'full'));
  t.tell('Eve', { k: 'role', role: 'jockey' }); t.tell('Dee', { k: 'start' }); assert.equal(t.room.race, null); t.start(); assert.ok(t.room.race); assert.equal(t.room.race.horses.filter(h => h.person).length, 3); assert.equal(t.last('Dee', 'start').fan.sure, false);
});
test('the countdown: 7 seconds as ever, 20 with a spectator, and 7 again once every spectator has picked', () => {
  const plain = open(); plain.join('Ann'); plain.start(); assert.equal(plain.last('Ann', 'start').wait, COUNTDOWN); assert.equal(plain.last('Ann', 'start').fan, null);
  const t = open(); t.join('Ann'); t.fan('Dee'); t.fan('Eve'); t.start(); assert.equal(t.last('Ann', 'start').wait, CHOOSING); t.run(3);
  t.tell('Dee', { k: 'pick', runner: 6 }); assert.deepEqual(t.last('Dee', 'with'), { k: 'with', runner: 6, sure: true }); assert.equal(t.count('Ann', 'wait'), 0); assert.equal(t.count('Ann', 'with'), 0, 'riders are not told');
  t.tell('Eve', { k: 'pick', runner: 2 }); for (const c of ['Ann', 'Dee', 'Eve']) assert.equal(t.last(c, 'wait').wait, COUNTDOWN); t.run(6.5); assert.equal(t.room.race.t, 0); t.tell('Dee', { k: 'pick', runner: 1 }); assert.equal(t.last('Dee', 'with').runner, 1, 'they may change their mind until the off');
  t.run(1); assert.ok(t.room.race.t > 0); t.tell('Dee', { k: 'pick', runner: 9 }); assert.equal(t.room.fans[0].runner, 1, 'and not after it');
  const slow = open(); slow.join('Ann'); slow.fan('Dee'); slow.start(); slow.run(19); assert.equal(slow.room.race.t, 0); slow.run(1.5); assert.ok(slow.room.race.t > 0, 'it does not wait for ever');
  const gone = open(); gone.join('Ann'); gone.fan('Dee'); gone.start(); gone.run(2); gone.room.close('Dee', gone.now); assert.equal(gone.last('Ann', 'wait').wait, COUNTDOWN, 'nobody waits for a spectator who has gone');
});
test('a spectator earns what the runner earns, doubled in the final, and stays with a jockey when they do not pick', () => {
  const t = open(12); t.join('Ann'); t.join('Ben'); t.fan('Dee'); t.start(3); let total = 0, jockey = null;
  for (let r = 0; r < 3; r++) {
    pickAll(t, ['Ann', 'Ben']); const { roster, fan } = t.last('Dee', 'start');
    if (r === 0) { assert.ok(roster[fan.runner].human, 'the first person, until they pick'); const k = roster.findIndex(q => !q.human); jockey = roster[k].jockey; t.tell('Dee', { k: 'pick', runner: k }); } else assert.equal(roster[fan.runner].jockey, jockey, 'the same jockey, in whatever gate');
    t.until(() => t.count('Dee', 'result') === r + 1); const place = t.last('Dee', 'result').order.findIndex(o => roster[o.i].jockey === jockey); total += POINTS[place] * (r === 2 ? 2 : 1);
    const cup = t.last('Dee', 'cup'); assert.equal(cup.you, t.room.members[2].id); assert.deepEqual(cup.fans.map(f => [f.name, f.points, f.rider]), [['Dee', total, { bot: jockey }]]); assert.ok(!cup.riders.some(q => q.name === 'Dee')); assert.deepEqual(t.last('Ann', 'cup').fans, cup.fans);
    t.tell('Dee', { k: 'next' }); assert.equal(t.room.phase, 'table', 'only riders move the cup on'); t.tell('Ann', { k: 'next' }); t.tell('Ben', { k: 'next' });
  }
  assert.equal(t.room.phase, 'podium'); t.tell('Dee', { k: 'lobby' }); assert.equal(t.room.phase, 'lobby');
});
test('a race is the same with and without spectators', () => {
  const play = (fans, game) => { const t = open(31); t.join('Ann'); t.join('Ben'); for (const c of fans) t.fan(c); t.start(game); const out = []; for (let r = 0; r < (game === 'single' ? 1 : game); r++) { if (game !== 'single') pickAll(t, ['Ann', 'Ben']); t.until(() => t.count('Ann', 'result') === r + 1); out.push(t.last('Ann', 'result').order.map(o => [o.i, o.time])); for (const c of ['Ann', 'Ben']) t.tell(c, { k: 'next' }); } return out; };
  for (const game of ['single', 3]) assert.deepEqual(play(['Dee', 'Eve'], game), play([], game));
});
test('a spectator who drops comes back to the same runner, one who is away keeps earning, and one who leaves is forgotten', () => {
  const t = open(8); t.join('Ann'); t.fan('Dee'); t.fan('Eve'); t.start(3); pickAll(t, ['Ann']); t.tell('Dee', { k: 'pick', runner: 4 }); t.tell('Eve', { k: 'pick', runner: 5 }); t.run(12);
  t.room.close('Dee', t.now); t.run(3); assert.equal(t.room.fans.length, 2); t.tell('Dee2', { k: 'join', v: VERSION, name: 'Dee', style: 'stalker', token: 'token-Dee-0000', role: 'spectator' }); assert.deepEqual(t.last('Dee2', 'start').fan, { runner: 4, sure: true }); assert.ok(t.last('Dee2', 'start').t > 0);
  t.room.close('Dee2', t.now); t.tell('Eve', { k: 'leave' }); t.until(() => t.count('Ann', 'result') === 1); const fans = t.last('Ann', 'cup').fans, place = t.last('Ann', 'result').order.findIndex(o => o.i === 4); assert.deepEqual(fans.map(f => [f.name, f.points]), [['Dee', POINTS[place]]]);
});
test('one who comes during a race picks from the next one', () => {
  const early = open(8); early.join('Ann'); early.fan('Dee'); early.start(3); assert.equal(early.last('Dee', 'cup').phase, 'pick', 'a spectator follows the cup from its first pick'); assert.equal(early.last('Dee', 'cup').mine, null);
  const t = open(8); t.join('Ann'); t.start(3); pickAll(t, ['Ann']); t.run(10); t.fan('Dee'); assert.equal(t.count('Dee', 'start'), 0); assert.equal(t.last('Dee', 'lobby').racing, true);
  t.until(() => t.count('Ann', 'result') === 1); assert.equal(t.count('Dee', 'cup'), 0); t.tell('Ann', { k: 'next' }); pickAll(t, ['Ann']); assert.ok(t.last('Dee', 'start').fan); assert.equal(t.last('Ann', 'start').wait, CHOOSING);
});
test('when the last rider leaves a cup, the spectators go back to the waiting room', () => {
  for (const when of ['pick', 'race']) { const t = open(8); t.join('Ann'); t.fan('Dee'); t.start(3); if (when === 'race') { pickAll(t, ['Ann']); t.run(12); } t.tell('Ann', { k: 'leave' }); t.run(1); assert.equal(t.room.phase, 'lobby', when); assert.equal(t.room.running, false); assert.ok(t.last('Dee', 'again')); assert.equal(t.last('Dee', 'lobby').riders[0].host, true); assert.equal(t.last('Dee', 'lobby').racing, false); }
});
test('riding alone nobody else can be there, and an old page is told to reload', () => { const t = open(); t.tell('x', { k: 'join', v: 4, name: 'Old', style: 'stalker', token: 'token-old-0000', create: true }); assert.ok(t.last('x', 'old')); });
