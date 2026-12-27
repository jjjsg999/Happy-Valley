// Ride alone: a cup of five in random order, played with no connection. The page's own clock is run faster from outside.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, choose, pick, toPick, drive, fast, atPodium, errors } from './lib.mjs';

const stop = await server(), b = await browser();
try {
  const p = await phone(b, 'Solo', { fast: 1 });
  await p.context().setOffline(true);
  await p.click('#alone'); await onScreen(p, 'lobby'); await choose(p, { game: 5 }); await p.click('#orders [data-v="random"]'); await p.waitForSelector('#choices[data-random=true]'); await shot(p, 'alone-lobby');
  await p.click('#start'); await onScreen(p, 'opening'); assert.equal(await p.locator('#programme .course').count(), 5); await toPick(p);
  const plan = ['leader', 'leader', 'closer', 'closer', 'stalker'], courses = []; let drawn;
  for (let race = 0; race < 5; race++) {
    await onScreen(p, 'pick', 60000); drawn ||= (await state(p)).cup.courses;
    await pick(p, plan[race]); await onScreen(p, 'countdown', 60000);
    const s = await state(p); courses.push(s.course);
    await fast(p, 6); await onScreen(p, 'race', 60000); await drive(p, 2);
    await until(p, s => s.screen === 'table', 'the table', 280000); await fast(p, 1);
    await p.click('#nextrace'); console.log(`  race ${race + 1} on ${s.course}, riding a ${plan[race]}: ${(await state(p)).cup.riders.find(r => r.person).points} points so far`);
  }
  assert.deepEqual(courses, drawn, 'raced in the order drawn'); assert.equal(new Set(courses.slice(0, 4)).size, 4, 'all four before any repeats'); assert.notEqual(courses[4], courses[3]);
  await atPodium(p); await p.waitForTimeout(500); await shot(p, 'alone-podium'); await fast(p, 1);
  const end = await onScreen(p, 'final', 30000); assert.equal(end.cup.riders.find(r => r.person).ran.length, 5);
  assert.equal(end.career.total.n, 0, 'alone against the computer nothing counts for the career');
  await shot(p, 'alone-final'); await p.click('#another'); await until(p, s => s.cup?.race === 0 && ['opening', 'pick'].includes(s.screen), 'another cup');
  console.log('  a cup of five alone, with no connection, and another one started');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
