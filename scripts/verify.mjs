// Runs every check in docs/PLAN-2.md. One PASS or FAIL line each; non-zero exit on any failure.
import { spawnSync, spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { server } from '../tests/browser/lib.mjs';

rmSync('test-results', { recursive: true, force: true }); mkdirSync('test-results/shots', { recursive: true });
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
const results = [];
function check(name, ...commands) {
  console.log(`\n=== ${results.length + 1}. ${name}`);
  const ok = commands.every(c => { console.log(`$ ${c}`); return spawnSync(c, { shell: true, stdio: 'inherit', env, timeout: 1500000 }).status === 0; });
  const line = `${ok ? 'PASS' : 'FAIL'} ${results.length + 1}. ${name}`; results.push({ ok, line }); console.log(line);
}

// The fifteen checks under "What verify must run" in docs/PLAN-2.md, in that order, and since then smooth.mjs and screen.mjs.
check('Frozen files unchanged', 'sha256sum -c acceptance/checksums.txt');
check('Race and cup rules as tuned', 'node --test --test-reporter=spec acceptance/rules2.test.mjs');
check('Unit tests, with the cup in the room and every glossary line', 'node --test --test-reporter=spec tests/unit/*.test.mjs');
check('Production build and deploy dry run', 'npx vite build --logLevel warn', 'npx wrangler deploy --dry-run');
let stop = () => {};
try { stop = await server(); } catch (e) { console.log(String(e)); }
check('Network: four simulated phones, Happy Valley 1200 m and 1650 m', 'node tests/network.mjs');
check('Browser: four phones, Normal then Expert', 'node tests/browser/four.mjs');
check('Browser: trouble, old page and no 3D', 'node tests/browser/trouble.mjs');
check('Browser: touch controls', 'node tests/browser/controls.mjs');
check('Browser: languages and first visit', 'node tests/browser/language.mjs');
check('Budget on every home straight, the replay, the photo and the podium', 'node tests/browser/budget.mjs');
check('Nothing is prepared in mid-race, where it would freeze the picture', 'node tests/browser/smooth.mjs');
check('Browser: a cup of three on four phones', 'node tests/browser/cup.mjs');
check('Browser: cup trouble', 'node tests/browser/cup-trouble.mjs');
check('Browser: a cup of five alone, offline', 'node tests/browser/alone.mjs');
check('Feel: sounds, sound switch, Heart, coaching on and off, replay and photo', 'node tests/browser/feel.mjs');
check('Browser: a computer as the big screen, for a race and a cup', 'node tests/browser/screen.mjs');
stop();
check('No page errors and no secrets', 'node scripts/secrets.mjs');

console.log('\n=== Summary'); for (const r of results) console.log(r.line);
const failed = results.filter(r => !r.ok).length;
console.log(failed ? `VERIFY: ${failed} FAILED` : 'VERIFY: ALL PASSED');
process.exit(failed ? 1 : 0);
