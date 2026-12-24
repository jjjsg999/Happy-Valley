// Four phones play a whole cup of three, at the real speed. Picks stay secret, the points match cup.js,
// every phone shows the same podium, and Another cup works.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, createRace, joinByCode, readyAll, drive, choose, pick, toPick, fast, atPodium, entries, errors } from './lib.mjs';
import { POINTS, standings } from '../../src/shared/cup.js';

const stop = await server(), b = await browser();
try {
  const names = ['Ann', 'Ben', 'Cat', 'Dee'], all = [], frames = new Map();
  for (const [i, n] of names.entries()) {
    const p = await phone(b, n, i === 3 ? { width: 844, height: 390, fast: 1 } : { fast: 1 });
    const got = []; frames.set(p, got); p.on('websocket', ws => ws.on('framereceived', f => { const m = JSON.parse(f.payload); if (m.k !== 's' && m.k !== 'pong') got.push(m); }));
    await p.reload(); await p.waitForSelector('#create'); all.push(p);
  }
  const [a, ben, cat, dee] = all, code = await createRace(a, 'Ann'); for (const [i, p] of [ben, cat, dee].entries()) await joinByCode(p, names[i + 1], code);
  await choose(a, { game: 3, mode: 'normal' });
  await until(dee, s => s.game === 3, 'the cup chosen'); assert.equal(await dee.locator('.styles').count(), 0, 'nobody chooses a style in the lobby');
  await (await readyAll(all)).click('#start');
  await Promise.all(all.map(p => onScreen(p, 'opening')));
  assert.equal(await a.locator('#programme .course').count(), 3); await Promise.all([shot(a, 'cup-opening'), shot(dee, 'cup-opening-landscape')]);
  for (const p of all) await toPick(p);

  const totals = new Map(), wants = [['closer', 'inside'], ['leader', 'outside'], ['stalker', 'middle'], ['leader', undefined]], ran = all.map(() => []);
  for (let race = 0; race < 3; race++) {
    await Promise.all(all.map(p => onScreen(p, 'pick', 60000)));
    const chosen = all.map((_, i) => ['leader', 'stalker', 'closer'][(race + i) % 3]); // any style, every race
    for (const [i, p] of all.slice(0, 3).entries()) await pick(p, chosen[i], wants[i][1]);
    await until(dee, s => s.cup.picked.length === 3, 'Dee to see that three have picked');
    // secrecy: nothing this phone has been sent says what anyone else picked
    const before = frames.get(dee).filter(m => m.k === 'cup' && m.phase === 'pick' && m.race === race);
    assert.ok(before.length && before.every(m => m.mine === null && m.riders.every(r => r.ran.length === race) && m.picked.every(Number.isInteger)), 'no pick reached another phone');
    assert.ok(!frames.get(dee).some(m => m.k === 'start' && m.cup.race === race), 'no reveal yet');
    assert.equal(await dee.locator('#friendsleft li').count(), 3); assert.equal(await dee.locator('#friendsleft .state', { hasText: 'picked' }).count(), 3);
    if (race === 1) { await shot(a, 'cup-pick'); await shot(dee, 'cup-pick-landscape'); }
    await pick(dee, chosen[3]);
    for (const list of await Promise.all(all.map(entries))) assert.deepEqual([list.rows, list.people, list.points], [10, 4, 4], 'each person’s points on the entry list'); if (!race) await shot(a, 'cup-reveal');
    // the computer's runners have one short line, as in the approved mock-up
    const shown = await state(a); all.forEach((p, i) => ran[i].push(chosen[i]));
    for (const [i, n] of names.entries()) assert.equal(shown.roster.find(q => q.human && q.name === n).style, chosen[i], `${n} rides what they picked`);
    await Promise.all(all.map(p => onScreen(p, 'race', 40000))); await Promise.all(all.map((p, i) => drive(p, [2, 3, 2, 1][i])));
    const results = await Promise.all(all.map(p => onScreen(p, 'result', 260000)));
    assert.equal(new Set(results.map(s => s.result.join())).size, 1, 'same result on all four');
    const order = results[0].order, times = race === 2 ? 2 : 1;
    order.forEach((o, k) => totals.set(o.id, (totals.get(o.id) || 0) + POINTS[k] * times));
    const tables = await Promise.all(all.map(p => onScreen(p, 'table', 30000)));
    for (const s of tables) {
      for (const r of s.cup.riders) assert.equal(r.points, totals.get(r.id), `race ${race + 1}: points match cup.js`);
      assert.deepEqual(s.cup.order, standings({ riders: s.cup.riders }).map(r => r.id), 'the order is the order cup.js gives');
    }
    assert.equal(await a.locator('#table li').count(), 10); assert.equal(await a.locator('#table li.rider').count(), 4);
    console.log(`  race ${race + 1}: ${tables[0].cup.order.slice(0, 3).map(id => `${id}=${totals.get(id)}`).join(' ')} lead the table`);
    await a.waitForTimeout(2200); await shot(a, `cup-table-${race + 1}`); await shot(dee, `cup-table-${race + 1}-landscape`);
    for (const p of all) await p.click('#nextrace');
  }
  await Promise.all(all.map(atPodium)); await a.waitForTimeout(1500); await shot(a, 'cup-podium'); await shot(dee, 'cup-podium-landscape');
  const podiums = await Promise.all(all.map(p => p.locator('#podiumtags .ptag').evaluateAll(l => l.map(e => e.querySelector('b').textContent).join('|'))));
  assert.equal(new Set(podiums).size, 1, `all four podiums are the same: ${podiums}`); assert.equal(podiums[0].split('|').length, 3);
  const info = (await state(a)).info; assert.ok(info.calls <= 160 && info.triangles <= 1.2e6, `podium budget ${JSON.stringify(info)}`);
  assert.deepEqual(await a.evaluate(() => window.__hv.arch()), { course: 'valley1650', time: 'night', final: true }, 'the ceremony is on the final’s course, under the Cup final arch');
  console.log('  podium on all four:', podiums[0], `(${info.calls} draw calls)`);
  await Promise.all(all.map(p => fast(p, 1)));
  await Promise.all(all.map(p => onScreen(p, 'final', 30000))); await shot(a, 'cup-final');
  const finals = await Promise.all(all.map(p => p.locator('#table li').evaluateAll(l => l.map(e => e.querySelector('.who').textContent + e.querySelector('.pts').textContent).join('|'))));
  assert.equal(new Set(finals).size, 1, 'the same full table');
  await ben.click('#another');
  const again = await Promise.all(all.map(p => onScreen(p, 'opening', 20000).catch(() => onScreen(p, 'pick'))));
  assert.ok(again.every(s => s.code === code && s.cup.race === 0 && s.cup.riders.every(r => r.points === 0)), 'another cup, from the start'); console.log('  Another cup: a new cup in the same room');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
