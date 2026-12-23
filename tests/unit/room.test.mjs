// Every lobby and "When things go wrong" rule in docs/SPEC.md that needs no screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, TICK, COUNTDOWN, EMPTY_GRACE, BURST } from '../../src/shared/room.js';
import { makeField } from '../../src/shared/field.js';
import { parse, cleanName, makeCode, CODE_RE, MAX_BYTES, VERSION } from '../../src/shared/protocol.js';
import { Predictor } from '../../src/shared/predict.js';
import { contested } from '../../src/shared/photo.js';

const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
function setup(seed = 5) {
  const out = [], room = new Room({ send: (cid, m) => out.push([cid, structuredClone(m)]), rnd: seeded(seed), code: 'ABCD' });
  const t = { now: 100, room, out };
  t.tell = (cid, m) => room.message(cid, typeof m === 'string' ? m : JSON.stringify(m), t.now);
  t.join = (cid, extra = {}) => t.tell(cid, { k: 'join', v: VERSION, name: cid, style: 'stalker', token: `token-${cid}-0000`, create: room.members.length === 0, ...extra });
  t.got = (cid, k) => out.filter(([c, m]) => c === cid && m.k === k).map(([, m]) => m);
  t.last = (cid, k) => t.got(cid, k).at(-1);
  // run the room for some seconds; `alive` phones ping twice a second, as real ones do
  t.run = (seconds, alive = []) => { for (let i = 0; i < Math.round(seconds / TICK); i++) { t.now += TICK; if (i % 15 === 0) for (const c of alive) t.tell(c, { k: 'ping', c: 1 }); room.tick(t.now); } };
  t.start = (...cids) => { cids.forEach(c => t.join(c)); cids.forEach(c => t.tell(c, { k: 'ready', ready: true })); t.tell(cids[0], { k: 'start' }); };
  t.horse = cid => room.horseOf(room.byCid(cid));
  return t;
}

test('codes are four letters and names at most 12 characters of plain text', () => {
  for (let i = 0; i < 200; i++) assert.match(makeCode(), CODE_RE);
  assert.equal(cleanName('  Abcdefghijklmnop  '), 'Abcdefghijkl');
  assert.equal(cleanName('a\u0000b\n\u202Ec'), 'abc');
  assert.equal(cleanName('<b>hi</b>'), '<b>hi</b>'); // kept as text; the screens never treat it as HTML
  assert.equal(cleanName(42), '');
});

test('creating, joining by code, and a code nobody has', () => {
  const t = setup();
  t.join('x', { create: false }); assert.equal(t.last('x', 'none').k, 'none');
  t.join('a'); t.join('b', { create: false });
  assert.deepEqual(t.last('a', 'lobby').riders.map(r => r.name), ['a', 'b']);
  t.join('c', { create: true }); assert.ok(t.last('c', 'taken'), 'a new race cannot take over a live code');
});

test('two riders may pick the same style, and a fifth is told the race is full', () => {
  const t = setup(); for (const c of ['a', 'b', 'c', 'd', 'e']) t.join(c, { style: 'leader' });
  assert.ok(t.last('e', 'full')); assert.equal(t.room.members.length, 4);
  assert.deepEqual(t.last('a', 'lobby').riders.map(r => r.style), Array(4).fill('leader'));
  assert.equal(new Set(t.last('a', 'lobby').riders.map(r => r.colour)).size, 4);
  t.tell('b', { k: 'name', name: 'Bea' }); assert.equal(t.last('a', 'lobby').riders[1].name, 'Bea', 'a rider who came by link can give a name');
  t.tell('b', { k: 'style', style: 'closer' }); assert.equal(t.last('a', 'lobby').riders[1].style, 'closer');
});

test('only the host starts, and only when everyone is ready', () => {
  const t = setup(); t.join('a'); t.join('b');
  t.tell('a', { k: 'ready', ready: true }); t.tell('a', { k: 'start' }); assert.equal(t.room.race, null);
  t.tell('b', { k: 'ready', ready: true }); t.tell('b', { k: 'start' }); assert.equal(t.room.race, null, 'b is not the host');
  t.tell('a', { k: 'start' }); assert.equal(t.room.race.horses.length, 10);
});

