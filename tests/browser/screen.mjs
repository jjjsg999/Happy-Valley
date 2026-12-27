// The big screen: a computer that only watches. It opens a room, two phones join it, and it shows their race, the replay, the photo and the result;
// then a cup, up to the podium. The phones go quiet while it is there, and make their own sound again when it leaves.
import assert from 'node:assert/strict';
import { onward, server, browser, phone, state, until, onScreen, shot, joinByCode, readyAll, drive, choose, pick, toPick, sleep, errors } from './lib.mjs';

const stop = await server(), b = await browser();
const tv = p => p.evaluate(() => window.__hv.screen());
const see = async (p, fn, what, timeout = 90000) => { const end = Date.now() + timeout; let s; while (Date.now() < end) { s = await tv(p).catch(() => null); if (s && fn(s)) return s; await sleep(100); } assert.fail(`the big screen: timed out waiting for ${what}; last state ${JSON.stringify({ ...s, lobby: undefined, cup: undefined, horses: undefined })}`); };
const faster = (p, speed, close = 0) => p.evaluate(m => window.__hv.send(m), { k: 'test', speed, close });
const small = { width: 240, height: 420 };
try {
  // ---- a computer opens the room ----
  const pc = await phone(b, 'computer', { width: 1280, height: 720, touch: false }); await shot(pc, 'screen-home');
  await pc.click('#watch'); await shot(pc, 'screen-menu'); await pc.fill('#watchcode', 'OI1'); await pc.click('#watchgo'); assert.match(await pc.textContent('#note'), /four letters/);
  await pc.click('#watchnew'); const { code } = await see(pc, s => s.at === 'wait', 'the waiting room');
  assert.equal(await pc.locator('.field .open').count(), 4, 'four places, and the screen takes none'); assert.match(await pc.textContent('.join'), new RegExp(code));
  const qr = await pc.locator('.qr').boundingBox(); assert.ok(qr.width > 280 && Math.abs(qr.width - qr.height) < 2, `a QR code that can be scanned from a sofa: ${qr.width.toFixed(0)} dots`);

  // ---- two phones join, and the first is the host ----
  const ann = await phone(b, 'Ann', small), ben = await phone(b, 'Ben', { ...small, query: `?room=${code}&test=1` });
  assert.equal(await ann.locator('#watch').count(), 0, 'a phone is not offered to be a big screen');
  await onScreen(ben, 'lobby'); await ben.fill('#name', 'Ben'); await joinByCode(ann, 'Ann', code); await see(pc, s => s.lobby.riders.length === 2 && s.lobby.riders[0].name === 'Ben', 'both riders'); assert.ok((await tv(pc)).lobby.riders[0].host);
  assert.match(await ann.textContent('#screentip'), /big screen is on/); assert.ok((await state(ann)).sound.hushed, 'the phones go quiet'); await shot(pc, 'screen-wait');

  // ---- a race at its real speed, with a close finish ----
  await faster(ann, 1, 1); await (await readyAll([ann, ben])).click('#start');
  const { programs } = await see(pc, s => s.at === 'race' && s.shot === 'parade', 'the parade'); await shot(pc, 'screen-parade'); await see(pc, s => s.shot === 'off' || s.raceT > 0, 'the off');
  await Promise.all([drive(ann, 2), drive(ben, 2)]); await see(pc, s => s.raceT > 9, 'the field away'); await shot(pc, 'screen-race');
  const [s, a] = [await tv(pc), await state(ann)]; assert.ok(Math.abs(s.horses[a.index] - a.me.s) < 45, 'the screen and the phone show the same horse in about the same place'); // read one after the other, on a slow machine
  assert.ok(s.sound.played.bell + s.sound.played.hoof >= 1, 'the sound comes from the big screen'); // hooves count too: the bell is left out if this slow machine stalls for 1.5 s at the off
  assert.equal(a.sound.played.bell + a.sound.played.hoof, 0, 'and not from the phone');
  await pc.keyboard.press('v'); await see(pc, s => s.mode === 'split', 'the split screen'); assert.equal(await pc.locator('.cell .rank').count(), 2); await sleep(500); await shot(pc, 'screen-split'); await pc.keyboard.press('v');
  const line = await see(pc, s => s.shot === 'runin', 'the fixed camera at the finish'); assert.equal(line.programs, programs, 'nothing is prepared in mid-race, in either view'); await shot(pc, 'screen-finish');
  const end = await see(pc, s => s.seq === 'replay' || s.seq === 'photo', 'the replay'); assert.equal(end.photo.place, 1); await shot(pc, 'screen-replay'); await see(pc, s => s.seq === 'photo', 'the photo'); await sleep(2500); await shot(pc, 'screen-photo');
  await see(pc, s => s.seq === 'board', 'the result'); const order = await pc.locator('.board > div').evaluateAll(l => l.map(e => +e.dataset.i));
  const results = await Promise.all([ann, ben].map(p => onScreen(p, 'result', 60000))); for (const r of results) assert.deepEqual(r.result, order, 'the same result on the phones and the big screen'); await sleep(900); await shot(pc, 'screen-result'); console.log(`  one race: photo for 1st, ${end.photo.margin}; order ${order.join(' ')} everywhere`);
  await Promise.all([ann, ben].map(p => onward(p))); await see(pc, s => s.at === 'wait', 'the waiting room again');

  // ---- the computer is reloaded in the middle of a longer race ----
  const host1 = (await state(ann)).riders.find(r => r.host).name === 'Ann' ? ann : ben; await choose(host1, { course: 'valley1650' }); await faster(ann, 1); await (await readyAll([ann, ben])).click('#start');
  await see(pc, s => s.raceT > 6, 'the field away'); await pc.reload(); const back = await see(pc, s => s.at === 'race' && s.shot, 'the race again after a reload'); assert.ok(back.late, 'it came back in mid-race'); await shot(pc, 'screen-late');
  assert.ok((await state(ben)).riders.every(r => !r.away && r.racing) || (await state(ben)).result, 'no rider lost a horse'); await see(pc, s => s.seq === 'board', 'the result', 200000); const later = await onScreen(ann, 'result', 60000); assert.deepEqual((await tv(pc)).result, later.result); console.log(`  reloaded in mid-race: back at ${back.raceT.toFixed(0)} s, and the same result`);
  await Promise.all([ann, ben].map(p => onward(p))); await see(pc, s => s.at === 'wait', 'the waiting room');

  // ---- a cup, quicker ----
  const host = (await state(ann)).riders.find(r => r.host).name === 'Ann' ? ann : ben; await choose(host, { game: 3 }); await faster(ann, 6); await (await readyAll([ann, ben])).click('#start');
  for (let race = 0; race < 3; race++) {
    await see(pc, s => s.at === 'pick' && s.cup.race === race, `the pick for race ${race + 1}`); if (!race) for (const p of [ann, ben]) { await onScreen(p, 'opening').catch(() => {}); await toPick(p); }
    await onScreen(ann, 'pick'); await pick(ann, 'leader'); await see(pc, s => s.cup.picked.length === 1, 'one pick'); assert.doesNotMatch(await pc.textContent('.side .field'), /Leader|領放/, 'the pick stays secret'); if (race === 1) await shot(pc, 'screen-pick'); await onScreen(ben, 'pick'); await pick(ben, 'closer');
    const r = await see(pc, s => s.at === 'race', 'the race'); assert.equal(r.final, race === 2); await see(pc, s => s.at === 'table', 'the standings', 200000);
    const t = await until(ann, s => s.screen === 'table', 'the standings on the phone', 90000); assert.deepEqual(await pc.locator('.table li').evaluateAll(l => l.map(e => e.dataset.id)), t.cup.order.map(String), 'the same standings'); if (race === 1) { await sleep(3500); await shot(pc, 'screen-table'); }
    for (const p of [ann, ben]) { await onScreen(p, 'table', 60000); await p.click('#nextrace'); }
  }
  await see(pc, s => s.at === 'podium', 'the podium'); await sleep(9500); await shot(pc, 'screen-podium'); assert.equal(await pc.locator('.tags > div').count(), 3); await see(pc, s => s.at === 'final', 'the last standings'); assert.equal(await pc.locator('.table li').count(), 10);
  console.log('  a cup of three: picks stay secret, the same standings after every race, podium and last table');

  // ---- the computer leaves ----
  await pc.mouse.move(400, 300); await pc.click('#tv-leave'); await pc.waitForSelector('#create', { timeout: 60000 }); await until(ann, s => !s.sound.hushed, 'the phone to make its own sound again');
  await pc.click('#watch'); await pc.fill('#watchcode', 'zzzz'); await pc.click('#watchgo'); await pc.waitForSelector('#create', { timeout: 60000 }); assert.match(await pc.textContent('#note'), /no race with that code/); console.log('  leaving gives the phones their sound back; an unknown code is explained');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
