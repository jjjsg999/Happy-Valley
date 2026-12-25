// A group's own race, reached by a private link and with no code: straight in with the name chosen in J Games Library, the QR code for a friend,
// a reload, the same person on a second phone, the way back from the front page, a fifth person, and a computer as the big screen.
import assert from 'node:assert/strict';
import { roomOf } from '../../src/shared/group.js';
import { VERSION } from '../../src/shared/protocol.js';
import { server, browser, phone, state, until, onScreen, shot, readyAll, choose, drive, sleep, errors, URL_ } from './lib.mjs';

const stop = await server(), b = await browser(), small = { width: 240, height: 420 };
const key = Array.from({ length: 12 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join(''), link = (rest = '') => ({ query: `?test=1#g.${key}${rest}` });
const names = s => s.riders.map(r => r.name), as = (id, name) => link(`.${id}.${encodeURIComponent(name)}`);
// A rider without a picture: this machine cannot draw five phones at once.
const line = async (person, name) => { const ws = new WebSocket(`${URL_.replace('http', 'ws')}/ws/${await roomOf(key)}`); await new Promise((r, e) => { ws.onopen = r; ws.onerror = e; }); ws.send(JSON.stringify({ k: 'join', v: VERSION, name, style: 'leader', token: `line-${person}-00000`, create: false, person })); const t = setInterval(() => ws.send('{"k":"ping","c":1}'), 5000); return () => { clearInterval(t); ws.close(); }; };
const tv = p => p.evaluate(() => window.__hv.screen());
const see = async (p, fn, what, timeout = 60000) => { const end = Date.now() + timeout; let s; while (Date.now() < end) { s = await tv(p).catch(() => null); if (s && fn(s)) return s; await sleep(100); } assert.fail(`the big screen: timed out waiting for ${what}`); };
try {
  // ---- straight in ----
  const ann = await phone(b, 'Ann', { width: 390, height: 844, ...as(1, '阿安') }); let s = await onScreen(ann, 'lobby');
  assert.deepEqual(names(s), ['阿安']); assert.ok(s.riders[0].host); assert.equal(await ann.textContent('#roomcode'), 'Our race'); assert.equal(await ann.locator('.code').count(), 0, 'no code');
  assert.equal(await ann.evaluate(() => location.hash), `#g.${key}`, 'the name does not stay in the address'); assert.match(await ann.getAttribute('.qr', 'aria-label'), new RegExp(`/#g\\.${key}$`)); await sleep(700); await shot(ann, 'group-lobby');
  const ben = await phone(b, 'Ben', { ...small, ...as(2, 'Ben') }); s = await until(ann, q => q.riders?.length === 2, 'Ben in the same race'); assert.deepEqual(names(s), ['阿安', 'Ben']);
  assert.equal((await state(ben)).role, 'jockey');

  // ---- the first visit asks for a language only, and goes on by itself ----
  const cat = await phone(b, 'Cat', { ...small, ...as(3, '嘉欣'), lang: null, locale: 'zh-HK' }); await onScreen(cat, 'setup'); assert.equal(await cat.locator('#name').count(), 0, 'the name is known'); await cat.click('#next'); await onScreen(cat, 'lobby');
  assert.equal(await cat.textContent('#roomcode'), '我們的賽事'); await cat.click('#back'); await until(ann, q => q.riders.length === 2, 'Cat gone'); await cat.context().close(); const hangUp = await line(3, '嘉欣');

  // ---- a friend scans the QR code: the phone does not know who they are ----
  const dan = await phone(b, 'Dan', { ...small, ...link() }); await onScreen(dan, 'dressing'); await dan.fill('#name', 'Dan'); await dan.click('#joinrace'); await onScreen(dan, 'lobby');
  s = await until(ann, q => q.riders.length === 4, 'four riders'); assert.deepEqual(names(s), ['阿安', 'Ben', '嘉欣', 'Dan']);

  // ---- a fifth person ----
  await dan.click('#back'); await onScreen(dan, 'home'); await dan.context().close(); const danAgain = await line(4, 'Dan'); await until(ann, q => q.riders.length === 4, 'four again');
  const eve = await phone(b, 'Eve', { ...small, ...as(5, 'Eve') }); await until(eve, q => /full/.test(q.note), 'the message that it is full'); assert.equal((await state(eve)).screen, 'home'); assert.equal(await eve.textContent('#ours'), 'Join our race');
  hangUp(); await until(ann, q => q.riders.length === 3, 'a place free'); await eve.click('#ours'); await onScreen(eve, 'lobby'); assert.equal((await state(eve)).riders.length, 4);
  await eve.click('#back'); await onScreen(eve, 'home'); await eve.context().close(); danAgain(); await until(ann, q => q.riders.length === 2, 'only Ann and Ben');

  // ---- the front page knows the group ----
  await ann.click('#back'); await onScreen(ann, 'home'); assert.equal(await ann.evaluate(() => location.hash), ''); assert.match(await ann.getAttribute('#library', 'href'), new RegExp(`j-games-library.*#g\\.${key}$`)); await sleep(500); await shot(ann, 'group-home');
  await ann.goto(`${URL_}/?test=1`); await onScreen(ann, 'home'); await ann.click('#ours'); s = await onScreen(ann, 'lobby'); assert.deepEqual(names(s), ['Ben', '阿安']); assert.ok(s.riders[0].host, 'the host role went on to the next');

  // ---- a computer as the big screen, with no code to type ----
  const pc = await phone(b, 'computer', { width: 1280, height: 720, touch: false }); assert.equal(await pc.locator('#ours').count(), 0, 'a computer that knows no group sees the ordinary front page'); await pc.evaluate(h => { location.hash = h; }, `#g.${key}.tv`); await see(pc, q => q.at === 'wait', 'the waiting room'); await sleep(800); await shot(pc, 'group-screen');
  assert.equal(await pc.evaluate(() => location.hash), `#g.${key}.tv`); assert.equal(await pc.locator('.join .code').count(), 0); assert.match(await pc.textContent('.join'), /J Games/); assert.deepEqual((await tv(pc)).lobby.riders.map(r => r.name), ['Ben', '阿安']);
  await until(ann, () => ann.evaluate(() => /big screen is on/i.test(document.querySelector('#screentip')?.textContent)), 'the phone to know of the screen');
  await pc.reload(); await see(pc, q => q.at === 'wait' && q.lobby.riders.length === 2, 'the waiting room after a reload'); await pc.context().close(); // races on the big screen are in screen.mjs. This machine cannot draw one and two phones quickly enough

  // ---- a race: a reload, and then a second phone, come back to the same horse ----
  await choose((await state(ann)).riders.find(q => q.host).name === 'Ben' ? ben : ann, { course: 'shatin1600' }); // a longer race, for a slow machine
  await (await readyAll([ann, ben])).click('#start'); await onScreen(ben, 'race', 60000); await drive(ann, 2);
  const mine = (await state(ben)).index; await ben.reload(); s = await onScreen(ben, 'race', 60000); assert.equal(s.index, mine, 'the same horse after a reload');
  const ben2 = await phone(b, 'Ben, second phone', { ...small, ...as(2, 'Ben') }); s = await until(ben2, q => q.index !== undefined && ['race', 'replay', 'photo', 'result'].includes(q.screen), 'its race', 90000); assert.equal(s.index, mine, 'the same horse on another phone');
  await until(ben, q => q.screen === 'home' && /another phone/.test(q.note), 'the first phone to be told'); assert.equal(s.riders.length, 2, 'still two riders'); await ben.context().close();
  await onScreen(ann, 'result', 150000); await ann.click('#again'); s = await onScreen(ann, 'lobby'); assert.equal(s.code, (await state(ben2)).code);
  // ---- races with a code are as they were ----
  await ann.click('#back'); await onScreen(ann, 'home'); await ann.click('#create'); s = await onScreen(ann, 'lobby'); assert.match(s.code, /^[A-Z]{4}$/); assert.equal(await ann.textContent('#roomcode'), s.code); assert.equal(s.riders.length, 1);
  assert.deepEqual(errors, []); console.log('group: straight in, QR code, full, front page, big screen, reload and second phone all as they should be');
} finally { await b.close(); stop(); }
