import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXT, useLanguage, guessLanguage, mood } from '../../src/client/text.js';
import * as text from '../../src/client/text.js';
import { makeRace, COURSES } from '../../src/shared/race.js';
import { zhChars } from '../../scripts/zh-chars.mjs';

const shape = (v, at = '') => v && typeof v === 'object' ? Object.keys(v).sort().flatMap(k => shape(v[k], `${at}.${k}`)) : [`${at}:${typeof v}${typeof v === 'function' ? v.length : ''}`];
test('both languages have exactly the same entries', () => assert.deepEqual(shape(TEXT.zh), shape(TEXT.en)));
test('no Chinese entry is empty or left in English', () => {
  const walk = (v, at) => { if (typeof v === 'string') { assert.ok(v.trim(), at); assert.ok(/[\u4e00-\u9fff]/.test(v) || ['.comma', '.stop', '.colon'].includes(at), `${at}: ${v}`); } else if (v && typeof v === 'object') for (const k in v) walk(v[k], `${at}.${k}`); };
  walk(TEXT.zh, '');
});
test('no simplified or Cantonese-only characters', () => { for (const c of '马骑赛选择开场组号队结终体连线显响师稳钟乐无为这个们还间时书长门问题嘅咗唔冇佢哋啲') assert.ok(!zhChars.includes(c), c); });
// Everything a language can say, with the numbers the glossary uses in its examples.
function said(t) {
  const out = [], walk = v => { if (typeof v === 'string') out.push(v); else if (typeof v === 'function') { for (const args of [[2, 3], [3], [62], [1], [-1]]) { try { walk(v(...args)); } catch {} } for (const g of Object.values(t.gates)) { try { walk(v(g)); } catch {} } } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(t); return out.join('\n').replaceAll('’', "'").replaceAll('\u00a0', ' ');
}
test('every line in docs/GLOSSARY.md is in the game, in both languages', () => {
  const md = readFileSync(new URL('../../docs/GLOSSARY.md', import.meta.url), 'utf8').split('Version 2 (suggested')[1], all = { en: said(TEXT.en), zh: said(TEXT.zh) };
  let rows = 0;
  const need = (lang, piece, row) => assert.ok(all[lang].includes(piece.trim().replaceAll('’', "'")), `${lang} is missing "${piece}" (${row})`);
  for (const line of md.split('\n').filter(l => l.startsWith('|') && !/^\|\s*(-|English \||Key \|)/.test(l))) {
    const cells = line.split('|').slice(1, -1).map(c => c.trim()), keyed = cells[0].startsWith('`'), [en, zh] = keyed ? cells.slice(1) : cells; rows++;
    if (/`(tuck|round)`/.test(cells[0])) { const k = cells[0].slice(1, -1); for (const [lang, t] of Object.entries(TEXT)) { const text = keyed && (lang === 'en' ? en : zh); for (const side of [1, -1]) need(lang, text.replace(lang === 'en' ? /left \/ right/ : /(向左|左邊) \/ (向右|右邊)/, (m, a, b) => lang === 'en' ? (side > 0 ? 'left' : 'right') : (side > 0 ? a : b)), k); assert.ok(t.coach[k]); } continue; }
    for (const [lang, cell] of [['en', en], ['zh', zh]]) for (const piece of keyed ? [cell] : cell.split(' / ')) need(lang, piece, cells[0]);
  }
  for (const name of /Horses: (.*)。|Horses: (.*)\./.exec(md).slice(1).find(Boolean).split(', ')) need('zh', name, 'horses');
  assert.ok(rows >= 55, `${rows} rows read`);
});
test('nothing tells a player what they did wrong', () => {
  const banned = { en: /too (soon|early|fast|late|far)|wrong|mistake(?!\b)|you failed|i[’']m finished/i, zh: /太早|太快|太遲|太後了|太前了|做錯|沒力了/ };
  for (const k in TEXT) assert.equal(said(TEXT[k]).split('\n').find(line => banned[k].test(line)), undefined, k);
});
test('the display font was cut with every character in use', () => {
  const cut = readFileSync(new URL('../../src/client/fonts/zh-chars.txt', import.meta.url), 'utf8'); const missing = [...zhChars].filter(c => !cut.includes(c));
  assert.deepEqual(missing, [], 'run scripts/font-zh.sh');
});
test('switching language changes what the horse says', () => {
  const h = makeRace([{ style: 'leader' }]).horses[0]; h.blocked = true;
  assert.equal(useLanguage('zh'), 'zh'); assert.equal(text.T.title, '跑馬地'); assert.equal(mood(h, COURSES.valley1200), '被困住了！'); assert.equal(text.coachLine('tuck', -1), '向右靠，躲到馬後面');
  assert.equal(useLanguage('nonsense'), 'en'); assert.equal(mood(h, COURSES.valley1200), 'Boxed in!'); assert.equal(text.coachLine('moveUp', 0, 'leader'), 'Let’s get to the front'); assert.equal(text.coachLine('moveUp', 0, 'closer'), 'Move up a little');
});
test('the first guess follows the phone', () => { assert.deepEqual([['zh-Hant-HK'], ['zh-TW'], ['zh'], ['en-SG', 'zh'], [], undefined].map(guessLanguage), ['zh', 'zh', 'zh', 'en', 'en', 'en']); });