test('AI horses fill the field to ten, close to 3 leaders, 4 stalkers and 3 closers', () => {
  const count = f => f.reduce((a, h) => (a[h.style]++, a), { leader: 0, stalker: 0, closer: 0 });
  for (const styles of [[], ['leader'], ['closer', 'closer'], ['stalker', 'stalker', 'stalker', 'stalker']]) {
    const f = makeField(styles.map((style, i) => ({ id: i + 1, style })), seeded(3));
    assert.equal(f.length, 10); assert.deepEqual(count(f), { leader: 3, stalker: 4, closer: 3 }); assert.equal(f.filter(h => h.human).length, styles.length);
  }
  const all = count(makeField(Array(4).fill({ style: 'leader' }), seeded(3)));
  assert.equal(all.leader, 4, 'people keep their choice'); assert.equal(all.leader + all.stalker + all.closer, 10);
  const gates = new Set(Array.from({ length: 30 }, (_, k) => makeField([{ id: 1, style: 'leader' }], seeded(k * 7919 + 13)).findIndex(h => h.human)));
  assert.ok(gates.size > 4, 'gates are drawn at random');
});

test('countdown, then the race, then one result for everyone, then race again with the same code', () => {
  const t = setup(); t.start('a', 'b');
  assert.equal(t.last('a', 'start').wait, COUNTDOWN);
  t.run(COUNTDOWN - 0.2, ['a', 'b']); assert.equal(t.room.race.t, 0); assert.equal(t.got('a', 's').length, 0);
  t.tell('a', { k: 'in', whip: 1 }); assert.equal(t.horse('a').whips, 3, 'no whip before the off');
  t.run(100, ['a', 'b']);
  const a = t.last('a', 'result'), b = t.last('b', 'result');
  assert.equal(a.order.length, 10); assert.deepEqual(a, b); assert.ok(a.order.every(o => o.time > 60 && o.time < 100));
  assert.equal(t.room.running, false, 'the timer can stop');
  assert.equal(t.last('a', 'lobby').racing, false); assert.ok(t.last('a', 'lobby').riders.every(r => !r.ready));
  t.tell('b', { k: 'again' }); assert.ok(t.last('a', 'again')); assert.equal(t.last('a', 'lobby').code, 'ABCD');
});

test('phones send intentions only, never positions', () => {
  const t = setup(); t.start('a'); t.run(COUNTDOWN + 2, ['a']);
  const h = t.horse('a'), s = h.s, x = h.x;
  t.tell('a', { k: 'in', steer: 1, effort: 3, s: 999, x: 9, stamina: 500 });
  assert.deepEqual([h.s, h.x, h.steer, h.effort], [s, x, 1, 3]); assert.ok(h.stamina <= h.max);
  t.tell('a', { k: 'in', steer: 5, effort: 9 }); assert.deepEqual([h.steer, h.effort], [1, 3]);
  t.tell('a', { k: 'in', whip: 1 }); assert.equal(h.whips, 2);
});

test('a phone that drops is ridden by the AI within 2 seconds, and gets its horse back', () => {
  for (const how of ['silent', 'closed', 'away']) {
    const t = setup(); t.start('a', 'b'); t.run(COUNTDOWN + 5, ['a', 'b']);
    const horse = t.horse('b'); assert.equal(horse.human, true);
    if (how === 'closed') t.room.close('b'); if (how === 'away') t.tell('b', { k: 'away' });
    const before = t.room.race.t; t.run(2, ['a']);
    assert.equal(horse.human, false, `${how}: AI rides`); assert.ok(t.room.race.t - before > 1.9, 'the race never pauses');
    assert.equal(t.last('a', 'lobby').riders[1].away, true);
    t.join('b2', { token: 'token-b-0000', create: false }); // the same phone, on a new connection
    assert.equal(horse.human, true, `${how}: horse handed back`); assert.equal(t.room.horseOf(t.room.byCid('b2')), horse);
    const s = t.last('b2', 'start'); assert.equal(s.wait, 0); assert.equal(s.roster.length, 10);
    t.run(0.2, ['a', 'b2']); assert.ok(t.got('b2', 's').length > 0);
  }
});

test('a phone that only went quiet gets its horse back with its next message', () => {
  const t = setup(); t.start('a', 'b'); t.run(COUNTDOWN + 1, ['a', 'b']); t.run(3, ['a']);
  assert.equal(t.horse('b').human, false); t.tell('b', { k: 'ping', c: 1 }); assert.equal(t.horse('b').human, true);
});

test('the host keeps the role through a drop, and it passes on when they leave or are still gone when the lobby opens', () => {
  const t = setup(); ['a', 'b', 'c'].forEach(c => t.join(c));
  t.tell('a', { k: 'leave' }); assert.deepEqual(t.last('b', 'lobby').riders.map(r => r.host), [true, false]);
  t.room.close('b'); assert.equal(t.last('c', 'lobby').riders[0].host, true);
  const u = setup(); u.start('a', 'b'); u.run(COUNTDOWN + 1, ['a', 'b']); u.run(3, ['b']);
  assert.equal(u.last('b', 'lobby').riders.find(r => r.host).name, 'a', 'only away for a moment');
  u.run(120, ['b']); assert.equal(u.room.running, false); assert.equal(u.last('b', 'lobby').riders.find(r => r.host).name, 'b', 'still gone when the lobby opened');
});

