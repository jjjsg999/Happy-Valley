// Every word the player reads is here, in each language. Add a key to one language and the unit tests ask for the others.
// After changing the Chinese, run scripts/font-zh.sh so that the display font has every character. Terms: docs/GLOSSARY.md
import { TRACK } from '../shared/race.js';

const toGo = s => Math.max(0, Math.ceil(TRACK.len - s));

const en = {
  welcome: 'Welcome', next: 'Continue', comma: ', ', signSprint: 'SPRINT', signFinish: 'FINISH',
  title: 'Happy Valley', tagline: 'Set your effort and leave it there. Watch the pack, find your spot, pick your moment.',
  nameLabel: 'Your name', namePlaceholder: 'Up to 12 letters', defaultName: 'Rider',
  create: 'Create a race', join: 'Join a race', alone: 'Ride alone', codeLabel: 'Race code', joinGo: 'Join', home: 'Home', connecting: 'Connecting…',
  badCode: 'A race code is four letters (no I or O).', noRace: 'There is no race with that code.', full: 'That race is full. Four riders is the limit.',
  noServer: 'Cannot reach the race server. Check your connection, or ride alone.', lost: 'Connection lost. Trying again…',
  lobby: 'Your race', aloneLobby: 'Ride alone', shareHint: 'Friends scan this, open the link, or type the code.', copy: 'Copy link', copied: 'Link copied', copyFail: 'Copy the address bar instead',
  pick: 'Pick your horse', ready: 'I am ready', readyOn: '✓ Ready', notReady: 'Not ready yet', start: 'Start race', waitHost: 'Waiting for the host to start', waitReady: 'Waiting for everyone to be ready',
  running: 'A race is running. You are in the next one.', you: 'you', host: 'host', isReady: 'ready', isAway: 'away', isRacing: 'racing', choosing: 'choosing', empty: 'Open place',
  styles: { leader: ['Leader', 'Happy in the first two'], stalker: ['Stalker', 'Happy in 3rd to 5th'], closer: ['Closer', 'Happy behind other horses'] },
  entries: 'The runners', gate: 'Gate', go: 'And they’re off!', sprint: 'Sprint point!', winner: 'Winner!',
  horses: ['Morning Star', 'Jade Lantern', 'Copper Kettle', 'Night Ferry', 'Lucky Plum', 'Silver Wok', 'Harbour Mist', 'Red Envelope', 'Bamboo Flyer', 'Paper Kite'],
  effort: ['Rein in', 'Settle', 'Press', 'Drive'], effortLabel: 'Effort', stamina: 'Stamina', heart: 'Heart', whip: 'Whip', left: n => `${n} left`, moveLeft: 'Move left', moveRight: 'Move right',
  toGo: s => `${toGo(s)} m to go`,
  ord: n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'),
  canvas: '3D horse race seen from behind your horse',
  result: 'Result', won: 'You won!', placed: p => `You finished ${p}`, again: 'Race again', noTime: 'no time', seconds: t => `${t.toFixed(2)} s`,
  tip: (pct, stamina, rank) => `Your horse was happy for ${pct}% of the run-up. ` + (pct < 45 ? 'Spend longer in its favourite spot to fill Heart.' : stamina > 14 ? `You had ${stamina} stamina unused: go to Drive sooner.` : stamina < 1 && rank > 3 ? 'It ran out of stamina: settle earlier, or wait a little longer to Drive.' : 'Well judged. Try another style.'),
  mood: { won: 'We won!', done: 'Good run', letGo: 'Let me go!', flying: 'Flying!', holdOn: 'Hold on…', boxed: 'Boxed in!', happy: 'Happy here', forward: 'Too far forward for me', shelter: 'I want shelter', back: 'Too far back for me', ease: 'Ease off a little', ready: 'Ready' },
  shouts: { 'Too soon!': 'Too soon!', 'Go!': 'Go!', 'I\u2019m finished\u2026': 'I’m finished…', 'Too fast!': 'Too fast!', 'Ouch!': 'Ouch!' }, // keys are what the race rules say
};

