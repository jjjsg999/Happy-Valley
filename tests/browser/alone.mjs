// Ride alone: a cup of five with a tired horse, played with no connection. The page's own clock is run faster from outside.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, choose, pick, drive, fast, errors } from './lib.mjs';

const stop = await server(), b = await browser();
try {
  const p = await phone(b, 'Solo', { fast: 1 });
  await p.context().setOffline(true);
  await p.click('#alone'); await onScreen(p, 'lobby'); await choose(p, { game: 5 }); await shot(p, 'alone-lobby');
  await p.click('#start'); await onScreen(p, 'opening'); assert.equal(await p.locator('#programme .course').count(), 5); await p.click('#topick');
  const plan = ['leader', 'leader', 'closer', 'closer', 'stalker'], courses = [];
  for (let race = 0; race < 5; race++) {
    await onScreen(p, 'pick', 60000);
    if (race === 1) { assert.match(await p.locator('.horses [data-k=leader]').textContent(), /Tired/); await shot(p, 'alone-pick-tired'); }
    if (race === 2) { assert.ok(await p.locator('.horses [data-k=leader]').isDisabled(), 'run twice'); assert.match(await p.locator('.horses [data-k=leader]').textContent(), /Already run/); }
    await pick(p, plan[race]); await onScreen(p, 'countdown', 60000);
    const s = await state(p); courses.push(s.course); assert.equal(s.me.tired, race === 1 || race === 3, `race ${race + 1}: tired`);
    await fast(p, 6); await onScreen(p, 'race', 60000); await drive(p, 2);
    await until(p, s => s.screen === 'table', 'the table', 280000); await fast(p, 1);
    await p.click('#nextrace'); console.log(`  race ${race + 1} on ${s.course}${s.me.tired ? ', on a tired horse' : ''}: ${(await state(p)).cup.riders.find(r => r.person).points} points so far`);
  }
  assert.deepEqual(courses, ['classic', 'dash', 'hill', 'long', 'classic']);
  await onScreen(p, 'podium'); await p.waitForTimeout(8500); await shot(p, 'alone-podium');
  const end = await onScreen(p, 'final', 30000); assert.equal(end.cup.riders.find(r => r.person).ran.length, 5);
  await shot(p, 'alone-final'); await p.click('#another'); await until(p, s => s.cup?.race === 0 && ['opening', 'pick'].includes(s.screen), 'another cup');
  console.log('  a cup of five alone, with no connection, and another one started');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
