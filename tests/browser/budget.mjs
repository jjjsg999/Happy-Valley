// Draw calls and triangles on the home straight, shadows included, at the phone's own pixel ratio of 2.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, errors, drive } from './lib.mjs';
const MAX_CALLS = 160, MAX_TRIS = 1.2e6;

async function measure(b, tag, width, height) {
  const p = await phone(b, tag, { width, height });
  await p.click('#alone'); await p.click('#start'); await onScreen(p, 'race', 60000); await drive(p, 2);
  let calls = 0, tris = 0, n = 0, last = 0;
  await until(p, s => s.me.s > 540, 'the home straight', 150000);
  for (;;) {
    const s = await state(p); if (s.screen !== 'race' || s.me.s > 990) break;
    if (s.me.s !== last) { last = s.me.s; n++; calls = Math.max(calls, s.info.calls); tris = Math.max(tris, s.info.triangles); }
    await p.waitForTimeout(400);
  }
  console.log(`  ${tag} ${width}x${height}: ${n} samples from 540 m to the finish, at most ${calls} draw calls (limit ${MAX_CALLS}) and ${(tris / 1e6).toFixed(3)} million triangles (limit ${MAX_TRIS / 1e6})`);
  assert.ok(n >= 8, 'too few samples'); assert.ok(calls > 10 && calls <= MAX_CALLS, `${calls} draw calls`); assert.ok(tris > 1e5 && tris <= MAX_TRIS, `${tris} triangles`);
}

const stop = await server(), b = await browser();
try { await Promise.all([measure(b, 'portrait', 390, 844), measure(b, 'landscape', 844, 390)]); assert.deepEqual(errors, []); }
finally { await b.close(); stop(); }
