// Check 10: no page errors in any browser test, and nothing that looks like a secret or private data in the repository.
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const errors = existsSync('test-results/page-errors.txt') ? readFileSync('test-results/page-errors.txt', 'utf8').trim() : '';
const patterns = [/-----BEGIN [A-Z ]*PRIVATE KEY/, /\bAKIA[0-9A-Z]{16}\b/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bgithub_pat_[A-Za-z0-9_]{30,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /CLOUDFLARE_(API_TOKEN|API_KEY|ACCOUNT_ID)\s*[:=]\s*\S{8,}/,
  /(api[_-]?key|secret|password|passwd)["']?\s*[:=]\s*["'][A-Za-z0-9_\-/+]{12,}["']/i, /\b[A-Za-z0-9._%+-]+@(gmail|outlook|hotmail|yahoo|icloud|proton)\.[a-z]{2,}/i];
const files = execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' }).split('\n').filter(f => f && existsSync(f) && !/\.(png|jpg)$/.test(f));
const found = [];
for (const f of files) { const s = readFileSync(f, 'utf8'); for (const re of patterns) if (re.test(s)) found.push(`${f}: matches ${re}`); if (/(^|\/)(\.env|\.dev\.vars)/.test(f)) found.push(`${f}: a secrets file`); }
console.log(`  page errors recorded in browser tests: ${errors ? '\n' + errors : 'none'}`);
console.log(`  scanned ${files.length} files for secrets: ${found.length ? '\n' + found.join('\n') : 'none found'}`);
process.exit(errors || found.length ? 1 : 0);