test('a silent phone leaves the lobby and is told to join again', () => {
  const t = setup(); t.join('a'); t.join('b'); t.now += 50; t.tell('b', { k: 'ping', c: 1 });
  assert.ok(t.last('a', 'dropped')); assert.deepEqual(t.room.members.map(m => m.name), ['b']);
});

test('a late arrival waits in the lobby, sees that a race is running, and joins the next one', () => {
  const t = setup(); t.start('a'); t.run(COUNTDOWN + 3, ['a']);
  t.join('late', { create: false });
  assert.equal(t.last('late', 'lobby').racing, true); assert.equal(t.got('late', 'start').length, 0);
  t.run(4, ['a']); t.tell('late', { k: 'ping', c: 1 }); assert.equal(t.room.members.length, 2, 'a waiting rider is not swept like a racer');
  t.tell('late', { k: 'start' }); assert.equal(t.got('late', 'start').length, 0);
  t.run(100, ['a', 'late']);
  assert.equal(t.last('late', 'lobby').racing, false); assert.equal(t.got('late', 'result').length, 0);
  t.tell('a', { k: 'ready', ready: true }); t.tell('late', { k: 'ready', ready: true }); t.tell('a', { k: 'start' });
  assert.ok(t.last('late', 'start'));
});

test('when everyone has left, the room stops its timer and forgets the race', () => {
  const t = setup(); t.start('a', 'b'); t.run(COUNTDOWN + 1, ['a', 'b']);
  t.tell('a', { k: 'leave' }); assert.ok(t.room.running); t.tell('b', { k: 'leave' });
  assert.equal(t.room.running, false); assert.equal(t.room.members.length, 0);
  const u = setup(); u.start('a'); u.run(COUNTDOWN + 1, ['a']); u.room.close('a');
  u.run(EMPTY_GRACE - 1); assert.ok(u.room.running, 'a lone phone has a little time to come back');
  u.run(2); assert.equal(u.room.running, false); assert.equal(u.room.members.length, 0);
});

test('malformed, oversized and unknown messages are ignored', () => {
  for (const raw of ['', 'x', '{', '[]', 'null', '7', '{"k":"nope"}', '{"k":"join"}', '{"k":"join","token":"short","style":"leader"}', '{"k":"join","token":"token-aaaa-0000","style":"dragon"}', '{"k":"ping","c":"x"}', ' '.repeat(MAX_BYTES + 1), 5, null, undefined]) assert.equal(parse(raw), null, String(raw).slice(0, 30));
  const t = setup(); t.start('a'); const before = t.out.length;
  for (const raw of ['{', 'x'.repeat(100000), '{"k":"in","effort":"3"}']) t.tell('a', raw);
  assert.equal(t.out.length, before); assert.equal(t.horse('a').effort, 2);
});

test('messages that come too fast are ignored', () => {
  const t = setup(); t.join('a');
  for (let i = 0; i < 500; i++) t.tell('a', { k: 'ping', c: i });
  assert.ok(t.got('a', 'pong').length <= BURST); t.now += 1; t.tell('a', { k: 'ping', c: 999 }); assert.equal(t.last('a', 'pong').c, 999);
});

test('a phone predicts its own horse from the snapshots', () => {
  const t = setup(); t.start('a'); const start = t.last('a', 'start'), p = new Predictor(start);
  assert.equal(p.race.horses[p.me].id, start.you); assert.equal(p.race.horses[p.me].effort, 2);
  t.run(COUNTDOWN + 5, ['a']); const snap = t.last('a', 's'); p.rtt = 0; p.snapshot(snap.t, snap);
  const h = t.horse('a'), mine = p.race.horses[p.me];
  assert.ok(Math.abs(mine.s - h.s) < 1.5, `${mine.s} against ${h.s}`);
});

test('the host chooses the course and mode, everyone sees it, and the race uses it', () => {
  const t = setup(); t.join('a'); t.join('b');
  assert.deepEqual([t.last('b', 'lobby').course, t.last('b', 'lobby').mode, t.last('b', 'lobby').game], ['valley1200', 'normal', 'single']);
  t.tell('b', { k: 'setup', game: 'single', course: 'shatin1000', mode: 'expert' }); assert.equal(t.last('a', 'lobby').course, 'valley1200', 'only the host chooses');
  t.tell('a', { k: 'setup', game: 'single', course: 'shatin1000', mode: 'expert' }); assert.deepEqual([t.last('b', 'lobby').course, t.last('b', 'lobby').mode], ['shatin1000', 'expert']);
  for (const c of ['a', 'b']) t.tell(c, { k: 'ready', ready: true }); t.tell('a', { k: 'start' });
  assert.equal(t.room.race.course.key, 'shatin1000'); assert.equal(t.room.race.mode, 'expert');
  const s = t.last('b', 'start'); assert.equal(s.course, 'shatin1000'); assert.equal(s.mode, 'expert'); assert.ok(s.roster.every(q => typeof q.ability === 'number'));
});

