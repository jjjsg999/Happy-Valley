// The race caller on the big screen, with a stand-in for the browser's voice that writes down every sentence and when it was said.
// How it really sounds can only be judged by ear. This checks that it says the right thing at the right time, in the right language, and never holds the race up.
import assert from 'node:assert/strict';
import { server, browser, phone, state, onScreen, shot, readyAll, drive, choose, pick, toPick, sleep, errors } from './lib.mjs';
import { seconds } from '../../src/client/tv/calls.js';

const stop = await server(), b = await browser(), tv = p => p.evaluate(() => window.__hv.screen()), small = { width: 240, height: 420 }, HAN = /[\u4e00-\u9fff]/;
const see = async (p, fn, what, timeout = 120000) => { const end = Date.now() + timeout; let s; while (Date.now() < end) { s = await tv(p).catch(() => null); if (s && fn(s)) return s; await sleep(100); } assert.fail(`the big screen: timed out waiting for ${what}; last state ${JSON.stringify({ ...s, lobby: undefined, cup: undefined, horses: undefined })}`); };
const pass = text => console.log(`  ok: ${text}`), rules = (p, speed, close = 0) => p.evaluate(m => window.__hv.send(m), { k: 'test', speed, close });
// kind: which voices there are (all, mandarin, none), and how they behave (never-start, never-end). Voices arrive late, as they do in a real browser.
const VOICE = ({ kind, pace }) => {
  const V = (name, lang) => ({ name, lang, localService: false, default: false }), other = [V('Microsoft Xiaoxiao Online (Natural) - Chinese (Mainland)', 'zh-CN'), V('Microsoft HsiaoChen Online (Natural) - Chinese (Taiwan)', 'zh-TW')];
  const all = [...other, V('Microsoft HiuGaai Online (Natural) - Chinese (Cantonese Traditional)', 'zh-HK'), V('Microsoft WanLung Online (Natural) - Chinese (Hong Kong SAR)', 'zh-HK'), V('Microsoft Zira - English (United States)', 'en-US'), V('Microsoft Ryan Online (Natural) - English (United Kingdom)', 'en-GB')];
  let list = [], current = null, heard = []; const target = new EventTarget(), said = window.__said = [];
  const end = (q, type) => { if (current !== q) return; current = null; q.log.end = performance.now(); q.log.how = type; type === 'end' ? q.u.onend?.({}) : q.u.onerror?.({ error: 'interrupted' }); };
  const synth = { getVoices: () => list, resume() {}, addEventListener: (...a) => target.addEventListener(...a), get speaking() { return !!current; },
    speak(u) { const q = { u, log: { text: u.text, voice: u.voice?.name, lang: u.lang, rate: u.rate, at: performance.now() } }; if (current) q.log.over = current.log.text; said.push(q.log); current = q; if (window.__kind === 'never-start') return; setTimeout(() => { if (current !== q) return; q.log.start = performance.now(); u.onstart?.({}); if (window.__kind !== 'never-end') setTimeout(() => end(q, 'end'), window.__seconds(u.text) * 1000 / u.rate); }, 150); },
    cancel() { if (current) end(current, 'cancelled'); } };
  window.__kind = kind; window.__seconds = text => { const han = (text.match(/[\u4e00-\u9fff]/g) || []).length, words = (text.match(/[A-Za-z']+/g) || []).length; return han / pace + words * 0.34 + 0.2; };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth }); window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  setTimeout(() => { list = kind === 'none' ? [] : kind === 'mandarin' ? other : all; if (list.length) target.dispatchEvent(new Event('voiceschanged')); }, 1200);
};
const computer = async (label, kind, query = '?test=1') => { // a computer with that kind of voice
  const context = await b.newContext({ viewport: { width: 960, height: 540 }, locale: 'en-GB' }); await context.addInitScript(() => { try { if (!localStorage.getItem('hv-lang')) localStorage.setItem('hv-lang', 'en'); } catch {} }); await context.addInitScript(VOICE, { kind, pace: 5.2 }); await context.addInitScript(() => { window.__pack = null; }); // the browser's own voice: the recorded one has recorded.mjs
  const p = await context.newPage(); p.label = label; p.on('pageerror', e => errors.push(`${label}: ${e}`)); await p.goto(`http://127.0.0.1:${process.env.PORT || 8799}/${query}`); await p.waitForSelector('#panel > *', { timeout: 60000 }); await p.click('#watch'); return p;
};
const said = p => p.evaluate(() => window.__said), again = async p => { await p.click('#again'); };
const start = async pages => (await readyAll(pages)).click('#start');
try {
  // ---- Cantonese: a race with a photo finish, at its real speed ----
  const pc = await computer('computer', 'all'); await pc.click('#watchnew'); const { code } = await see(pc, s => s.at === 'wait', 'the waiting room');
  assert.equal(await pc.locator('.edge').count(), 0, 'no advice before the voices have had time to arrive'); await see(pc, s => s.caller.choice === 'zh' && !s.caller.lacks, 'Cantonese, from the first');
  const ann = await phone(b, 'Ann', { ...small, query: `?room=${code}&test=1`, join: false }); await ann.fill('#name', 'Ann'); await ann.click('#joinrace'); await onScreen(ann, 'lobby');
  const ben = await phone(b, 'Ben', { ...small, query: `?room=${code}&test=1`, join: false }); await ben.fill('#name', '🏇🔥'); await ben.click('#joinrace'); await onScreen(ben, 'lobby'); // a name with nothing to say aloud
  const loaded = await ann.evaluate(() => performance.getEntriesByType('resource').map(e => e.name)); assert.ok(!loaded.some(n => /watch-/.test(n)), 'phones never download the caller');
  await rules(ann, 1, 1); await start([ann, ben]); await see(pc, s => s.raceT > 0.5, 'the off'); await Promise.all([drive(ann, 2), drive(ben, 2)]);
  const s1 = await see(pc, s => s.raceT > 20, 'the back straight'); assert.match(s1.caller.voice, /WanLung/, 'the best Cantonese voice'); let low = 1, high = 0; for (let i = 0; i < 60; i++) { const { under } = (await tv(pc)).sound; low = Math.min(low, under); high = Math.max(high, under); await sleep(120); }
  assert.ok(low < 0.6 && high > low + 0.08, `the crowd makes room for the voice and rises in his pauses: ${low.toFixed(2)} to ${high.toFixed(2)}`);
  await pc.keyboard.press('c'); await see(pc, s => s.caller.choice === 'en', 'English chosen in mid-race'); // counts from the next race
  const near = await see(pc, s => s.seq === 'replay' || s.seq === 'photo', 'the replay'); assert.equal(near.photo.place, 1); const before = await said(pc); await see(pc, s => s.seq === 'board', 'the result'); const res = await see(pc, s => s.result, 'the order'); await see(pc, s => s.caller.log.some(l => l.key === 'result'), 'the result read out', 30000); await shot(pc, 'caller-board');
  const log = (await tv(pc)).caller.log, all = await said(pc), keys = log.map(l => l.key), winner = (await state(ann)).roster[res.result[0]].name === 'Ann' ? 'Ann' : null;
  assert.ok(all.every(q => HAN.test(q.text) && q.lang === 'zh-HK' && /WanLung/.test(q.voice)), 'one language and one voice in a race'); assert.deepEqual(all.map(q => q.text), log.map(l => l.text), 'every sentence is one the caller chose'); assert.equal(all.filter(q => q.over).length, 0, 'none is said over another');
  await see(pc, s => s.sound.under > 0.9, 'the crowd at its full height again, when the caller has finished', 20000);
  // The greeting may begin until 1.8 s before the off, once the welcome is over. This machine draws the big screen once or twice a second (up to 1.1 s for a picture), so it can miss that moment. Only then may the greeting be missing.
  const hello = log.find(l => l.key === 'welcome'), over = all[0].end / 1000 - (hello.when - hello.at); if (!keys.includes('people')) { assert.ok(over > -3, `there was time to greet the riders: the welcome was over at ${over.toFixed(1)} s`); console.log(`    (the welcome was over only at ${over.toFixed(1)} s on this slow machine, so the greeting was left out)`); }
  for (const k of ['welcome', 'straight', 'photo', 'settled', 'result']) assert.ok(keys.includes(k), `it called: ${k} (${keys.join(' ')})`); assert.ok(keys.includes('tight') && !keys.includes('wins') && !keys.includes('winsAfter'), 'nobody is named as the winner before the photo');
  all.forEach((q, i) => { if (q.how === 'cancelled' && !log[i + 1]?.cut) { const late = q.start ? (q.end - q.start) / 1000 - seconds(q.text) : (q.end - q.at) / 1000; assert.ok(late > 1.4, `"${q.text}" was cut short by "${all[i + 1]?.text}"`); console.log(`    (this machine stalled for ${late.toFixed(1)} s, so an out-of-date sentence was dropped: ${q.text})`); } }); assert.ok(before.every(q => !/影相結果|^頭馬/.test(q.text)), 'and the replay gives nothing away');
  assert.ok(log.some(l => /[一二三四五六七八九十]號/.test(l.text)), 'a name of pictures only is called by its number'); assert.ok(!all.some(q => /🏇|🔥|[<>&]/.test(q.text))); const rates = all.map(q => q.rate); assert.ok(Math.min(...rates) >= 1.7 && Math.max(...rates) === 2, `about twice as fast as the voice's ordinary speed, and fastest at the finish: ${Math.min(...rates)} to ${Math.max(...rates)}`);
  assert.ok(new Set(log.flatMap(l => l.key)).has('run'), 'it ran through the field'); const live = log.filter(l => l.at > 0 && l.at < 60).length; assert.ok(live > 15, `${live} sentences in the first minute`);
  assert.equal((await tv(pc)).caller.pace, 'race'); assert.match(await pc.locator('#tv-pace').textContent(), /Race$/);
  if (winner) assert.match(log.find(l => l.key === 'result').text, /頭馬 ?Ann/); console.log(all.map(q => `    ${q.text}`).join('\n')); pass(`a race in Cantonese: ${all.length} sentences, with a photo that gives nothing away`);

  // ---- English from the next race, and off at once ----
  await again(ann); await see(pc, s => s.at === 'wait', 'the waiting room'); const n1 = (await said(pc)).length; await rules(ann, 1); await start([ann, ben]); await see(pc, s => s.raceT > 14, 'an English race'); const english = (await said(pc)).slice(n1); assert.ok(english.length > 3 && english.every(q => !HAN.test(q.text) && /Ryan/.test(q.voice)), `English: ${english.map(q => q.text).join(' | ')}`); assert.match(await pc.textContent('.strip'), /Plum|Tram|Koi|Abacus|Lantern|Anchor|Dumpling|Lam|Comet/, 'the running order follows the caller');
  const spoken = async () => { const n = (await said(pc)).length; await see(pc, () => true, ''); for (let i = 0; i < 100; i++) { const q = (await said(pc)).slice(n); if (q.length) return q[0].rate; await sleep(100); } assert.fail('nothing more was said'); };
  await pc.keyboard.press('s'); assert.equal((await tv(pc)).caller.pace, 'flat'); assert.ok(await spoken() >= 1.6, 'S: flat out'); await pc.click('#tv-pace', { force: true }); assert.equal((await tv(pc)).caller.pace, 'easy'); assert.ok(await spoken() < 1.1, 'and relaxed'); await shot(pc, 'caller-pace');
  await pc.click('#tv-caller', { force: true }); assert.equal((await tv(pc)).caller.choice, 'off'); assert.ok(await pc.locator('#tv-pace').isHidden(), 'no speed to choose without a caller'); const n2 = (await said(pc)).length; await sleep(5000); assert.equal((await said(pc)).length, n2, 'off is at once'); await shot(pc, 'caller-off'); await rules(ann, 6); pass('English from the next race, and silence when it is switched off'); await see(pc, s => s.result, 'the end of it');
  await pc.keyboard.press('c'); assert.equal((await tv(pc)).caller.choice, 'zh'); await pc.reload(); await see(pc, s => s.at !== 'joining', 'the room again'); assert.equal((await tv(pc)).caller.choice, 'zh', 'the choice is kept on this computer'); assert.equal((await tv(pc)).caller.pace, 'easy', 'and the speed'); await pc.keyboard.press('s'); assert.equal((await tv(pc)).caller.pace, 'race');

  // ---- a cup: the table and the champion; the sound key; a voice that misbehaves ----
  await onScreen(ann, 'result', 90000).catch(() => {}); if ((await state(ann)).screen === 'result') await again(ann); await see(pc, s => s.at === 'wait', 'the waiting room'); await choose(await host([ann, ben]), { game: 3 }); await rules(ann, 5); await start([ann, ben]); for (const p of [ann, ben]) await toPick(p);
  for (let race = 0; race < 3; race++) {
    if (race === 2) await rules(ann, 1); // at its real speed from the countdown on: at five times that, a slow machine can miss the off, which is what ends the welcome
    for (const p of [ann, ben]) { await onScreen(p, 'pick', 60000); await pick(p); } await see(pc, s => s.at === 'race' && s.raceT > 1, `race ${race + 1}`); await pc.mouse.click(400, 300);
    if (race === 1) { await rules(ann, 1); await pc.evaluate(() => { window.__kind = 'never-start'; }); const k = (await said(pc)).length, t0 = (await tv(pc)).raceT; await see(pc, s => !s.caller.able, 'it gives up on a voice that never starts', 40000); const tried = (await said(pc)).length - k; assert.ok(tried <= 5, `${tried} tries`); await sleep(1500); assert.ok((await tv(pc)).raceT > t0 + 2, 'and the race runs on'); await rules(ann, 5); await pc.evaluate(() => { window.__kind = 'never-end'; }); pass('a voice that never starts is given up after three tries, and the race runs on'); }
    if (race === 2) { const k = (await said(pc)).length; await sleep(14000); const heard = (await said(pc)).slice(k); assert.ok(heard.length >= 2, `a voice that never says it has finished does not silence the caller: ${JSON.stringify((await said(pc)).slice(-5).map(q => [q.text, Math.round(q.at), q.how]))}`); await pc.evaluate(() => { window.__kind = 'all'; }); await pc.keyboard.press('m'); const j = (await said(pc)).length; await sleep(4000); assert.equal((await said(pc)).length, j, 'the sound key silences the voice too'); await pc.keyboard.press('m'); await rules(ann, 5); pass('a voice that never ends, and the sound key'); }
    for (const p of [ann, ben]) { await onScreen(p, 'table', 90000); } await see(pc, s => s.at === 'table', 'the standings'); if (race === 0) await see(pc, s => s.caller.log.some(l => ['table', 'level'].includes(l.key)), 'the standings read out', 15000); for (const p of [ann, ben]) await p.click('#nextrace');
  }
  await see(pc, s => s.at === 'podium', 'the podium'); const last = await see(pc, s => s.caller.log.some(l => l.key === 'champion'), 'the champion', 30000); console.log('   ', last.caller.log.filter(l => ['table', 'level', 'champion'].includes(l.key)).map(l => l.text).join(' ')); pass('a cup: the standings and the champion'); await pc.close();

  // ---- a computer without a Cantonese voice ----
  for (const kind of ['mandarin', 'none']) {
    const other = await computer(kind, kind); await other.click('#watchnew'); const room = await see(other, s => s.at === 'wait' && s.caller.lacks, 'the advice'); await other.waitForSelector('.edge'); const advice = await other.textContent('.edge'); assert.match(advice, /Microsoft Edge\..*用 Microsoft Edge/s); await shot(other, `caller-${kind}`);
    const cat = await phone(b, 'Cat', { ...small, query: `?room=${room.code}&test=1` }); await onScreen(cat, 'lobby'); await start([cat]); const r = await see(other, s => s.raceT > 6, 'a race without a caller'); assert.equal((await said(other)).length, 0, 'a Mandarin voice is never used'); assert.ok(r.sound.under > 0.9); await cat.close(); await other.close(); pass(`${kind === 'none' ? 'no voice at all' : 'only Mandarin voices'}: advice to use Edge, and the race runs with its usual sounds`);
  }
  assert.deepEqual(errors, []); console.log('caller: PASS');
} finally { await b.close(); stop(); }
async function host(pages) { for (const p of pages) { const s = await state(p); if (s.riders.find(r => r.id === s.you)?.host) return p; } return pages[0]; }
