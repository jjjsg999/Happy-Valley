// Draw calls and triangles, shadows included, at the phone's own pixel ratio of 2: every course's home straight,
// measured in a real race, and the podium on every course it can stand on.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, errors, drive, choose } from './lib.mjs';
import { COURSES } from '../../src/shared/race.js';
const MAX_CALLS = 160, MAX_TRIS = 1.2e6;
const within = (what, calls, tris) => { assert.ok(calls > 10 && calls <= MAX_CALLS, `${what}: ${calls} draw calls`); assert.ok(tris > 1e5 && tris <= MAX_TRIS, `${what}: ${tris} triangles`); };

async function measure(b, key, tag, width, height) {
  const p = await phone(b, `${key}-${tag}`, { width, height }), len = COURSES[key].len;
  await p.click('#alone'); await onScreen(p, 'lobby'); await choose(p, { game: 'single', course: key }); await p.click('#start'); await onScreen(p, 'race', 60000); await drive(p, 2);
  let calls = 0, tris = 0, n = 0, last = 0;
  await until(p, s => s.me.s > len - 460, 'the home straight', 300000);
  for (;;) {
    const s = await state(p); if (s.screen !== 'race' || s.me.s > len - 10) break;
    if (s.me.s !== last) { last = s.me.s; n++; calls = Math.max(calls, s.info.calls); tris = Math.max(tris, s.info.triangles); }
    await p.waitForTimeout(400);
  }
  console.log(`  ${key} ${tag} ${width}x${height}: ${n} samples on the home straight, at most ${calls} draw calls (limit ${MAX_CALLS}) and ${(tris / 1e6).toFixed(3)} million triangles (limit ${MAX_TRIS / 1e6})`);
  assert.ok(n >= 6, 'too few samples'); within(`${key} ${tag}`, calls, tris);
  const pod = await p.evaluate(k => window.__hv.podium(k), key);
  console.log(`  ${key} ${tag} podium: ${pod.calls} draw calls, ${(pod.triangles / 1e6).toFixed(3)} million triangles`); within(`${key} ${tag} podium`, pod.calls, pod.triangles);
  await p.context().close();
}

const stop = await server(), b = await browser();
try {
  const keys = Object.keys(COURSES); assert.equal(keys.length, 4);
  for (const pair of [keys.slice(0, 2), keys.slice(2)]) for (const [tag, width, height] of [['portrait', 390, 844], ['landscape', 844, 390]])
    await Promise.all(pair.map(key => measure(b, key, tag, width, height)));
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
