// The recorded caller on the big screen, with tones in place of the voice (tests/pack.mjs). It checks that the clips play in time and in order, that the names of
// the owner's own people stay on that computer, and that a race never depends on the clips. How it sounds can only be judged by ear.
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { everything, own } from '../pack.mjs';
import { server, browser, phone, state, onScreen, shot, readyAll, drive, sleep, errors, URL_ } from './lib.mjs';

const stop = await server(), b = await browser(), small = { width: 240, height: 420 }, pass = t => console.log(`  ok: ${t}`), tv = p => p.evaluate(() => window.__hv.screen()), PACK = everything(); mkdirSync('test-results', { recursive: true });
const see = async (p, fn, what, timeout = 120000) => { const end = Date.now() + timeout; let s; while (Date.now() < end) { s = await tv(p).catch(() => null); if (s && fn(s)) return s; await sleep(100); } assert.fail(`the big screen: timed out waiting for ${what}; last state ${JSON.stringify({ at: s?.at, raceT: s?.raceT, caller: { ...s?.caller, log: s?.caller?.log?.length } })}`); };
// A computer whose browser speaks English but no Cantonese. slow: the clips take that long to arrive. found: whether there are any
const computer = async ({ found = true, slow = 0, context = null } = {}) => {
  const fresh = !context; context ||= await b.newContext({ viewport: { width: 1280, height: 540 }, locale: 'en-GB' }); let asked = 0;
  if (fresh) { await context.addInitScript(() => { window.__pack = '/test-pack.zip'; try { localStorage.setItem('hv-lang', 'en'); } catch {} const list = [{ name: 'Microsoft Ryan Online (Natural) - English (United Kingdom)', lang: 'en-GB' }]; window.__browserSaid = []; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => list, addEventListener() {}, resume() {}, cancel() {}, speak(u) { window.__browserSaid.push(u.text); setTimeout(() => u.onstart?.({}), 50); setTimeout(() => u.onend?.({}), 900); } } }); window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; });
    await context.route('**/test-pack.zip', async r => { asked++; if (slow) await sleep(slow); return found ? r.fulfill({ body: PACK, contentType: 'application/zip' }) : r.fulfill({ status: 404, body: '' }); }); }
  const p = await context.newPage(); p.on('pageerror', e => errors.push(`computer: ${e}`)); await p.goto(`${URL_}/?test=1`); await p.waitForSelector('#watch', { timeout: 60000 }); await p.click('#watch'); return { p, context, asked: () => asked };
};
const rules = (p, speed) => p.evaluate(m => window.__hv.send(m), { k: 'test', speed, close: 0 }), join = async (name, code) => { const p = await phone(b, name, { ...small, query: `?room=${code}&test=1`, join: false }); await p.fill('#name', name); await p.click('#joinrace'); await onScreen(p, 'lobby'); return p; };
const choose = async (p, file) => { const [f] = await Promise.all([p.waitForEvent('filechooser'), p.evaluate(() => document.querySelector('#tv-names').click())]); await f.setFiles(file); };
try {
  // ---- the clips arrive, and this browser needs no voice of its own ----
  const { p: pc, context, asked } = await computer(); await pc.click('#watchnew'); let s = await see(pc, q => q.at === 'wait' && q.caller.recorded, 'the clips'); const { code } = s;
  assert.equal(await pc.locator('.edge').count(), 0, 'no advice to use another browser'); assert.equal(asked(), 1);
  // ---- the names of the owner's own people: chosen once, kept here, shown and sent nowhere ----
  assert.equal(await pc.textContent('#tv-names'), 'Our names'); assert.ok(await pc.locator('#tv-forget').isHidden()); writeFileSync('test-results/own.zip', own(['阿寶', 'Zoe'])); writeFileSync('test-results/other.zip', 'not a zip file'); const sent = []; pc.on('request', r => sent.push(r.url()));
  await choose(pc, 'test-results/other.zip'); await pc.waitForFunction(() => /our-names-pack/.test(document.querySelector('#tv .note').textContent)); assert.equal(await pc.textContent('#tv-names'), 'Our names');
  await choose(pc, 'test-results/own.zip'); await pc.waitForFunction(() => /knows 2 names/.test(document.querySelector('#tv .note').textContent)); assert.equal(await pc.textContent('#tv-names'), 'Our names: 2'); await pc.mouse.move(600, 300); await sleep(300); await shot(pc, 'recorded-names');
  assert.deepEqual(sent.filter(u => !u.startsWith(URL_)), []); assert.equal(sent.length, 0, `nothing is sent: ${sent}`); assert.ok(!/阿寶|Zoe/.test(await pc.evaluate(() => document.documentElement.outerHTML + JSON.stringify({ ...localStorage }))), 'the names themselves are not shown'); pass('our own names are taken from a file, stay on this computer, and are not shown');

  // ---- a race at its real speed ----
  const ann = await join('阿寶', code), ben = await join('Xqzy', code); assert.ok(!(await ann.evaluate(() => performance.getEntriesByType('resource').map(e => e.name))).some(n => /pack|watch-/.test(n)), 'phones never download the clips');
  await rules(ann, 1); await pc.mouse.click(400, 300); await (await readyAll([ann, ben])).click('#start'); await see(pc, q => q.at === 'race' && q.raceT > 0.5, 'the off'); await Promise.all([drive(ann, 2), drive(ben, 2)]); assert.ok(await pc.locator('#tv-names').isHidden(), 'only in the waiting room');
  s = await see(pc, q => q.raceT > 20, 'the back straight'); assert.equal(s.caller.voice, 'Recorded'); let low = 1; for (let i = 0; i < 30; i++) { low = Math.min(low, (await tv(pc)).sound.under); await sleep(100); } assert.ok(low < 0.65, `the crowd makes room for the voice: ${low}`);
  await pc.keyboard.press('s'); assert.equal((await tv(pc)).caller.pace, 'flat'); const n = (await tv(pc)).caller.log.length; await see(pc, q => q.caller.log.length > n + 2, 'more calls, played faster', 40000); await pc.keyboard.press('s'); await pc.keyboard.press('s');
  await see(pc, q => q.result && q.caller.log.some(l => l.key === 'result'), 'the result read out', 200000); const { log } = (await tv(pc)).caller, words = log.map(l => l.text).join(' '), horse = (await state(ben)).roster.find(q => q.name === 'Xqzy').horse, HORSES = ['晨星', '翡翠燈籠', '銅壺', '夜渡輪', '幸運梅', '銀鑊', '海港薄霧', '紅封包', '翠竹飛馬', '紙鳶', '龍舟', '炮仗'];
  assert.deepEqual(await pc.evaluate(() => window.__browserSaid), [], 'the browser’s own voice says nothing'); assert.ok(log.length > 15, `${log.length} sentences`); for (const k of ['welcome', 'straight', 'result']) assert.ok(log.some(l => l.key === k), k);
  assert.ok(words.includes('阿寶'), 'a name of our own'); assert.ok(!words.includes('Xqzy') && words.includes(HORSES[horse]), 'and somebody unknown by the horse’s name'); await see(pc, q => q.sound.under > 0.9, 'the crowd at its full height again', 20000); pass(`a race with the recorded voice: ${log.length} sentences, our own name, and an unknown rider by the horse’s name`);

  // ---- English is still the browser's, and the names are here after a reload, until they are forgotten ----
  await ann.click('#again'); await see(pc, q => q.at === 'wait', 'the waiting room'); await pc.keyboard.press('c'); await rules(ann, 5); await (await readyAll([ann, ben])).click('#start'); s = await see(pc, q => q.at === 'race' && q.raceT > 14, 'an English race'); assert.match(s.caller.voice, /Ryan/); assert.ok(await pc.evaluate(() => window.__browserSaid.length) > 0); assert.equal(await pc.locator('#tv-names').isHidden(), true);
  await pc.evaluate(() => localStorage.setItem('hv-caller', 'zh')); await pc.close(); const back = await computer({ context }); await back.p.click('#watchnew'); await see(back.p, q => q.at === 'wait' && q.caller.recorded, 'the clips again'); await back.p.waitForFunction(() => document.querySelector('#tv-names')?.textContent === 'Our names: 2');
  await back.p.evaluate(() => document.querySelector('#tv-forget').click()); assert.equal(await back.p.textContent('#tv-names'), 'Our names'); await back.p.close(); const later = await computer({ context }); await later.p.click('#watchnew'); await see(later.p, q => q.at === 'wait' && q.caller.recorded, 'the clips once more'); await sleep(500); assert.equal(await later.p.textContent('#tv-names'), 'Our names'); await context.close(); pass('English as before; the names are remembered, and gone once they are forgotten');

  // ---- no clips, or not yet: everything as it was ----
  const none = await computer({ found: false }); await none.p.click('#watchnew'); await see(none.p, q => q.at === 'wait' && q.caller.lacks, 'the old advice'); assert.equal(await none.p.locator('.edge').count(), 1); assert.ok(await none.p.locator('#tv-names').isHidden()); await none.context.close();
  const slow = await computer({ slow: 8000 }); await slow.p.click('#watchnew'); await see(slow.p, q => q.at === 'wait', 'the waiting room'); await sleep(3000); assert.equal(await slow.p.locator('.edge').count(), 0, 'no advice while the clips are on their way'); await see(slow.p, q => q.caller.recorded, 'the clips, late'); await slow.context.close(); pass('without the clips the big screen is as it was, and late clips are taken when they come');
  assert.deepEqual(errors, []); console.log('recorded caller: PASS');
} finally { await b.close(); await stop?.(); }
process.exit(0);
