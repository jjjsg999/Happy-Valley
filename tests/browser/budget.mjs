// Draw calls and triangles in the dearest frame, shadows and the big screen included, at the phone's own pixel ratio of 2:
// every course's home straight, the replay, the photo and the podium. A test server forces the close finish.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, errors, drive, choose, createRace, readyAll } from './lib.mjs';
import { COURSES } from '../../src/shared/race.js';
const MAX_CALLS = 160, MAX_TRIS = 1.2e6;
const within = (what, { calls, triangles }) => { assert.ok(calls > 10 && calls <= MAX_CALLS, `${what}: ${calls} draw calls`); assert.ok(triangles > 1e4 && triangles <= MAX_TRIS, `${what}: ${triangles} triangles`); return `${what} ${calls}/${(triangles / 1e6).toFixed(3)}M`; };

async function measure(b, key, tag, width, height) {
  const p = await phone(b, `${key}-${tag}`, { width, height }), len = COURSES[key].len, peak = () => p.evaluate(() => window.__hv.peak()), seen = [];
  await createRace(p, 'Ann'); await choose(p, { game: 'single', course: key }); await p.evaluate(() => window.__hv.send({ k: 'test', speed: 3, close: 1 }));
  await (await readyAll([p])).click('#start'); await onScreen(p, 'race', 60000); await drive(p, 2);
  await until(p, s => s.me.s > len - 460, 'the home straight', 300000); await peak();
  await until(p, s => s.screen === 'replay', 'the replay', 300000); seen.push(within('home straight', await peak()));
  await until(p, s => s.screen === 'photo', 'the photo', 90000); seen.push(within('replay', await peak()));
  await onScreen(p, 'result', 60000); seen.push(within('photo', await peak()));
  await p.evaluate(k => window.__hv.podium(k), key); seen.push(within('podium', await peak()));
  console.log(`  ${key} ${tag} ${width}x${height}, draw calls/triangles: ${seen.join(', ')} (limits ${MAX_CALLS}/${MAX_TRIS / 1e6}M)`);
  await p.context().close();
}

const stop = await server(), b = await browser();
try {
  const keys = Object.keys(COURSES); assert.equal(keys.length, 4);
  for (const pair of [keys.slice(0, 2), keys.slice(2)]) for (const [tag, width, height] of [['portrait', 390, 844], ['landscape', 844, 390]])
    await Promise.all(pair.map(key => measure(b, key, tag, width, height)));
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
