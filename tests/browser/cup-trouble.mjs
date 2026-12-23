// Things going wrong in a cup: a drop while picking, a drop between races, the host leaving, a late arrival.
// The races are run faster, which only a test server allows.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, createRace, joinByCode, readyAll, choose, pick, errors, sleep } from './lib.mjs';

const small = { width: 360, height: 640 }, pass = t => console.log('  ok:', t);
const stop = await server(), b = await browser();
try {
  const [a, ben, cat] = [await phone(b, 'Ann', small), await phone(b, 'Ben', small), await phone(b, 'Cat', small)];
  const code = await createRace(a, 'Ann'); await joinByCode(ben, 'Ben', code); await joinByCode(cat, 'Cat', code);
  await a.evaluate(() => window.__hv.send({ k: 'test', speed: 6 }));
  await choose(a, { game: 3 }); await (await readyAll([a, ben, cat])).click('#start');
  await Promise.all([a, ben, cat].map(p => onScreen(p, 'opening'))); for (const p of [a, ben, cat]) await p.click('#topick');
  const benId = (await state(ben)).cup.you, rider = (s, id) => s.cup?.riders.find(r => r.id === id);

  // one phone drops while picking
  await ben.evaluate(() => window.__hv.cut());
  await until(a, s => rider(s, benId)?.away, 'Ben to be away'); await pick(a); await pick(cat);
  await Promise.all([a, cat].map(p => onScreen(p, 'countdown'))); assert.ok((await state(a)).roster.some(q => q.name === 'Ben' && q.human), 'Ben has a horse');
  await ben.evaluate(() => window.__hv.restore());
  await until(ben, s => s.screen === 'race' || s.screen === 'countdown', 'Ben back in the race'); pass('a drop while picking: a horse is picked for them, and they are back on it');
  await Promise.all([a, ben, cat].map(p => onScreen(p, 'table', 90000)));
  const points = rider(await state(a), benId).points;

  // another drops between races, and comes back to the next pick
  const catId = (await state(cat)).cup.you;
  await cat.evaluate(() => window.__hv.cut()); await until(a, s => rider(s, catId)?.away, 'Cat to be away');
  await a.click('#nextrace'); await ben.click('#nextrace');
  await Promise.all([a, ben].map(p => onScreen(p, 'pick')));
  await cat.evaluate(() => window.__hv.restore()); const back = await until(cat, s => s.screen === 'pick', 'Cat back at the pick');
  assert.equal(back.cup.race, 1); assert.equal(rider(back, benId).points, points); assert.equal(await cat.locator('.horses button[disabled]').count(), 1, 'the horse already run is gone');
  pass('a drop between races: they keep their points and horses and land on the pick');

  // the host leaves, a late arrival waits
  await a.click('#back'); await onScreen(a, 'home');
  await until(ben, s => s.riders.find(r => r.host)?.id === benId && rider(s, 1)?.gone, 'Ben to be host'); pass('the host leaves: the cup goes on and the next rider is host');
  const late = await phone(b, 'Hal', small); await joinByCode(late, 'Hal', code);
  assert.match(await late.locator('#running').textContent(), /race 2 of 3/); assert.equal(await late.locator('#ready, #start').count(), 0); await shot(late, 'cup-late'); pass('a late arrival waits and sees which race is running');
  await pick(ben); await pick(cat);
  await Promise.all([ben, cat].map(p => onScreen(p, 'race', 40000))); assert.ok((await state(ben)).roster.some(q => q.name === 'Ann' && q.human), 'Ann’s place is ridden on, under the same name');
  await ben.reload(); await ben.waitForFunction(() => ['race', 'result', 'table'].includes(window.__hv?.state().screen), null, { timeout: 60000 }); pass('a reload in mid-cup returns to the right screen');
  await Promise.all([ben, cat].map(p => onScreen(p, 'table', 90000)));
  for (const p of [ben, cat]) await p.click('#nextrace');
  await Promise.all([ben, cat].map(p => onScreen(p, 'pick'))); await pick(ben); await pick(cat);
  await Promise.all([ben, cat].map(p => onScreen(p, 'table', 120000))); assert.equal(await late.locator('#running').count(), 1);
  for (const p of [ben, cat]) await p.click('#nextrace');
  await Promise.all([ben, cat].map(p => onScreen(p, 'podium', 30000))); await ben.locator('#stage').click({ position: { x: 20, y: 20 } }).catch(() => {}); await sleep(1500); await ben.locator('#stage').click({ position: { x: 20, y: 20 } }).catch(() => {});
  await onScreen(ben, 'final', 30000); assert.equal(await ben.locator('#table li').count(), 10); pass('a tap moves on from the podium');
  await ben.click('#tolobby'); await Promise.all([ben, cat, late].map(p => until(p, s => s.screen === 'lobby' && !s.racing, 'the lobby')));
  assert.equal((await state(late)).riders.length, 3); pass('back to the lobby, with the late arrival in the next one');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
