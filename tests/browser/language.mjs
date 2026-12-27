// The first visit asks for a language and a name. English and Chinese phones share one race, each in its own language.
import assert from 'node:assert/strict';
import { onward, server, browser, phone, state, until, onScreen, shot, readyAll, drive, choose, pick, toPick, fast, atPodium, errors } from './lib.mjs';

const text = p => p.evaluate(() => [...document.querySelectorAll('#panel, #pad, #place, #bubble, #banner, #photocard, #phototag')].filter(e => e.offsetParent).map(e => e.innerText).join('\n'));
// English left on a Chinese screen, apart from names, race codes, "QR Code" and the language buttons
const english = async (p, ...names) => [...(await text(p)).matchAll(/[A-Za-z]{2,}/g)].map(m => m[0]).filter(w => !['QR', 'Code', 'English', 'Language', 'OpenStreetMap', ...names].includes(w) && !/^[A-HJ-NP-Z]{4}$/.test(w));
const chinese = async p => /[\u4e00-\u9fff]/.test((await text(p)).replace(/繁體中文|語言|阿明/g, ''));
const fits = async (p, where) => assert.deepEqual(await p.evaluate(() => { const W = innerWidth, panel = document.querySelector('#panel'); return [...document.querySelectorAll('#panel *, #pad *, #place, #friends, #bubble')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > W + 0.5 || b.left < -0.5); }).map(e => e.id || e.className || e.tagName).concat(panel.scrollWidth > panel.clientWidth ? ['panel'] : []); }), [], `${where} sticks out sideways`);
const oneLine = async (p, sel, where) => assert.deepEqual(await p.locator(sel).evaluateAll(l => l.filter(e => e.offsetParent && e.getClientRects().length && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)), [], `${where}: cut off`);