test('a person who drops and returns keeps the same horse and its bonus, and the phone predicts it', () => {
  const t = setup(); t.start('a', 'b'); t.run(COUNTDOWN + 3, ['a', 'b']);
  const horse = t.horse('b'), max = horse.max; assert.equal(horse.person, true);
  t.room.close('b'); t.run(3, ['a']); assert.equal(horse.human, false); assert.equal(horse.person, true); assert.equal(horse.max, max);
  t.join('b2', { token: 'token-b-0000', create: false }); assert.equal(t.room.horseOf(t.room.byCid('b2')), horse); assert.equal(horse.human, true);
  const p = new Predictor(t.last('b2', 'start')); assert.equal(p.race.horses[p.me].max, max); assert.equal(p.race.horses[p.me].person, true);
  assert.deepEqual(p.race.horses.map(h => h.max), t.room.race.horses.map(h => h.max));
});

test('a page older than the server is told to reload', () => {
  const t = setup(); t.join('a'); t.tell('old', { k: 'join', name: 'o', style: 'leader', token: 'token-old-0000' });
  assert.ok(t.last('old', 'lobby').riders.some(r => r.name === 'Reload the page')); assert.equal(t.room.members.length, 1);
  t.tell('older', { k: 'join', v: VERSION - 1 || 1, name: 'o', style: 'leader', token: 'token-old-0001' }); assert.equal(t.room.members.length, 1);
});

test('only a test server listens to the test message', () => {
  const t = setup(); t.join('a'); t.tell('a', { k: 'test', speed: 8, close: 1 }); assert.deepEqual(t.room.test, { speed: 1, close: 0 });
});

test('a test server can set up a photo for first, second or third, on any course', () => {
  for (const [k, course] of ['valley1200', 'valley1650', 'shatin1600', 'shatin1000'].entries()) for (const place of [1, 2, 3]) {
    const out = [], room = new Room({ send: (cid, m) => out.push([cid, structuredClone(m)]), rnd: seeded(17 + k + place), testing: true });
    let now = 100; const tell = (cid, m) => room.message(cid, JSON.stringify(m), now);
    for (const c of ['a', 'b']) tell(c, { k: 'join', v: VERSION, name: c, style: 'stalker', token: `token-${c}-0000`, create: c === 'a' });
    tell('a', { k: 'setup', game: 'single', course, mode: 'normal' }); tell('a', { k: 'test', speed: 1, close: place });
    for (const c of ['a', 'b']) tell(c, { k: 'ready', ready: true }); tell('a', { k: 'start' });
    for (let i = 0; room.running && i < 30 * 300; i++) { now += TICK; if (i % 15 === 0) for (const c of ['a', 'b']) tell(c, { k: 'ping', c: 1 }); room.tick(now); }
    const order = out.findLast(([c, m]) => c === 'a' && m.k === 'result')[1].order, roster = out.find(([c, m]) => c === 'a' && m.k === 'start')[1].roster;
    const photo = contested(order.map(o => ({ ...o, person: roster[o.i].human })));
    assert.equal(photo?.place, place, `${course} ${place}: ${order.slice(0, 5).map(o => o.time)}`);
    assert.equal([photo.first, photo.second].filter(i => roster[i].human).length, 2);
  }
});

test('every phone gets the same day or night, and a phone that says neither gets the usual one', () => {
  for (const [time, course, want] of [['day', 'valley1200', 'day'], ['night', 'shatin1600', 'night'], [undefined, 'shatin1600', 'day'], ['noon', 'valley1650', 'night']]) {
    const out = [], room = new Room({ send: (cid, m) => out.push([cid, structuredClone(m)]), rnd: seeded(5) }), tell = (cid, m) => room.message(cid, JSON.stringify(m), 100);
    for (const c of ['a', 'b']) tell(c, { k: 'join', v: VERSION, name: c, style: 'stalker', token: `token-${c}-0000`, create: c === 'a' });
    tell('a', { k: 'setup', game: 'single', course, time, mode: 'normal' }); assert.deepEqual(['a', 'b'].map(c => out.findLast(([q, m]) => q === c && m.k === 'lobby')[1].time), [want, want]);
    for (const c of ['a', 'b']) tell(c, { k: 'ready', ready: true }); tell('a', { k: 'start' }); assert.deepEqual(out.filter(([, m]) => m.k === 'start').map(([, m]) => m.time), [want, want]);
  }
});
