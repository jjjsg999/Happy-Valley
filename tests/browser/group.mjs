// A group's own race, reached by a private link and with no code: straight in with the name chosen in J Games Library, the guest link that is shared and
// what a guest's phone may never hold (the group's key), a reload, the same person on a second phone, the way back from the front page, a fifth person, and a computer as the big screen.
import assert from 'node:assert/strict';
import qrcode from 'qrcode-generator';
import { roomOf } from '../../src/shared/group.js';
import { VERSION } from '../../src/shared/protocol.js';
import { server, browser, phone, state, until, onScreen, shot, readyAll, choose, drive, sleep, errors, URL_ } from './lib.mjs';

const stop = await server(), b = await browser(), small = { width: 240, height: 420, pictures: 3 };
const key = Array.from({ length: 12 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join(''), link = (rest = '') => ({ query: `?test=1#g.${key}${rest}` });
const room = (await roomOf(key)).slice(2), guest = (rest = '') => ({ query: `?test=1#r.${room}${rest}` });
const names = s => s.riders.map(r => r.name), as = (id, name) => link(`.${id}.${encodeURIComponent(name)}`);
// A rider without a picture: this machine cannot draw five phones at once.
const line = async (person, name) => { const ws = new WebSocket(`${URL_.replace('http', 'ws')}/ws/${await roomOf(key)}`); await new Promise((r, e) => { ws.onopen = r; ws.onerror = e; }); ws.send(JSON.stringify({ k: 'join', v: VERSION, name, style: 'leader', token: `line-${person}-00000`, create: false, person })); const t = setInterval(() => ws.send('{"k":"ping","c":1}'), 5000); return () => { clearInterval(t); ws.close(); }; };
const tv = p => p.evaluate(() => window.__hv.screen());
const see = async (p, fn, what, timeout = 60000) => { const end = Date.now() + timeout; let s; while (Date.now() < end) { s = await tv(p).catch(() => null); if (s && fn(s)) return s; await sleep(100); } assert.fail(`the big screen: timed out waiting for ${what}`); };
// Where a page shows or keeps the group's key: on screen (hidden text, links and labels too), in the address, or in its storage.
const leaks = p => p.evaluate(k => Object.entries({ page: document.documentElement.outerHTML, address: location.href, local: JSON.stringify({ ...localStorage }), session: JSON.stringify({ ...sessionStorage }) }).filter(([, t]) => t.includes(k)).map(([w]) => w), key);
// The squares of the QR code itself, compared with those of the address it should hold.
const squares = url => { const q = qrcode(0, 'M'); q.addData(url); q.make(); return /<path d="([^"]+)"/.exec(q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }))[1]; };
const qrIs = async (p, url) => assert.equal(await p.getAttribute('.qr svg path', 'd'), squares(url), `the QR code holds ${url}`);
try {
  // ---- straight in ----
  const ann = await phone(b, 'Ann', { width: 390, height: 844, ...as(1, '阿安') }); let s = await onScreen(ann, 'lobby');
  assert.deepEqual(names(s), ['阿安']); assert.ok(s.riders[0].host); assert.equal(await ann.textContent('#roomcode'), 'Our race'); assert.equal(await ann.locator('.code').count(), 0, 'no code');
  // ---- what is shared is the guest link: the QR code, the copied link and the address, which the browser's own Share button sends ----
  const shared = `${URL_}/#r.${room}`; assert.equal(await ann.evaluate(() => location.hash), `#r.${room}`, 'neither the key nor the name stays in the address'); assert.equal(await ann.getAttribute('.qr', 'aria-label'), shared); await qrIs(ann, shared);
  await ann.context().grantPermissions(['clipboard-read', 'clipboard-write']); await ann.click('#copy'); await until(ann, () => ann.evaluate(async t => await navigator.clipboard.readText() === t, shared), 'the guest link on the clipboard'); assert.deepEqual(await leaks(ann), ['local'], 'the group’s own phone remembers the key and shows it nowhere'); await sleep(700); await shot(ann, 'group-lobby');
  const ben = await phone(b, 'Ben', { ...small, ...as(2, 'Ben') }); s = await until(ann, q => q.riders?.length === 2, 'Ben in the same race'); assert.deepEqual(names(s), ['阿安', 'Ben']);
  assert.equal((await state(ben)).role, 'jockey');

  // ---- the first visit asks for a language only, and goes on by itself ----
  const cat = await phone(b, 'Cat', { ...small, ...as(3, '嘉欣'), lang: null, locale: 'zh-HK' }); await onScreen(cat, 'setup'); assert.equal(await cat.locator('#name').count(), 0, 'the name is known'); await cat.click('#next'); await onScreen(cat, 'lobby');
  assert.equal(await cat.textContent('#roomcode'), '我們的賽事'); await cat.click('#back'); await until(ann, q => q.riders.length === 2, 'Cat gone'); await cat.context().close(); const hangUp = await line(3, '嘉欣');

  // ---- a friend scans the QR code: asked for a name and a jacket, then in. Nothing of the group's stays on the phone ----
  const dan = await phone(b, 'Dan', { width: 390, height: 844, ...guest() }); await onScreen(dan, 'dressing'); assert.equal(await dan.locator('#mains').count(), 1); assert.deepEqual(await leaks(dan), []); await dan.fill('#name', 'Dan'); await dan.click('#joinrace'); await onScreen(dan, 'lobby');
  s = await until(ann, q => q.riders.length === 4, 'four riders'); assert.deepEqual(names(s), ['阿安', 'Ben', '嘉欣', 'Dan']);
  const plain = async (what, screen) => { assert.equal((await state(dan)).screen, screen); assert.deepEqual(await leaks(dan), [], `no key ${what}`); assert.equal(await dan.evaluate(() => localStorage.getItem('hv-group')), null, `no group ${what}`); assert.equal(await dan.locator('#ours, #library').count(), 0); assert.ok(!/J Games|All games/.test(await dan.textContent('#panel')), `nothing about the library ${what}`); };
  await plain('in the waiting room', 'lobby'); assert.match(await dan.textContent('#panel'), /Another friend can scan this/); await qrIs(dan, shared); await sleep(700); await shot(dan, 'group-guest');
  await dan.reload(); s = await onScreen(dan, 'lobby'); assert.deepEqual(names(s), ['阿安', 'Ben', '嘉欣', 'Dan'], 'a reload comes straight back, as the same rider'); await plain('after a reload', 'lobby');

  // ---- a fifth person ----
  await dan.click('#back'); await onScreen(dan, 'home'); await plain('on the front page', 'home'); await dan.goto('about:blank'); await dan.goto(`${URL_}/?test=1`); await onScreen(dan, 'home'); await plain('on the next visit', 'home'); await dan.context().close(); const danAgain = await line(4, 'Dan'); await until(ann, q => q.riders.length === 4, 'four again');
  const eve = await phone(b, 'Eve', { ...small, ...as(5, 'Eve') }); await until(eve, q => /full/.test(q.note), 'the message that it is full'); assert.equal((await state(eve)).screen, 'home'); assert.equal(await eve.textContent('#ours'), 'Join our race');
  hangUp(); await until(ann, q => q.riders.length === 3, 'a place free'); await eve.click('#ours'); await onScreen(eve, 'lobby'); assert.equal((await state(eve)).riders.length, 4);
  await eve.click('#back'); await onScreen(eve, 'home'); await eve.context().close(); danAgain(); await until(ann, q => q.riders.length === 2, 'only Ann and Ben');

  // ---- the front page knows the group ----
  await ann.click('#back'); await onScreen(ann, 'home'); assert.equal(await ann.evaluate(() => location.hash), ''); assert.match(await ann.getAttribute('#library', 'href'), new RegExp(`j-games-library.*#g\\.${key}$`)); await sleep(500); await shot(ann, 'group-home');
  // ---- a phone of the group opens its own guest link: it is still that person ----
  await Promise.all([ann.waitForEvent('load'), ann.evaluate(h => { location.hash = h; }, `#r.${room}`)]); s = await until(ann, q => q.screen === 'lobby' && q.riders?.length === 2, 'the race again, by the guest link'); assert.deepEqual(names(s), ['Ben', '阿安']);
  const again = await phone(b, 'Ann, second phone', { ...small, ...as(1, '阿安') }); await onScreen(again, 'lobby'); await until(ann, q => q.screen === 'home' && /another phone/.test(q.note), 'the first phone to be told: the guest link had kept her number'); assert.equal((await state(again)).riders.length, 2); await again.click('#back'); await onScreen(again, 'home');
  // ---- a phone of another group is a guest here, and keeps its own group ----
  const other = 'zzzz2222yyyy'; await again.evaluate(k => localStorage.setItem('hv-group', JSON.stringify({ key: k, person: { id: 1, name: 'Zoe' } })), other); await again.goto('about:blank'); await again.goto(`${URL_}/${guest().query}`); await onScreen(again, 'dressing'); await again.fill('#name', 'Zoe'); await again.click('#joinrace'); await onScreen(again, 'lobby');
  assert.deepEqual(await leaks(again), []); await again.click('#back'); await onScreen(again, 'home'); assert.match(await again.getAttribute('#library', 'href'), new RegExp(`#g\\.${other}$`)); await again.context().close();
  await ann.goto('about:blank'); await ann.goto(`${URL_}/?test=1`); await onScreen(ann, 'home'); await ann.click('#ours'); s = await onScreen(ann, 'lobby'); assert.deepEqual(names(s), ['Ben', '阿安']); assert.ok(s.riders[0].host, 'the host role went on to the next');

  // ---- a computer as the big screen, with no code to type ----
  const pc = await phone(b, 'computer', { width: 1280, height: 720, touch: false }); assert.equal(await pc.locator('#ours').count(), 0, 'a computer that knows no group sees the ordinary front page'); await pc.evaluate(h => { location.hash = h; }, `#g.${key}.tv`); await see(pc, q => q.at === 'wait', 'the waiting room'); await sleep(800); await shot(pc, 'group-screen');
  assert.equal(await pc.evaluate(() => location.hash), `#r.${room}.tv`, 'a television shows its address bar to the whole room'); await qrIs(pc, `${URL_}/?test=1#r.${room}`); assert.deepEqual(await leaks(pc), ['local']); assert.equal(await pc.locator('.join .code').count(), 0); assert.match(await pc.textContent('.join'), /J Games/); assert.deepEqual((await tv(pc)).lobby.riders.map(r => r.name), ['Ben', '阿安']);
  await until(ann, () => ann.evaluate(() => /big screen is on/i.test(document.querySelector('#screentip')?.textContent)), 'the phone to know of the screen');
  await pc.reload(); await see(pc, q => q.at === 'wait' && q.lobby.riders.length === 2, 'the waiting room after a reload'); await pc.evaluate(() => localStorage.clear()); await pc.reload(); await see(pc, q => q.at === 'wait' && q.lobby.riders.length === 2, 'the waiting room on a computer that knows no group'); assert.deepEqual(await leaks(pc), []); await pc.context().close(); // races on the big screen are in screen.mjs. This machine cannot draw one and two phones quickly enough

  // ---- a race: a reload, and then a second phone, come back to the same horse ----
  await choose((await state(ann)).riders.find(q => q.host).name === 'Ben' ? ben : ann, { course: 'shatin1600' }); // a longer race, for a slow machine
  await (await readyAll([ann, ben])).click('#start'); await onScreen(ben, 'race', 60000); await drive(ann, 2);
  const mine = (await state(ben)).index; await ben.reload(); s = await onScreen(ben, 'race', 60000); assert.equal(s.index, mine, 'the same horse after a reload');
  const ben2 = await phone(b, 'Ben, second phone', { ...small, ...as(2, 'Ben') }); s = await until(ben2, q => q.index !== undefined && ['race', 'replay', 'photo', 'result'].includes(q.screen), 'its race', 90000); assert.equal(s.index, mine, 'the same horse on another phone');
  await until(ben, q => q.screen === 'home' && /another phone/.test(q.note), 'the first phone to be told'); assert.equal(s.riders.length, 2, 'still two riders'); await ben.context().close();
  await onScreen(ann, 'result', 150000); await ann.click('#again'); s = await onScreen(ann, 'lobby'); assert.equal(s.code, (await state(ben2)).code);
  // ---- races with a code are as they were ----
  await ann.click('#back'); await onScreen(ann, 'home'); await ann.click('#create'); s = await onScreen(ann, 'lobby'); assert.match(s.code, /^[A-Z]{4}$/); assert.equal(await ann.textContent('#roomcode'), s.code); assert.equal(s.riders.length, 1);
  assert.deepEqual(errors, []); console.log('group: straight in, guest link and no key in it, full, front page, big screen, reload and second phone all as they should be');
} finally { await b.close(); stop(); }