const stop = await server(), b = await browser();
try {
  // first visit on a Chinese phone
  const ming = await phone(b, 'Ming', { width: 360, height: 640, lang: null, locale: 'zh-HK', fast: 1 });
  assert.equal((await state(ming)).screen, 'setup'); assert.equal(await ming.locator('[data-lang=zh]').getAttribute('aria-pressed'), 'true', 'a Chinese phone is offered Chinese');
  await ming.click('[data-lang=en]'); assert.equal(await ming.locator('h1').textContent(), 'Welcome'); await ming.fill('#name', '阿明'); await ming.click('[data-lang=zh]');
  assert.equal(await ming.locator('h1').textContent(), '歡迎'); assert.equal(await ming.inputValue('#name'), '阿明', 'the name survives a change of language');
  await ming.waitForTimeout(600); await shot(ming, 'zh-setup'); await fits(ming, 'setup'); assert.deepEqual(await english(ming), []);
  await ming.click('#next'); assert.equal((await state(ming)).screen, 'home'); assert.equal(await ming.inputValue('#name'), '阿明'); assert.equal(await ming.evaluate(() => document.documentElement.lang + document.title), 'zh-Hant跑馬地');
  await fits(ming, 'home'); await shot(ming, 'zh-home'); assert.deepEqual(await english(ming), []);
  await ming.reload(); await ming.waitForSelector('#create'); assert.equal(await ming.locator('h1').textContent(), '跑馬地', 'asked only once');
  // the switch on the home screen
  await ming.click('#lang'); assert.equal(await ming.locator('h1').textContent(), 'Happy Valley'); await ming.reload(); await ming.waitForSelector('#create'); assert.equal(await ming.locator('h1').textContent(), 'Happy Valley'); await ming.click('#lang');
  console.log('  first visit, remembered choice and home switch');

  // one room, two languages; the English phone arrives by link on its first visit
  await ming.click('#create'); const { code } = await onScreen(ming, 'lobby');
  const ann = await phone(b, 'Ann', { width: 844, height: 390, lang: null, query: `?room=${code}&test=1`, fast: 1 });
  assert.equal((await state(ann)).screen, 'setup'); assert.equal(await ann.locator('[data-lang=en]').getAttribute('aria-pressed'), 'true'); await fits(ann, 'setup landscape'); await shot(ann, 'en-setup-landscape');
  assert.equal(await ann.locator('#name').count(), 0, 'the name is asked for on the next screen, with the jacket'); await ann.click('#next'); await onScreen(ann, 'dressing'); await fits(ann, 'joining landscape'); await ann.fill('#name', 'Ann'); await ann.click('#joinrace'); await onScreen(ann, 'lobby');
  const kit = await phone(b, 'Kit', { width: 844, height: 390, lang: 'zh', query: `?room=${code}&test=1` }); await onScreen(kit, 'lobby'); // a returning Chinese player with no name
  await until(ming, s => s.riders.length === 3, 'three riders');
  assert.ok((await ming.locator('#riders').textContent()).includes('騎師')); assert.ok((await ann.locator('#riders').textContent()).includes('Rider'), 'a rider with no name is shown in each phone’s own language');
  await fits(ming, 'lobby'); await fits(kit, 'lobby landscape'); assert.deepEqual(await english(ming, 'Ann'), []); assert.equal(await chinese(ann), false);
  await readyAll([ming, ann, kit]); await shot(ming, 'zh-lobby'); await shot(kit, 'zh-lobby-landscape');
  await ming.click('#start'); await Promise.all([ming, ann, kit].map(p => onScreen(p, 'countdown')));
  assert.deepEqual(await english(ming, 'Ann'), []); assert.equal(await chinese(ann), false); await fits(ming, 'entries'); await shot(ming, 'zh-countdown');
  await Promise.all([ming, ann, kit].map(p => onScreen(p, 'race', 40000))); await drive(ming, 2); await drive(ann, 1); await drive(kit, 3);
  const said = new Set(), end = Date.now() + 150000; let shots = 0;
  while (Date.now() < end) { const s = await state(ming); if (s.screen !== 'race') break; said.add(await ming.locator('#bubble').textContent()); said.add(await kit.locator('#bubble').textContent());
    if (!shots && s.me.s > 260) { shots = 1; await fits(ming, 'race'); await oneLine(ming, '#eff span, #wh span, #wh small', 'controls'); assert.deepEqual(await english(ming, 'Ann'), []); assert.equal(await chinese(ann), false); await shot(ming, 'zh-race'); await shot(kit, 'zh-race-landscape'); }
    if (shots === 1 && s.me.s > 560) { shots = 2; await shot(kit, 'zh-sign'); await ming.keyboard.press('ArrowUp'); }
    await ming.waitForTimeout(150); }
  assert.ok([...said].every(t => !t || /[\u4e00-\u9fff]/.test(t)), 'the horse only speaks Chinese: ' + [...said].join(' ')); console.log('  the horse said:', [...said].join(' '));
  const r = await Promise.all([ming, ann, kit].map(p => onScreen(p, 'result', 150000))); assert.equal(new Set(r.map(s => s.result.join())).size, 1, 'same result');
  assert.deepEqual(await english(ming, 'Ann'), []); assert.equal(await chinese(ann), false); await fits(ming, 'result'); await shot(ming, 'zh-result');
  console.log('  Chinese and English phones: one race, same result, each in its own language');

  // a cup in both languages, at the real speed: opening, pick, table and podium
  // what the race was worth, and the career page, in both languages
  const two = [ming, ann]; for (const p of two) { if (!await p.locator('#on').count()) continue; await p.click('#on'); await onScreen(p, 'after'); const zh = p === ming, name = zh ? 'Chinese' : 'English', look = async what => { await fits(p, `${what} (${name})`); if (zh) assert.deepEqual(await english(ming, 'Ann'), [], what); else assert.equal(await chinese(ann), false, what); await shot(p, `${zh ? 'zh' : 'en'}-${what}`); };
    await look('after'); await p.click('#career'); await onScreen(p, 'career'); await look('career'); await p.click('#back'); await onScreen(p, 'after'); }
  await Promise.all([...two, kit].map(p => onward(p)));
  await kit.click('#back'); await Promise.all(two.map(p => onScreen(p, 'lobby'))); await until(ming, s => s.riders.length === 2, 'two riders');
  const host = await ming.locator('#games').count() ? ming : ann; await choose(host, { game: 3 });
  // screens that move on by themselves are looked at with the phones' clocks stopped: a picture takes seconds to take here
  const check = async (name, extra = []) => {
    await Promise.all(two.map(p => fast(p, 0)));
    await fits(ming, `${name} (Chinese)`); await fits(ann, `${name} (English)`); assert.deepEqual(await english(ming, 'Ann', ...extra), [], name); assert.equal(await chinese(ann), false, name);
    await shot(ming, `zh-${name}`); await shot(ann, `en-${name}-landscape`);
    await ming.setViewportSize({ width: 844, height: 390 }); await ming.waitForTimeout(500); await fits(ming, `${name} (Chinese, on its side)`); await shot(ming, `zh-${name}-landscape`); await ming.setViewportSize({ width: 360, height: 640 });
    await Promise.all(two.map(p => fast(p, 1)));
  };
  await check('cup-lobby');
  await host.evaluate(() => window.__hv.send({ k: 'test', speed: 1, close: 1 }));
  await (await readyAll(two)).click('#start');
  await Promise.all(two.map(p => onScreen(p, 'opening'))); await check('opening');
  for (const p of two) await toPick(p);
  for (let race = 0; race < 3; race++) {
    await Promise.all(two.map(p => onScreen(p, 'pick', 60000)));
    if (race < 2) await check(`pick-${race + 1}`);
    await pick(ming); await pick(ann);
    await Promise.all(two.map(p => onScreen(p, 'countdown'))); assert.deepEqual(await english(ming, 'Ann'), []); assert.equal(await chinese(ann), false);
    if (!race) await check('cup-countdown');
    await Promise.all(two.map(p => onScreen(p, 'race', 40000))); await drive(ming, 2); await drive(ann, 2);
    if (race === 0) { // a close finish, forced by the test server: the photo in both languages
      await Promise.all(two.map(p => p.waitForFunction(() => { if (window.__hv.state().screen !== 'photo') return false; window.__fast = 0; return true; }, null, { polling: 50, timeout: 200000 })));
      assert.ok(/影相定第一/.test(await ming.locator('#tagword').textContent())); assert.equal(await ann.locator('#tagword').textContent(), 'Photo for 1st'); assert.deepEqual(await english(ming, 'Ann'), []); assert.equal(await chinese(ann), false);
      await shot(ming, 'zh-photo'); await shot(ann, 'en-photo-landscape'); await Promise.all(two.map(p => fast(p, 1)));
    }
    await Promise.all(two.map(p => onScreen(p, 'result', 200000))); await check(`cup-result-${race + 1}`);
    await Promise.all(two.map(p => onScreen(p, 'table', 30000))); await ming.waitForTimeout(2000); await check(`table-${race + 1}`);
    for (const p of two) await p.click('#nextrace');
  }
  await Promise.all(two.map(atPodium));
  const labels = p => p.locator('#podiumtags').innerText();
  assert.ok(!/[A-Za-z]{2,}/.test((await labels(ming)).replace(/Ann/g, '')), 'podium in Chinese'); assert.ok(!/[\u4e00-\u9fff]/.test((await labels(ann)).replace(/阿明/g, '')), 'podium in English'); await check('podium');
  await Promise.all(two.map(p => onward(p, 'final'))); await check('final');
  console.log('  a cup in both languages: opening, pick, table, podium and final table');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