const zh = {
  welcome: '歡迎', next: '繼續', comma: '、', signSprint: '衝刺', signFinish: '終點',
  title: '跑馬地', tagline: '定好力度就放手，不用連按。看清馬群，搶好位置，把握時機。',
  nameLabel: '你的名字', namePlaceholder: '最多 12 個字', defaultName: '騎師',
  create: '開新賽事', join: '加入賽事', alone: '單人比賽', codeLabel: '賽事代碼', joinGo: '加入', home: '主頁', connecting: '連接中……',
  badCode: '賽事代碼是四個英文字母（不含 I 和 O）。', noRace: '找不到這個代碼的賽事。', full: '這場賽事已滿，最多四位騎師。',
  noServer: '連接不到賽事伺服器。請檢查連線，或選擇單人比賽。', lost: '連線中斷，正在重新連接……',
  lobby: '你的賽事', aloneLobby: '單人比賽', shareHint: '朋友可掃描 QR Code、打開連結，或輸入代碼。', copy: '複製連結', copied: '已複製連結', copyFail: '請改為複製網址',
  pick: '選擇你的馬', ready: '我準備好了', readyOn: '✓ 已準備', notReady: '未準備好', start: '開始比賽', waitHost: '等待房主開始比賽', waitReady: '等待所有騎師準備好',
  running: '比賽進行中，你會參加下一場。', you: '你', host: '房主', isReady: '已準備', isAway: '暫離', isRacing: '比賽中', choosing: '選馬中', empty: '空位',
  styles: { leader: ['領放', '喜歡跑在頭兩位'], stalker: ['跟前', '喜歡排第三至五'], closer: ['後上', '喜歡躲在馬群後'] },
  entries: '出賽馬匹', gate: '檔位', go: '開閘！', sprint: '衝刺！', winner: '勝出！',
  horses: ['晨星', '翡翠燈籠', '銅壺', '夜渡輪', '幸運梅', '銀鑊', '海港薄霧', '紅封包', '翠竹飛馬', '紙鳶'],
  effort: ['收韁', '留力', '加速', '全力'], effortLabel: '力度', stamina: '體力', heart: '鬥心', whip: '揮鞭', left: n => `剩 ${n} 次`, moveLeft: '向左', moveRight: '向右',
  toGo: s => `尚餘 ${toGo(s)} 米`,
  ord: n => `第 ${n} 名`,
  canvas: '從馬匹後方觀看的 3D 賽馬',
  result: '賽果', won: '你贏了！', placed: p => `你獲得${p}`, again: '再賽一場', noTime: '沒有時間', seconds: t => `${t.toFixed(2)} 秒`,
  tip: (pct, stamina, rank) => `衝刺前，你的馬有 ${pct}% 的時間跑得舒服。` + (pct < 45 ? '讓牠多留在喜歡的位置，鬥心才會儲滿。' : stamina > 14 ? `還剩 ${stamina} 點體力：下次早一點出全力。` : stamina < 1 && rank > 3 ? '體力耗盡了：早段多留力，或遲一點才出全力。' : '時機掌握得好。試試另一種跑法吧。'),
  mood: { won: '我們贏了！', done: '跑得不錯', letGo: '讓我衝！', flying: '飛起來了！', holdOn: '撐住……', boxed: '被困住了！', happy: '這位置真舒服', forward: '跑得太前了', shelter: '想躲在馬群後', back: '落得太後了', ease: '放鬆一點', ready: '準備好了' },
  shouts: { 'Too soon!': '太早了！', 'Go!': '衝啊！', 'I\u2019m finished\u2026': '沒力了……', 'Too fast!': '太快了！', 'Ouch!': '哎喲！' },
};

export const TEXT = { en, zh }, LANGUAGES = { zh: '繁體中文', en: 'English' }, HTML_LANG = { zh: 'zh-Hant', en: 'en' };
export let T = en, language = 'en';
export function useLanguage(k) { language = TEXT[k] ? k : 'en'; T = TEXT[language]; return language; }
// What to offer first: any Chinese phone gets Chinese, everyone else English.
export const guessLanguage = list => /^zh\b/i.test((list && list[0]) || '') ? 'zh' : 'en';

export function mood(h) { // what the horse is saying, as in the prototype
  const m = T.mood, left = TRACK.len - h.s, [a, b] = h.st.zone;
  if (h.done) return h.rank === 1 ? m.won : m.done;
  if (h.sayT > 0) return T.shouts[h.say] || h.say;
  if (left <= TRACK.sprint) return h.effort < 3 ? m.letGo : h.heart > 0 && h.stamina > 0 ? m.flying : m.holdOn;
  if (h.blocked) return m.boxed;
  if (h.happy) return m.happy;
  if (a >= 5) return h.cover ? m.forward : m.shelter;
  return h.rank < a ? m.forward : h.rank > b ? m.back : m.ease;
}
