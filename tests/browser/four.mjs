// Four phones: create, join by code and by link, choose styles, ready, race, the same result on all four, race again.
// The host chooses the course and
// Normal for the first race and Expert for the second; every phone and the room use what the host chose. Also takes the screenshots of every screen with four phones in one room.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, createRace, joinByCode, readyAll, drive, choose, errors } from './lib.mjs';

const stop = await server(), b = await browser();
try {
  const a = await phone(b, 'Ann');
  await shot(a, 'home');
  const code = await createRace(a, 'Ann'); assert.match(code, /^[A-HJ-NP-Z]{4}$/);
  const ben = await phone(b, 'Ben'); await joinByCode(ben, 'Ben', code);
  const cat = await phone(b, 'Cat', { query: `?room=${code}&test=1` }); await onScreen(cat, 'lobby'); // the shared link goes straight to the lobby
  const dee = await phone(b, 'Dee', { width: 844, height: 390, query: `?room=${code.toLowerCase()}&test=1` }); await onScreen(dee, 'lobby');
  await cat.fill('#name', 'Cat'); await dee.fill('#name', 'Dee'); // asked in the lobby, because they came by link
  const all = [a, ben, cat, dee];
  await until(a, s => s.riders.length === 4, 'four riders');
  await until(a, s => s.riders.map(r => r.name).join() === 'Ann,Ben,Cat,Dee', 'four names');
  assert.ok(!/\b(false|true|null|undefined)\b/.test(await a.locator('#panel').textContent()), 'no stray values on screen');
  assert.equal(await a.locator('#panel .qr svg').count(), 1, 'QR code');
  assert.equal(await a.locator('#copy').count(), 1, 'copy link button');
  for (const [p, k] of [[a, 'leader'], [ben, 'closer'], [cat, 'stalker'], [dee, 'leader']]) await p.click(`[data-k="${k}"]`);
  await until(a, s => s.riders.map(r => r.style).join() === 'leader,closer,stalker,leader', 'the chosen styles');
  assert.equal(await ben.locator('#start').count(), 0, 'only the host has Start');
  assert.ok(await a.locator('#start').isDisabled(), 'host waits for ready');
  await choose(a, { course: 'valley1200', mode: 'normal' });
  for (const p of all) await until(p, s => s.lobbyCourse === 'valley1200' && s.lobbyMode === 'normal', 'the choice on every phone');
  assert.equal(await ben.locator('#courses, #modes').count(), 0, 'only the host chooses'); assert.ok((await ben.locator('#modeline').textContent()).includes('helps you'));
  await readyAll(all);
  await shot(a, 'lobby'); await shot(dee, 'lobby-landscape');
  await a.click('#start');
  await Promise.all(all.map(p => onScreen(p, 'countdown')));
  assert.equal(await ben.locator('#entries li').count(), 10); assert.equal(await ben.locator('#entries li.rider').count(), 4);
  assert.ok((await ben.locator('#modeline').textContent()).includes('Normal'), 'the mode is on the entry list');
  for (const p of all) { const s = await state(p); assert.deepEqual([s.course, s.mode, s.lobbyMode], ['valley1200', 'normal', 'normal']); }
  assert.equal(await a.locator('#job').count(), 1, 'the coach says this style’s job');
  await shot(a, 'countdown'); await shot(dee, 'countdown-landscape');
  await Promise.all(all.map(p => onScreen(p, 'race', 30000)));
  await shot(cat, 'count-321');
  await Promise.all(all.map((p, i) => drive(p, [3, 1, 2, 2][i])));
  await until(a, s => s.me.s > 470, 'the bend', 120000);
  // no name tag may hide another or sit under the speech bubble
  for (const p of all) {
    const clash = await p.evaluate(() => { const r = [...document.querySelectorAll('#tags b, #bubble')].filter(e => e.offsetParent && e.style.display !== 'none').map(e => [e.textContent, e.getBoundingClientRect()]), out = [];
      r.forEach(([n, a], i) => r.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(n + ' / ' + m); })); return out; });
    assert.deepEqual(clash, [], `${p.label}: overlapping labels`);
  }
  await shot(cat, 'race-portrait'); await shot(dee, 'race-landscape');
  assert.equal(await a.locator('#friends li').count(), 3); assert.equal(await a.locator('#tags b').count(), 3); assert.equal(await a.locator('#radar i.me').count(), 1); assert.equal(await a.locator('#radar i.friend').count(), 3);
  for (const p of all) await p.keyboard.press('ArrowUp');
  await until(a, s => s.me.s > 920, 'the home straight', 120000);
  await shot(a, 'straight-portrait'); await shot(dee, 'straight-landscape');
  const results = await Promise.all(all.map(p => onScreen(p, 'result', 150000)));
  const orders = results.map(s => s.result.join(' ')); console.log('finishing order on each phone:', orders);
  assert.equal(new Set(orders).size, 1, 'same result on all four');
  const lists = await Promise.all(all.map(p => p.locator('#order li').evaluateAll(l => l.map(e => e.querySelector('.who').textContent + ' ' + e.querySelector('.tail').textContent).join('|'))));
  assert.equal(new Set(lists).size, 1, 'same names and times shown'); assert.equal(new Set(results.map(s => s.index)).size, 4, 'four different horses');
  for (const p of all) assert.equal(await p.locator('#report li').count(), 3, 'three lines from the coach, private to each phone');
  await shot(a, 'result'); await shot(dee, 'result-landscape');
  // race again: everyone returns to the lobby with the same code
  await ben.click('#again');
  const back = await Promise.all(all.map(p => onScreen(p, 'lobby')));
  assert.ok(back.every(s => s.code === code)); assert.equal(back[0].riders.length, 4);
  const host = await readyAll(all);
  await choose(host, { course: 'shatin1600', mode: 'expert' });
  await host.click('#start');
  await Promise.all(all.map(p => onScreen(p, 'countdown')));
  for (const p of all) { const s = await state(p); assert.deepEqual([s.course, s.mode, s.lobbyMode], ['shatin1600', 'expert', 'expert']); }
  assert.equal(await a.locator('#job').count(), 0, 'no coaching in Expert');
  await Promise.all(all.map(p => onScreen(p, 'race', 30000))); await Promise.all(all.map(p => drive(p, 2)));
  const second = await Promise.all(all.map(p => onScreen(p, 'result', 200000)));
  for (const p of all) assert.equal(await p.locator('#report').count(), 0, 'no report in Expert');
  assert.equal(new Set(second.map(s => s.result.join())).size, 1, 'same result in Expert');
  console.log('second race, in Expert at Sha Tin, with the same code', code);
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
