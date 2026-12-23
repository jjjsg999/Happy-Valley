// Things going wrong: one test for each.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, createRace, joinByCode, readyAll, drive, errors, sleep, URL_ } from './lib.mjs';

const small = { width: 360, height: 640 }, pass = t => console.log('  ok:', t);
const stop = await server(), b = await browser();
try {
  const a = await phone(b, 'Ann', small), code = await createRace(a, 'Ann');
  // host leaves in the lobby
  const ben = await phone(b, 'Ben', small); await joinByCode(ben, 'Ben', code);
  const cat = await phone(b, 'Cat', small); await joinByCode(cat, '<img src=x>', code);
  assert.equal(await ben.locator('#riders img').count(), 0); assert.ok((await ben.locator('#riders').textContent()).includes('<img src=x>')); pass('a name is shown as text, never as HTML');
  await a.click('#back'); await onScreen(a, 'home');
  await until(ben, s => s.riders.length === 2 && s.riders.find(r => r.id === s.you).host, 'Ben to be host');
  assert.equal(await ben.locator('#start').count(), 1); pass('the host leaves and the next rider becomes host');

  // a fifth person is refused
  const more = [];
  for (const n of ['Dee', 'Eve']) { const p = await phone(b, n, small); await joinByCode(p, n, code); more.push(p); }
  const fifth = await phone(b, 'Fay', small); await fifth.fill('#name', 'Fay'); await fifth.click('#join'); await fifth.fill('#code', code); await fifth.click('#joingo');
  await fifth.waitForFunction(() => document.querySelector('#note').textContent.includes('full'), null, { timeout: 20000 });
  assert.equal((await state(fifth)).screen, 'home'); assert.equal((await state(ben)).riders.length, 4); pass('a fifth person is told the race is full');
  await shot(fifth, 'trouble-full');
  for (const p of [cat, ...more]) { await p.click('#back'); await onScreen(p, 'home'); }
  await until(ben, s => s.riders.length === 1, 'Ben alone');

  // two people open a shared link to an empty room at the same moment
  const twins = await Promise.all(['Kit', 'Lee'].map(n => phone(b, n, { ...small, query: '?room=ZZQQ&test=1' })));
  await Promise.all(twins.map(p => until(p, s => s.screen === 'lobby' && s.riders?.length === 2 && s.code === 'ZZQQ', 'both in the one room')));
  for (const p of twins) await p.context().close(); pass('two people opening the same link together share one room');

  // bad input straight down a socket
  await fifth.evaluate(code => new Promise(done => { const w = new WebSocket(`ws://${location.host}/ws/${code}`); w.onopen = () => { for (const m of ['{', 'null', 'x'.repeat(5000), '{"k":"start"}', '{"k":"in","effort":99}', JSON.stringify({ k: 'join' })]) w.send(m); for (let i = 0; i < 500; i++) w.send('{"k":"ping","c":1}'); setTimeout(() => { w.close(); done(); }, 300); }; }), code);
  assert.equal((await state(ben)).riders.length, 1); pass('malformed, oversized and too frequent messages are ignored');

  // drop and return in mid-race, and a late arrival
  const gus = await phone(b, 'Gus', small); await joinByCode(gus, 'Gus', code);
  await readyAll([ben, gus]); await ben.click('#start');
  await Promise.all([ben, gus].map(p => onScreen(p, 'race', 40000))); await drive(ben, 2); await drive(gus, 2);
  const before = await until(gus, s => s.me.s > 60, 'the race under way', 60000);

  const late = await phone(b, 'Hal', small); await joinByCode(late, 'Hal', code);
  assert.equal(await late.locator('#running').count(), 1); assert.equal((await state(late)).screen, 'lobby'); assert.equal(await late.locator('#start, #ready').count(), 0);
  await shot(late, 'trouble-late'); pass('a late arrival waits and sees that a race is running');

  const gusId = before.you, away = s => s.riders.find(r => r.id === gusId)?.away;
  await gus.evaluate(() => window.__hv.cut()); const cutAt = Date.now();
  await until(ben, away, 'Ben to see Gus away', 15000); console.log(`  (marked away ${(Date.now() - cutAt) / 1000}s after the line was cut, as seen by another phone)`);
  await sleep(2000); const mid = (await state(ben)).raceT;
  await gus.evaluate(() => window.__hv.restore());
  await until(ben, s => !away(s), 'Gus back'); const after = await until(gus, s => s.screen === 'race' && s.raceT > mid, 'Gus racing again');
  assert.equal(after.index, before.index); assert.ok(after.me.s > before.me.s + 30, 'the AI kept the horse running'); pass('a phone that drops is ridden for and regains its horse');

  await gus.reload(); await gus.waitForFunction(() => window.__hv?.state().screen === 'race', null, { timeout: 60000 });
  assert.equal((await state(gus)).index, before.index); pass('reloading the page mid-race returns to the same horse');

  await gus.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await until(ben, away, 'Gus away when hidden', 15000);
  await gus.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await until(ben, s => !away(s), 'Gus back after being hidden'); pass('switching app hands the horse to the AI, and coming back returns it');

  await Promise.all([ben, gus].map(p => onScreen(p, 'result', 150000)));
  await until(late, s => s.racing === false, 'the race to end for the late arrival');
  assert.equal(await late.locator('#ready').count(), 1); pass('the late arrival can join the next race');

  // everyone leaves: the room forgets
  await ben.click('#back'); await gus.click('#back'); await late.click('#back'); await sleep(500);
  await joinCodeFails(fifth, code); pass('when everyone has left the code is forgotten');

  // the server cannot be reached
  const off = await phone(b, 'Ivy', { ...small, expect: [/WebSocket/] });
  await off.routeWebSocket(/\/ws\//, ws => ws.close()); await off.reload(); await off.waitForSelector('#create');
  await off.click('#create'); await off.waitForFunction(() => document.querySelector('#note').textContent.includes('Cannot reach'), null, { timeout: 30000 });
  await shot(off, 'trouble-unreachable');
  await off.context().setOffline(true);
  await off.click('#alone'); await off.click('#start'); await onScreen(off, 'race', 40000); await drive(off, 2);
  await until(off, s => s.me.s > 40, 'the solo race with no connection', 60000); pass('server unreachable: says so plainly, and Ride alone works with no connection');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }

async function joinCodeFails(p, code) {
  await p.reload(); await p.waitForSelector('#create'); await p.click('#join'); await p.fill('#code', code); await p.click('#joingo');
  await p.waitForFunction(() => document.querySelector('#note').textContent.includes('no race'), null, { timeout: 20000 });
}
