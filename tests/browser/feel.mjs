// Sounds, the sound switch, the Heart you can see, the coach on and off, and the replay and photo on two phones.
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
  await p.click('#alone'); await p.click('#start'); await onScreen(p, 'countdown', 60000); assert.match(await p.locator('#job').textContent(), /3rd to 5th/, 'the coach gives the job'); await onScreen(p, 'race', 60000); await drive(p, 1); await until(p, s => s.sound.played.clang === 1, 'the off', 60000); await fast(p, 0.25); // settled in the pack, where a Stalker is happy. The clock is slowed whenever this test looks around, so that a slow machine does not miss the race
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
  await until(p, q => q.me.s > 830, 'near the sprint point', 90000); await fast(p, 1);
  await until(p, q => q.me.s > 890, 'the sprint point', 90000); await fast(p, 0.1); const at = await bar(); assert.match(at.banner, /(Big Heart!|Heart ready!|Let’s go!)/, 'the banner names the kick'); await shot(p, 'feel-sprint-banner');
  await drive(p, 3); await until(p, q => q.me.effort === 3, 'Drive'); await fast(p, 1); await sleep(900); await fast(p, 0.1);
  const burn = await state(p); if (burn.me.heart > 0) { const v = await bar(); assert.ok(v.streaks > 0.2 && /burn/.test(v.cls), `streaks while Heart burns: ${JSON.stringify(v)}`); await shot(p, 'feel-heart-burning'); }
  await p.click('#wh'); await until(p, q => q.sound.played.crack === 1, 'the whip crack'); await fast(p, 3); // back to a quick finish
  await until(p, q => q.me.heart <= 0 || q.me.done, 'Heart to run out', 90000); await sleep(900);
  if (!(await state(p)).me.done) { assert.equal((await bar()).streaks, 0, 'no streaks with an empty Heart'); await shot(p, 'feel-heart-empty'); }
  assert.ok((await state(p)).sound.crowd > 0.1, 'the crowd swells');
  await onScreen(p, 'result', 150000); assert.equal(await p.locator('#report li').count(), 3, 'three lines from the coach'); await shot(p, 'feel-report');
  // Expert: no job, no coaching lines, no report: only the five things a horse says
  await p.click('#again'); await onScreen(p, 'lobby'); await p.click('#modes [data-v="expert"]'); await p.click('#start'); await onScreen(p, 'countdown', 60000); assert.equal(await p.locator('#job').count(), 0);
  await fast(p, 3); await onScreen(p, 'race', 60000); await drive(p, 2);
  const five = ['', 'Let me go!', 'Flying!', 'Hold on…', 'Boxed in!', 'Happy here'], said = new Set();
  await until(p, q => { if (q.screen === 'race') { said.add(q.bubble); assert.equal(q.coaching, false); } return q.screen !== 'race'; }, 'the finish', 200000);
  assert.deepEqual([...said].filter(t => !five.includes(t)), [], 'Expert says only the five'); await onScreen(p, 'result', 90000); assert.equal(await p.locator('#report').count(), 0);
  console.log('  coach on in Normal, off in Expert');
  await p.context().close();

  // close finishes for 1st, 2nd and 3rd, forced by a test server, seen on two phones
  const a = await phone(b, 'Ann', { fast: 1 }), ben = await phone(b, 'Ben', { width: 844, height: 390, fast: 1 }), two = [a, ben];
  // every snapshot Ben's phone is sent, with when it arrived: the race clock against the wall clock
  const snapshots = []; ben.on('websocket', ws => ws.on('framereceived', f => { if (String(f.payload).startsWith('{"k":"s"')) snapshots.push([Date.now(), JSON.parse(f.payload).t]); }));
  const code = await createRace(a, 'Ann'); await joinByCode(ben, 'Ben', code);
  const noWire = async (q, where) => assert.equal(await q.locator('#wire').evaluate(e => getComputedStyle(e).display), 'none', `a white line on ${where}`);
  for (const place of [1, 2, 3]) {
    if (place > 1) { await a.click('#again'); await Promise.all(two.map(q => onScreen(q, 'lobby'))); }
    await a.evaluate(c => window.__hv.send({ k: 'test', speed: 1, close: c }), place);
    await (await readyAll(two)).click('#start'); await Promise.all(two.map(q => onScreen(q, 'race', 40000))); await drive(a, 3); await drive(ben, 2); await noWire(a, 'the race');
    snapshots.length = 0;
    // a picture takes seconds to take here, so each page's clock is stopped on the screen that is being looked at
    const stopAt = (q, screens) => q.waitForFunction(k => { if (!k.includes(window.__hv.state().screen)) return false; window.__fast = 0; return true; }, screens, { polling: 50, timeout: 90000 });
    const tap = q => q.evaluate(() => document.querySelector('#stage').click());
    await Promise.all(two.map(q => stopAt(q, ['replay', 'photo'])));
    const seen = await Promise.all(two.map(state));
    assert.ok(seen.every(s => s.screen === 'replay' && s.photo.place === place), `a replay for place ${place}: ${seen.map(s => `${s.screen} ${s.photo?.place}`)}`);
    assert.deepEqual(seen[0].photo.pair, seen[1].photo.pair);
    await noWire(a, 'the replay'); assert.equal(await a.locator('#photoword').textContent(), 'Replay');
    await fast(a, 1); await sleep(1200); await fast(a, 0); if (place === 1) await shot(a, 'replay-portrait');
    await tap(a); await onScreen(a, 'photo'); await fast(a, 1); await sleep(900); await stopAt(a, ['photo']); // a tap skips the replay
    assert.equal(await a.locator('#tagword').textContent(), `Photo for ${['1st', '2nd', '3rd'][place - 1]}`); assert.match(await a.locator('#photomargin').textContent(), /by a (nose|short head|head)$/);
    assert.equal(await a.locator('#wire').evaluate(e => getComputedStyle(e).display), 'block', 'the white line is in the photo');
    await shot(a, `photo-${place}-portrait`); await fast(a, 1);
    await fast(a, 1); await tap(a); await onScreen(a, 'result', 10000); await noWire(a, 'the result'); // another tap skips to the result
    await fast(ben, 1); await stopAt(ben, ['photo']); await fast(ben, 1); await sleep(900); await fast(ben, 0); await shot(ben, `photo-${place}-landscape`); await fast(ben, 1);
    const ends = await Promise.all(two.map(q => onScreen(q, 'result', 40000)));
    // the race is never slowed: over the last thirty seconds of the race, finish included, its clock kept up with the wall clock
    const last = snapshots.at(-1), from = snapshots.find(q => q[1] >= last[1] - 30), rate = (last[1] - from[1]) / ((last[0] - from[0]) / 1000);
    assert.ok(rate > 0.9 && rate < 1.1, `the race clock ran at ${rate.toFixed(2)} of real time over the finish`);
    assert.equal(ends[0].result.join(), ends[1].result.join(), 'same order on both'); const [first, second] = seen[0].photo.pair;
    assert.deepEqual([ends[0].result.indexOf(first), ends[0].result.indexOf(second)], [place - 1, place], 'the photo agrees with the result');
    console.log(`  photo for place ${place}: replay, line, margin, same order on two phones, a tap skips, clock at ${rate.toFixed(2)} of real time`);
  }
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
