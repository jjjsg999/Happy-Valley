// Shared by the browser and network checks: the real Worker offline, and phone-sized browsers.
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

export const PORT = +(process.env.PORT || 8799), URL_ = `http://127.0.0.1:${PORT}`;
export const sleep = ms => new Promise(r => setTimeout(r, ms));
mkdirSync('test-results/shots', { recursive: true });

export async function server() { // returns a stop function; reuses a server that is already up
  const up = () => fetch(URL_).then(r => r.ok, () => false);
  if (await up()) return () => {};
  const p = spawn('node_modules/.bin/wrangler', ['dev', '--var', 'HV_TEST:1', '--port', String(PORT), '--ip', '127.0.0.1', '--log-level', 'warn'], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d);
  for (let i = 0; i < 100; i++) { if (await up()) return () => { try { process.kill(-p.pid, 'SIGTERM'); } catch {} }; await sleep(300); }
  try { process.kill(-p.pid, 'SIGTERM'); } catch {}
  throw new Error('wrangler dev did not start:\n' + log);
}

export const browser = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });

export const errors = [];
export function pageError(where, text) { errors.push(`${where}: ${text}`); appendFileSync('test-results/page-errors.txt', `${where}: ${text}\n`); }

// One phone: its own browser context. `expect` lists console errors a test causes on purpose.
export async function phone(b, label, { width = 390, height = 844, query = '?test=1', expect = [], touch = true, dpr = 1, lang = 'en', locale = 'en-GB', fast = 0, pictures = 0, join = true } = {}) { // join: a phone that opens a shared link goes in at once, as it is dressed
  // lang: null is a first visit. fast: the page's own clock runs this many times quicker (Ride alone races on it)
  const context = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, locale });
  if (lang) await context.addInitScript(k => { try { if (!localStorage.getItem('hv-lang')) localStorage.setItem('hv-lang', k); } catch {} }, lang);
  if (fast) await context.addInitScript(k => { const real = performance.now.bind(performance); let last = real(), made = last; window.__fast = k; performance.now = () => { const t = real(); made += (t - last) * window.__fast; last = t; return made; }; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(() => f(performance.now())); }, fast);
  // pictures: draw no more than this many a second. For phones that only have to be there, so that this machine, which has no graphics card, has time for the screen that is being checked
  // Everybody who asked for the next picture is served when it comes. (Until 27 December 2026 each was held back by itself, and the game's own loop took every turn: a test that waited with waitForFunction then never got to look, and said that Start stayed grey when it was not.)
  if (pictures) await context.addInitScript(k => { const raf = window.requestAnimationFrame.bind(window); let last = 0, line = []; const go = t => { if (t - last < 1000 / k) return void raf(go); last = t; const now = line; line = []; for (const f of now) f(t); }; window.requestAnimationFrame = f => { if (line.push(f) === 1) raf(go); }; }, pictures);
  const page = await context.newPage();
  const bad = t => { if (!expect.some(re => re.test(t))) pageError(label, t); };
  page.on('pageerror', e => bad(String(e)));
  page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /WebGL|THREE\./.test(m.text()) && !/GPU stall|software WebGL/i.test(m.text()))) bad(m.text()); });
  await page.goto(URL_ + '/' + query);
  await page.waitForFunction(() => [...document.querySelectorAll('#panel > *')].some(e => e.offsetParent) || ['race', 'replay', 'photo'].includes(document.body.dataset.screen), null, { timeout: 180000, polling: 50 }); // measured on 26 December 2026: 5 to 9 s alone, up to 82 s beside two phones in a race, all on two processors. A phone that comes back to its race sees no panel, or only for a moment
  if (join && lang && /room=/.test(query)) await page.click('#joinrace');
  page.label = label; return page;
}
export const state = p => p.evaluate(() => window.__hv.state());
export const until = async (p, fn, what, timeout = 30000) => {
  const end = Date.now() + timeout; let s;
  while (Date.now() < end) { s = await state(p); if (fn(s)) return s; await sleep(150); }
  assert.fail(`${p.label}: timed out waiting for ${what}; last state ${JSON.stringify(s)}`);
};
export const onScreen = (p, name, timeout) => until(p, s => s.screen === name, `the ${name} screen`, timeout);
// What a phone's list of runners shows, read in the same moment as the list is up: it is there for only four seconds, and a slow machine may bring the other phones to it later.
export const entries = async p => (await p.waitForFunction(() => {
  const all = q => [...document.querySelectorAll(q)]; if (document.body.dataset.screen !== 'countdown' || !all('#entries li').length) return null;
  return { rows: all('#entries li').length, people: all('#entries li.rider').length, points: all('#entries li.rider .pts').length, mode: document.querySelector('#modeline').textContent, job: all('#job').length };
}, null, { timeout: 30000, polling: 50 })).jsonValue();
export const shot = (p, name) => p.screenshot({ path: `test-results/shots/${name}.png`, timeout: 60000 });

