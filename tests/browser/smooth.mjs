// On a phone, the first use of a shader, a texture or a buffer can stop the picture for up to a second. So everything must be ready before the gates open:
// from the count of three until the line, the page may not compile a shader or make room for a new texture. The first race of a visit, on both places, by day and at night.
import assert from 'node:assert/strict';
import { server, browser, phone, onScreen, until, errors, drive, fast } from './lib.mjs';
const listen = () => { // runs in the page: counts the slow graphics calls, with the distance ridden so far
  const log = window.__slow = [], P = WebGL2RenderingContext.prototype;
  for (const n of ['linkProgram', 'texImage2D', 'texStorage2D', 'renderbufferStorageMultisample']) { const old = P[n]; P[n] = function (...a) { const s = window.__hv?.state(); log.push([n, s?.screen, s?.me ? Math.round(s.me.s) : 0, s?.me?.done || 0]); return old.apply(this, a); }; }
};
const stop = await server(), b = await browser();
try {
  for (const [course, time, wait] of [['valley1200', 'night', 5000], ['shatin1600', 'day', 5000], ['valley1650', 'day', 0], ['shatin1000', 'night', 0]]) { // wait: a rider who reads the menu, or one who presses Start at once
    const p = await phone(b, `${course}-${time}`, { width: 260, height: 480 }); await p.context().addInitScript(listen); await p.reload(); await p.waitForSelector('#alone', { timeout: 90000 });
    await p.click('#alone'); await onScreen(p, 'lobby', 60000); await p.click(`#courses [data-v="${course}"]`); await p.click(`#times [data-v="${time}"]`); await p.waitForTimeout(wait);
    await p.click('#start'); await onScreen(p, 'race', 120000); await drive(p, 2); await fast(p, 3); await until(p, s => s.me.done, 'the finish', 400000);
    const log = await p.evaluate(() => window.__slow), before = log.filter(q => q[1] !== 'race').length, during = log.filter(([, screen, , done]) => screen === 'race' && !done);
    assert.ok(before > 40, 'the counter is not working'); assert.deepEqual(during, [], `${course} by ${time}: made during the race`); console.log(`  ${course} ${time}: ${before} things made before the race, none during it`); await p.context().close();
  }
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
