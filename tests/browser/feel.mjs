// Sounds, the sound switch, the Heart you can see, and the photo finish on two phones.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, createRace, joinByCode, readyAll, drive, fast, errors, sleep } from './lib.mjs';

const stop = await server(), b = await browser();
try {
  const p = await phone(b, 'Feel', { fast: 1 });
  for (const [name, level] of [['hoof', 1], ['bell'], ['clang'], ['crack'], ['crowd', 0.75]]) {
    const peak = await p.evaluate(([n, l]) => window.__hv.renderPeak(n, l), [name, level]);
    console.log(`  ${name}: loudest sample ${peak.toFixed(3)}`); assert.ok(peak > 0.02, `${name} is silent`); assert.ok(peak < 1, `${name} clips`);
  }
  // the switch, on the home screen, remembered
  assert.equal((await state(p)).sound.on, true); await p.click('#sound'); assert.equal((await state(p)).sound.on, false); assert.match(await p.locator('#sound').textContent(), /off/);
  await p.reload(); await p.waitForSelector('#sound'); assert.equal((await state(p)).sound.on, false, 'remembered'); await p.click('#sound');

  // a race: sounds play after the first tap, stop when hidden, and Heart shows
  await p.click('#alone'); await p.click('#start'); await onScreen(p, 'race', 60000); await drive(p, 1); // settled in the pack, where a Stalker is happy
  await until(p, s => s.sound.context === 'running' && s.sound.played.bell === 1 && s.sound.played.clang === 1 && s.sound.played.hoof > 3, 'the bell, the clang and hooves', 60000);
  await p.click('#snd'); assert.equal((await state(p)).sound.on, false); const quiet = (await state(p)).sound.played.hoof; await sleep(800); assert.equal((await state(p)).sound.played.hoof, quiet, 'silent when off'); await p.click('#snd');
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await until(p, s => s.sound.context === 'suspended', 'sound to stop when the page is hidden');
  await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await until(p, s => s.sound.context === 'running', 'sound again');
  const bar = () => p.evaluate(() => ({ cls: document.querySelector('#heartbar').className, streaks: +document.querySelector('#streaks').style.opacity, banner: document.querySelector('#banner').textContent }));
  await fast(p, 3); let glow = false, near = false;
  await until(p, s => { if (s.me.happy) glow = true; if (s.me.near) near = true; return s.me.happy || s.me.near; }, 'a happy horse', 90000);
  await fast(p, 0.05); await sleep(1200); const s = await state(p), h = await bar();
  if (s.me.happy) assert.match(h.cls, /happy/, 'the bar glows while happy'); else if (s.me.near) assert.match(h.cls, /near/, 'more gently when nearly happy');
  await shot(p, 'feel-heart-happy'); await fast(p, 3);
  await until(p, q => q.me.s > 600, 'near the sprint point', 90000); await fast(p, 1);
  await until(p, q => q.me.s > 655, 'the sprint point', 90000); const at = await bar(); assert.match(at.banner, /(Big Heart!|Some Heart|Little Heart)/, 'the banner names the kick'); await shot(p, 'feel-sprint-banner');
  await drive(p, 3); await until(p, q => q.me.effort === 3, 'Drive'); await sleep(900);
  const burn = await state(p); if (burn.me.heart > 0) { const v = await bar(); assert.ok(v.streaks > 0.2 && /burn/.test(v.cls), `streaks while Heart burns: ${JSON.stringify(v)}`); await shot(p, 'feel-heart-burning'); }
  await p.click('#wh'); await until(p, q => q.sound.played.crack === 1, 'the whip crack'); await fast(p, 3);
  await until(p, q => q.me.heart <= 0 || q.me.done, 'Heart to run out', 90000); await sleep(900);
  if (!(await state(p)).me.done) { assert.equal((await bar()).streaks, 0, 'no streaks with an empty Heart'); await shot(p, 'feel-heart-empty'); }
  assert.ok((await state(p)).sound.crowd > 0.1, 'the crowd swells');
  await p.context().close();

  // a close finish forced by a test server, seen on two phones
  const a = await phone(b, 'Ann', { fast: 1 }), ben = await phone(b, 'Ben', { width: 844, height: 390 }), two = [a, ben];
  const code = await createRace(a, 'Ann'); await joinByCode(ben, 'Ben', code);
  await a.evaluate(() => window.__hv.send({ k: 'test', speed: 4, close: true }));
  await (await readyAll(two)).click('#start'); await Promise.all(two.map(q => onScreen(q, 'race', 40000))); await drive(a, 2); await drive(ben, 2);
  const seen = await Promise.all(two.map(q => until(q, s => s.screen === 'photo' && s.photo?.horses, 'the photo finish', 150000)));
  assert.equal((await a.locator('#photoword').textContent()), 'Photo finish');
  const [first, second] = seen[0].photo.pair;
  // tap to skip on one phone; watch the other to the freeze
  await a.locator('#stage').click({ position: { x: 30, y: 200 } }); await onScreen(a, 'result', 5000);
  const frozen = await until(ben, s => s.screen !== 'photo' || s.photo.frozen, 'the freeze', 20000);
  const len = 1000;
  if (frozen.screen === 'photo') {
    assert.match(await ben.locator('#photomargin').textContent(), /by a (nose|short head|head|neck)/); await shot(ben, 'photo-finish-landscape');
    const inPicture = frozen.photo.horses.map((h, i) => ({ i, s: h.s })).sort((x, y) => y.s - x.s).map(o => o.i);
    assert.deepEqual(inPicture, frozen.result, 'the horses are in the order of the result');
    assert.ok(Math.abs(frozen.photo.horses[first].s + 1.8 - len) < 0.05, 'the nose of the one ahead is on the line');
  }
  const ends = await Promise.all(two.map(q => onScreen(q, 'result', 20000)));
  assert.equal(ends[0].result.join(), ends[1].result.join(), 'same order on both, and as in the photo'); assert.equal(ends[0].result.indexOf(first) + 1, ends[0].result.indexOf(second), 'the pair finished one behind the other');
  await a.click('#again'); await Promise.all(two.map(q => onScreen(q, 'lobby')));
  // once more, to take the picture in portrait
  await (await readyAll(two)).click('#start'); await Promise.all(two.map(q => onScreen(q, 'race', 40000))); await drive(a, 2); await drive(ben, 2);
  // the freeze is short and a screenshot here is slow, so the test stops this phone's clock on it
  await a.waitForFunction(() => { const s = window.__hv.state(); if (s.screen !== 'photo' || !s.photo?.frozen) return false; window.__fast = 0; return true; }, null, { polling: 50, timeout: 150000 }); await shot(a, 'photo-finish-portrait'); await fast(a, 1);
  console.log('  photo finish on two phones: same order as the result, a tap skips it');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
