// Names and jackets: chosen once and kept, the same on every phone and the big screen, on the right rider, with the longest names there can be.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, readyAll, joinByCode, createRace, choose, drive, sleep, errors } from './lib.mjs';
import { MAIN, CAP } from '../../src/client/jackets.js';
import { STABLE } from '../../src/shared/stable.js';
import { TEXT } from '../../src/client/text.js';

const stop = await server(), b = await browser(), small = { width: 320, height: 568, pictures: 3 }, pass = text => console.log(`  ok: ${text}`);
const wear = async (p, [a, c, k]) => { await p.click(`#mains [data-v="${a}"]`); await p.click(`#caps [data-v="${c}"]`); await p.click(`#patterns [data-v="${k}"]`); };
const cut = (p, sel) => p.locator(sel).evaluateAll(l => l.filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)); // names that did not fit
const LONG = ['MMMMMMMMMMMM', '跑馬地最快的大眼睛騎師啊', 'Wilhelmina W', '阿明'], J = [[3, 0, 0], [1, 5, 3], [1, 5, 3], [7, 0, 5]]; // two in the same jacket
try {
  // ---- choosing, and keeping it ----
  const ann = await phone(b, 'Ann', small); const first = (await state(ann)).jacket; assert.ok(Array.isArray(first), 'a first-time player is offered one'); await ann.fill('#name', LONG[0]); await ann.click('#dress'); await onScreen(ann, 'dressing');
  await wear(ann, [2, 3, 1]); assert.deepEqual((await state(ann)).jacket, [2, 0, 1], 'a cap of the jacket’s own colour turns white'); assert.equal(await ann.locator('#caps [aria-pressed=true]').getAttribute('data-v'), '0'); await wear(ann, J[0]); await shot(ann, 'names-dress'); assert.deepEqual(await cut(ann, '#worn'), []);
  await ann.click('#dressed'); await onScreen(ann, 'home'); await ann.reload(); await ann.waitForSelector('#create'); assert.deepEqual((await state(ann)).jacket, J[0], 'kept on this phone'); assert.equal(await ann.inputValue('#name'), LONG[0]); pass('a jacket is offered, chosen and kept');
  // ---- four phones and a big screen ----
  await ann.click('#create'); const { code } = await onScreen(ann, 'lobby'), rest = [];
  for (const k of [1, 2, 3]) { const p = await phone(b, LONG[k], { ...small, lang: k === 1 ? 'zh' : 'en', query: `?room=${code}&test=1`, join: false }); await onScreen(p, 'dressing'); await p.fill('#name', LONG[k]); await wear(p, J[k]); await p.click('#joinrace'); await onScreen(p, 'lobby'); rest.push(p); }
  const all = [ann, ...rest], pc = await phone(b, 'computer', { width: 960, height: 540, touch: false }), tv = () => pc.evaluate(() => window.__hv.screen()), see = async (f, what, ms = 120000) => { const end = Date.now() + ms; let s; while (Date.now() < end) { s = await tv(); if (s && f(s)) return s; await sleep(150); } assert.fail(`the big screen: ${what}`); };
  await pc.click('#watch'); await pc.fill('#watchcode', code); await pc.click('#watchgo'); await see(s => s.at === 'wait' && s.lobby.riders.length === 4, 'the waiting room'); await sleep(400); assert.deepEqual((await state(rest[2])).riders.map(r => r.jacket), J); for (const p of all) assert.deepEqual(await cut(p, '#riders .who'), [], 'every name fits in the waiting room'); await shot(rest[0], 'names-lobby'); await shot(pc, 'names-tv-wait');
  // changing it in the waiting room, from your own row
  await rest[2].click('#dress'); await onScreen(rest[2], 'dressing'); await wear(rest[2], [4, 3, 4]); await rest[2].click('#dressed'); await onScreen(rest[2], 'lobby'); await until(ann, s => s.riders[3].jacket[0] === 4, 'the new jacket on another phone'); J[3] = [4, 3, 4]; pass('four phones, two in the same jacket, and one who changes in the waiting room');
  // ---- the race: everybody sees the same jockey on the same horse in the same jacket ----
  await choose(ann, { course: 'valley1650' }); // The list of runners is up for only four seconds, and this machine may bring it to one phone when it is over on another. So each phone is read in one go, at the moment it shows it
  const runners = Promise.all(all.map(async p => (await p.waitForFunction(() => { const li = [...document.querySelectorAll('#entries li')]; if (document.body.dataset.screen !== 'countdown' || !li.length) return null; const who = li.map(e => e.querySelector('.who'));
    return { state: window.__hv.state(), list: li.map((e, i) => [who[i].textContent, e.querySelector('.horse').textContent, e.className]), cut: who.filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent) }; }, null, { timeout: 120000, polling: 50 })).jsonValue()));
  // The same for the race itself: what is on Ann's phone once she is well away, and on the big screen, is noted when it happens
  const going = ann.waitForFunction(() => { const q = window.__hv.state(); return document.body.dataset.screen === 'race' && q.me?.s > 80 && { words: document.querySelector('#stage').innerText, friends: document.querySelectorAll('#friends .jacket').length }; }, null, { timeout: 200000, polling: 50 }).then(h => h.jsonValue());
  const onTv = pc.waitForFunction(() => { const q = window.__hv.screen(); return q.at === 'race' && q.runners && q.raceT > 8 && { looks: q.looks, runners: q.runners, strip: [...document.querySelectorAll('.strip strong')].map(e => e.textContent) }; }, null, { timeout: 200000, polling: 50 }).then(h => h.jsonValue());
  await (await readyAll(all)).click('#start'); const seen = await runners, S = seen.map(q => q.state), roster = S[0].roster; for (const s of S) assert.deepEqual(s.roster.map(q => [q.name, q.horse, q.jockey, q.jacket]), roster.map(q => [q.name, q.horse, q.jockey, q.jacket]));
  for (const [i, q] of roster.entries()) { assert.equal(STABLE[q.horse], q.style); const k = q.human ? LONG.indexOf(q.name) : -1; for (const s of S) { assert.equal(s.looks[i].horse, q.horse); if (k >= 0) assert.deepEqual([s.looks[i].main, s.looks[i].second, s.looks[i].pattern], [MAIN[J[k][0]], CAP[J[k][1]], J[k][2]], `${q.name}'s jacket`); } }
  const { list } = seen[0]; assert.equal(list.length, 10); list.forEach(([who, horse, cls], i) => { const q = roster[i]; assert.equal(who, q.human ? q.name : TEXT.en.rivals[q.jockey]); assert.equal(horse, TEXT.en.horses[q.horse]); assert.equal(cls.includes('rider'), q.human); });
  for (const q of seen) assert.deepEqual(q.cut, [], 'every name fits in the list of runners'); await shot(rest[0], 'names-runners');
  await Promise.all(all.map((p, i) => drive(p, 1 + i % 3))); const t = await onTv; assert.deepEqual(t.looks.map(q => [q.horse, q.main, q.second, q.pattern]), S[0].looks.map(q => [q.horse, q.main, q.second, q.pattern]), 'and so does the big screen'); assert.deepEqual(t.runners.map(q => q.horse), roster.map(q => TEXT.en.horses[q.horse])); pass('the same jockey, horse and jacket on every phone and the big screen');
  const { words, friends } = await going; for (const horse of TEXT.en.horses) assert.ok(!words.includes(horse), `no horse's name on a phone in the race: ${horse}`); assert.equal(friends, 3); await shot(ann, 'names-race'); await shot(pc, 'names-tv-race'); assert.ok(t.strip.includes(LONG[1]));
  await ann.evaluate(() => window.__hv.send({ k: 'test', speed: 6 })); for (const p of all) { await onScreen(p, 'result', 120000); assert.deepEqual(await cut(p, '#order .who'), [], 'every name fits in the result'); } await shot(rest[0], 'names-result'); const rows = await ann.locator('#order li').evaluateAll(l => l.map(e => e.querySelector('.who').textContent)); const res = (await state(ann)).result; assert.deepEqual(rows, res.map(i => roster[i].human ? roster[i].name : TEXT.en.rivals[roster[i].jockey])); pass('names fit, and jockeys come first in the result');
  assert.deepEqual(errors, []); console.log('names: PASS');
} finally { await b.close(); stop(); }
