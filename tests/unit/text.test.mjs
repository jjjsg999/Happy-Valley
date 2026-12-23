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
  const walk = (v, at) => { if (typeof v === 'string') { assert.ok(v.trim(), at); assert.ok(/[\u4e00-\u9fff]/.test(v) || at === '.comma', `${at}: ${v}`); } else if (v && typeof v === 'object') for (const k in v) walk(v[k], `${at}.${k}`); };
  walk(TEXT.zh, '');
});
test('no simplified or Cantonese-only characters', () => { for (const c of '马骑赛选择开场组号队结终体连线显响师稳钟乐无为这个们还间时书长门问题嘅咗唔冇佢哋啲') assert.ok(!zhChars.includes(c), c); });
test('every shout in the race rules is translated', () => {
  const rules = readFileSync(new URL('../../src/shared/race.js', import.meta.url), 'utf8'), shouts = [...rules.matchAll(/say\(\w+, '((?:[^'\\]|\\.)*)'/g)].map(m => JSON.parse(`"${m[1]}"`));
  assert.ok(shouts.length >= 5); for (const s of shouts) for (const k in TEXT) assert.ok(TEXT[k].shouts[s], `${k}: ${s}`);
});
test('the display font was cut with every character in use', () => {
  const cut = readFileSync(new URL('../../src/client/fonts/zh-chars.txt', import.meta.url), 'utf8'); const missing = [...zhChars].filter(c => !cut.includes(c));
  assert.deepEqual(missing, [], 'run scripts/font-zh.sh');
});
test('switching language changes what the horse says', () => {
  const h = makeRace([{ style: 'leader' }]).horses[0]; h.say = 'Ouch!'; h.sayT = 1;
  assert.equal(useLanguage('zh'), 'zh'); assert.equal(text.T.title, '跑馬地'); assert.equal(mood(h, COURSES.classic), '哎喲！');
  assert.equal(useLanguage('nonsense'), 'en'); assert.equal(mood(h, COURSES.classic), 'Ouch!');
});
test('the first guess follows the phone', () => { assert.deepEqual([['zh-Hant-HK'], ['zh-TW'], ['zh'], ['en-SG', 'zh'], [], undefined].map(guessLanguage), ['zh', 'zh', 'zh', 'en', 'en', 'en']); });