export async function createRace(p, name) { await p.fill('#name', name); await p.click('#create'); const s = await onScreen(p, 'lobby'); return s.code; }
export async function joinByCode(p, name, code) { await p.fill('#name', name); await p.click('#join'); await p.fill('#code', code); await p.click('#joingo'); await p.click('#joinrace'); await onScreen(p, 'lobby'); }
// Returns the phone that can start the race. That is not always the first one: the host role moves on when a phone goes quiet in mid-race.
export async function readyAll(pages) {
  for (const p of pages) await onward(p); // a phone may still be looking at what the last race was worth
  for (const p of pages) await p.click('#ready');
  const seen = async () => (await Promise.all(pages.map(async p => `${p.label}: ${JSON.stringify(await p.evaluate(() => { const q = window.__hv.state(); return { screen: q.screen, note: q.note, you: q.you, riders: q.riders?.map(r => [r.id, r.ready ? 'ready' : 'not ready', r.host && 'host', r.away && 'away', r.racing && 'racing']), start: document.querySelector('#start')?.disabled }; }))}`))).join('\n');
  return Promise.any(pages.map(p => p.waitForFunction(() => { const b = document.querySelector('#start'); return b && !b.disabled; }, null, { timeout: 120000, polling: 100 }).then(() => p))).catch(async () => assert.fail(`nobody could start the race:\n${await seen()}`));
}
// After a race that counted (two people or more), a phone first shows what it was worth for the career. This goes on past it: to the waiting room, or after a cup to the last table.
export async function onward(p, to = 'lobby', timeout = 60000) {
  const end = Date.now() + timeout; let s;
  while (Date.now() < end) { s = await state(p); if (s.screen === to) return s; await p.evaluate(() => { const at = document.body.dataset.screen, q = { result: '#on, #again', after: '#on', moveup: '#notnow' }[at]; if (q) document.querySelector(q)?.click(); }); await sleep(200); }
  assert.fail(`${p.label}: never came to the ${to} screen; still on ${s?.screen}`);
}
// Makes a rider do something sensible for the whole race, through the on-screen controls' keys.
export async function drive(p, effort) { for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowDown'); for (let i = 0; i < effort; i++) await p.keyboard.press('ArrowUp'); }

// The host's choices in the lobby: { game: 'single' | 3 | 5, course, mode }.
export async function choose(p, { game, course, mode }) {
  if (game) await p.click(`#games [data-v="${game}"]`);
  if (course) await p.click(`#courses [data-v="${course}"]`);
  if (mode) await p.click(`#modes [data-v="${mode}"]`);
  await until(p, s => (!game || String(s.game) === String(game)) && (!course || s.lobbyCourse === course) && (!mode || s.lobbyMode === mode), 'the choice to be taken');
}
export async function pick(p, style, gate) {
  await p.click(style ? `.horses [data-k="${style}"]` : '.horses button:not([disabled]) >> nth=0');
  if (gate) await p.click(`#gates [data-v="${gate}"]`);
  await p.click('#ride');
}
export const fast = (p, k) => p.evaluate(k => { window.__fast = k; }, k);
// The opening moves on by itself after a while, so the button may already be gone.
export const toPick = p => p.evaluate(() => document.querySelector('#topick')?.click());
// The podium moves on by itself: stop the page's clock once all three riders are up.
export const atPodium = p => p.waitForFunction(() => { const t = [...document.querySelectorAll('#podiumtags .ptag')]; if (t.length < 3 || t.some(e => e.style.display === 'none' || /^0 |^0分/.test(e.lastChild.textContent))) return false; window.__fast = 0; return true; }, null, { polling: 100, timeout: 90000 });
