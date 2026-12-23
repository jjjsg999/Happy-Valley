// Takes pictures of the reference scene. Usage: node next/look.mjs [folder] [only these, by name]. Needs Chromium for Playwright.
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';
const out = process.argv[2] || 'test-results/look', only = process.argv.slice(3), P = [390, 760], L = [844, 390];
export const SHOTS = [ // name, course, size, what to run, extra
  ['valley1200-bend', 'valley1200', P, 'go(200)'], ['valley1200-dip', 'valley1200', P, 'go(395)'], ['valley1650-up', 'valley1650', P, 'go(860)'], ['valley1650-down', 'valley1650', P, 'go(735)'], ['valley1650-sprint', 'valley1650', P, 'go(1312)'], ['valley1650-line', 'valley1650', P, 'go(1618,2,true)'],
  ['shatin1600-river', 'shatin1600', P, 'go(300)'], ['shatin1600-bend', 'shatin1600', P, 'go(860)'], ['shatin1600-sprint', 'shatin1600', P, 'go(1140)'], ['shatin1600-line', 'shatin1600', P, 'go(1568,2,true)'], ['shatin1000-start', 'shatin1000', P, 'go(120)'],
  ['valley1650-arch', 'valley1650', P, 'go(1560,2,true)'], ['count-valley', 'valley1650', P, '(go(1500),count())'], ['count-shatin', 'shatin1600', P, '(go(1500),count())'],
  ['shatin1600-line-wide', 'shatin1600', L, 'go(1568,2,true)'], ['final-line', 'valley1650', P, 'go(1618,2,true)', '&final=1'],
  ['replay-before', 'valley1650', P, '(close(1),replay(2.6))'], ['replay-line', 'valley1650', L, '(close(1),replay(4.7))'], ['photo-1st', 'valley1650', L, '(close(1),photo())'], ['photo-2nd', 'shatin1600', P, '(close(2),photo())'], ['photo-3rd-zh', 'shatin1600', L, '(close(3),photo("zh"))'],
];
mkdirSync(out, { recursive: true });
const server = await createServer({ root: process.cwd(), configFile: false, logLevel: 'error', server: { port: 5199 } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}) });
for (const [name, course, [w, h], run, extra = ''] of SHOTS) {
  if (only.length && !only.includes(name)) continue;
  const page = await browser.newPage({ viewport: { width: w, height: h } }); page.on('pageerror', e => console.log(name, 'ERROR', e.message)); page.on('console', m => m.type() === 'error' && console.log(name, m.text().slice(0, 300)));
  await page.goto(`http://localhost:5199/next/look.html?course=${course}&w=${w}&h=${h}${extra}`); await page.waitForFunction('window.ready', null, { timeout: 120000 });
  console.log(name, JSON.stringify(await page.evaluate(run))); await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 }); await page.close();
}
await browser.close(); await server.close();
