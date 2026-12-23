// Runs every check in docs/PLAN.md. One PASS or FAIL line each; non-zero exit on any failure.
import { spawnSync, spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import { server } from '../tests/browser/lib.mjs';

rmSync('test-results', { recursive: true, force: true }); mkdirSync('test-results/shots', { recursive: true });
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
const results = [];
function check(name, ...commands) {
  console.log(`\n=== ${results.length + 1}. ${name}`);
  const ok = commands.every(c => { console.log(`$ ${c}`); return spawnSync(c, { shell: true, stdio: 'inherit', env, timeout: 600000 }).status === 0; });
  const line = `${ok ? 'PASS' : 'FAIL'} ${results.length + 1}. ${name}`; results.push({ ok, line }); console.log(line);
}

check('Frozen files unchanged', 'sha256sum -c acceptance/checksums.txt');
check('Race rules as playtested', 'RULES=../src/shared/race.js node --test --test-reporter=spec acceptance/rules.test.mjs');
check('Unit tests', 'node --test --test-reporter=spec tests/unit/*.test.mjs');
check('Production build and deploy dry run', 'npx vite build --logLevel warn', 'npx wrangler deploy --dry-run');
let stop = () => {};
try { stop = await server(); } catch (e) { console.log(String(e)); }
check('Network: four simulated phones', 'node tests/network.mjs');
check('Browser: four phones', 'node tests/browser/four.mjs');
check('Browser: trouble', 'node tests/browser/trouble.mjs');
check('Browser: touch controls', 'node tests/browser/controls.mjs');
check('Browser: languages and first visit', 'node tests/browser/language.mjs');
check('Budget on the home straight', 'node tests/browser/budget.mjs');
stop();
check('No page errors and no secrets', 'node scripts/secrets.mjs');

console.log('\n=== Summary'); for (const r of results) console.log(r.line);
const failed = results.filter(r => !r.ok).length;
console.log(failed ? `VERIFY: ${failed} FAILED` : 'VERIFY: ALL PASSED');
process.exit(failed ? 1 : 0);
