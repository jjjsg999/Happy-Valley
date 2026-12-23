// Every word the player reads is here, in each language. Add a key to one language and the unit tests ask for the others.
// After changing the Chinese, run scripts/font-zh.sh so that the display font has every character. Terms: docs/GLOSSARY.md
import { gradeAt } from '../shared/race.js';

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
  toGo: m => `${Math.max(0, Math.ceil(m))} m to go`,
  ord: n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'),
  canvas: '3D horse race seen from behind your horse',
  result: 'Result', won: 'You won!', placed: p => `You finished ${p}`, again: 'Race again', noTime: 'no time', seconds: t => `${t.toFixed(2)} s`,
  tip: (pct, stamina, rank) => `Your horse was happy for ${pct}% of the run-up. ` + (pct < 45 ? 'Spend longer in its favourite spot to fill Heart.' : stamina > 14 ? `You had ${stamina} stamina unused: go to Drive sooner.` : stamina < 1 && rank > 3 ? 'It ran out of stamina: settle earlier, or wait a little longer to Drive.' : 'Well judged. Try another style.'),
  mood: { won: 'We won!', done: 'Good run', letGo: 'Let me go!', flying: 'Flying!', holdOn: 'Hold on…', boxed: 'Boxed in!', happy: 'Happy here', forward: 'Too far forward for me', shelter: 'I want shelter', back: 'Too far back for me', ease: 'Ease off a little', ready: 'Ready' },
  shouts: { 'Too soon!': 'Too soon!', 'Go!': 'Go!', 'I\u2019m finished\u2026': 'I’m finished…', 'Too fast!': 'Too fast!', 'Ouch!': 'Ouch!' }, // keys are what the race rules say
  // version 2
  metres: n => `${n} m`, flat: 'Flat', upDown: 'Up then down', fullLap: 'A full lap',
  courses: { classic: ['The Classic', 'Suits anyone'], dash: ['The Dash', 'Suits a Leader'], hill: ['The Hill', 'Suits a Stalker'], long: ['The Long Run', 'Suits a Closer'] },
  modes: { normal: ['Normal', 'For everyone. Kind to mistakes.'], expert: ['Expert', 'Every mistake costs.'] },
  games: { single: 'Single race', 3: 'Cup of 3', 5: 'Cup of 5' }, gameLabel: 'Race or cup', courseLabel: 'Course', modeLabel: 'Mode',
  bigHeart: 'Big Heart!', someHeart: 'Some Heart', littleHeart: 'Little Heart', heartWas: n => `Heart ${n}`,
  pushNow: 'Push now!', letRoll: 'Let me roll',
  photo: 'Photo finish', margins: { nose: 'Nose', shortHead: 'Short head', head: 'Head', neck: 'Neck' }, by: (who, m) => `${who} by a ${m.toLowerCase()}`, skip: 'Tap to skip',
  praise: { happy: n => `Well ridden: your horse was happy for ${n}% of the run-up.`, heart: n => `Lovely: you reached the sprint point with ${n} Heart.`, top: () => 'A top-three finish, well done.', whip: () => 'Good: you saved your whip for the finish.', home: () => 'You brought your horse safely home.' },
  advice: { happy: 'Next time, spend longer in your horse’s favourite spot to fill Heart.', soon: 'Keep the whip until after the sprint point.', early: 'You had stamina left: go to Drive a little sooner.', spent: 'Settle a little earlier to save stamina for the finish.', hills: 'On hills, push on the way up and ease off on the way down.', other: 'Try another style or another course.' },
  soundOn: 'Sound on', soundOff: 'Sound off', reload: 'The game has been updated. Please reload the page.',
  no3d: 'This browser can’t show 3D', no3dHelp: 'Please open the game in Safari or Chrome, up to date.',
  cupTitle: 'Happy Valley Cup', raceOf: (n, of) => `Race ${n} of ${of}`, finalDouble: 'Final counts double',
  opening: ['You have three horses: a Leader, a Stalker and a Closer.', 'Pick one in secret for each race. A horse that runs twice in a row is tired.', 'Points by place add up, and the last race counts double.'],
  toPick: 'Pick your horse', suits: 'Suits this course', tired: 'Tired', ran: 'Already run', fresh: 'Ready to run', gateLabel: 'Gate',
  gates: { any: 'Any', inside: 'Inside', middle: 'Middle', outside: 'Outside' }, ride: 'Ride this horse', rideOn: '✓ Picked', secret: 'Picks stay secret until the start.', others: 'Horses your friends have left', hasPicked: 'picked', choosingNow: 'choosing', none: 'none',
  secs: n => `${n} s`, points: n => `${n} pts`, gained: n => `+${n}`, standings: 'Standings', nextRace: 'Next race', toPodium: 'To the podium', waiting: 'Waiting for the others…', seeStandings: 'See the standings',
  podium: 'Podium', places: ['Champion', 'Second', 'Third'], yourPlace: o => `You finished the cup ${o}`, tapOn: 'Tap to go on', finalTable: 'Final standings', anotherCup: 'Another cup', toLobby: 'Back to lobby',
  cupRunning: (n, of) => `A cup is running: race ${n} of ${of}. You are in the next one.`, gone: 'left',
  rivals: ['Auntie Plum', 'Uncle Tram', 'Captain Koi', 'Doctor Dumpling', 'Lucky Lam', 'Professor Abacus', 'Miss Lantern', 'Old Anchor', 'Young Comet'],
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
  toGo: m => `尚餘 ${Math.max(0, Math.ceil(m))} 米`,
  ord: n => `第 ${n} 名`,
  canvas: '從馬匹後方觀看的 3D 賽馬',
  result: '賽果', won: '你贏了！', placed: p => `你獲得${p}`, again: '再賽一場', noTime: '沒有時間', seconds: t => `${t.toFixed(2)} 秒`,
  tip: (pct, stamina, rank) => `衝刺前，你的馬有 ${pct}% 的時間跑得舒服。` + (pct < 45 ? '讓牠多留在喜歡的位置，鬥心才會儲滿。' : stamina > 14 ? `還剩 ${stamina} 點體力：下次早一點出全力。` : stamina < 1 && rank > 3 ? '體力耗盡了：早段多留力，或遲一點才出全力。' : '時機掌握得好。試試另一種跑法吧。'),
  mood: { won: '我們贏了！', done: '跑得不錯', letGo: '讓我衝！', flying: '飛起來了！', holdOn: '撐住……', boxed: '被困住了！', happy: '這位置真舒服', forward: '跑得太前了', shelter: '想躲在馬群後', back: '落得太後了', ease: '放鬆一點', ready: '準備好了' },
  shouts: { 'Too soon!': '太早了！', 'Go!': '衝啊！', 'I\u2019m finished\u2026': '沒力了……', 'Too fast!': '太快了！', 'Ouch!': '哎喲！' },
  // version 2
  metres: n => `${n} 米`, flat: '平路', upDown: '先上坡後下坡', fullLap: '跑足一圈',
  courses: { classic: ['經典賽', '任何跑法皆宜'], dash: ['短途賽', '適合領放'], hill: ['山路賽', '適合跟前'], long: ['長途賽', '適合後上'] },
  modes: { normal: ['普通', '適合所有人，失誤影響較小'], expert: ['專家', '每次失誤都要付出代價'] },
  games: { single: '單場賽事', 3: '三場盃賽', 5: '五場盃賽' }, gameLabel: '單場或盃賽', courseLabel: '賽道', modeLabel: '模式',
  bigHeart: '鬥心旺盛！', someHeart: '鬥心尚可', littleHeart: '鬥心不足', heartWas: n => `鬥心 ${n}`,
  pushNow: '加把勁！', letRoll: '讓我順勢跑',
  photo: '影相定勝負', margins: { nose: '鼻位', shortHead: '短馬頭位', head: '馬頭位', neck: '馬頸位' }, by: (who, m) => `${who}以${m}勝出`, skip: '點按略過',
  praise: { happy: n => `騎得好：衝刺前，你的馬有 ${n}% 的時間跑得舒服。`, heart: n => `漂亮：到達衝刺點時，鬥心有 ${n}。`, top: () => '跑入三甲，做得好。', whip: () => '很好：你把鞭子留到最後衝刺。', home: () => '你把馬平安帶過終點。' },
  advice: { happy: '下次讓牠多留在喜歡的位置，儲滿鬥心。', soon: '過了衝刺點才揮鞭。', early: '體力還有剩：可以早一點出全力。', spent: '早段多留力，把體力留到最後。', hills: '上坡時加勁，下坡時放鬆。', other: '試試另一種跑法或另一條賽道。' },
  soundOn: '音效：開', soundOff: '音效：關', reload: '遊戲已更新，請重新整理頁面。',
  no3d: '此瀏覽器無法顯示 3D 畫面', no3dHelp: '請使用最新版本的 Safari 或 Chrome 打開遊戲。',
  cupTitle: '跑馬地盃', raceOf: (n, of) => `第 ${n} 場，共 ${of} 場`, finalDouble: '尾場雙倍計分',
  opening: ['你有三匹馬：領放、跟前和後上各一。', '每場秘密選一匹；連續出賽的馬會疲累。', '按名次累積分數，尾場雙倍計分。'],
  toPick: '選擇馬匹', suits: '適合此賽道', tired: '疲累', ran: '已出賽', fresh: '狀態良好', gateLabel: '檔位',
  gates: { any: '不拘', inside: '內檔', middle: '中檔', outside: '外檔' }, ride: '策騎這匹', rideOn: '✓ 已選', secret: '開賽前，各人的選擇保密。', others: '朋友剩下的馬匹', hasPicked: '已選', choosingNow: '選馬中', none: '沒有',
  secs: n => `${n} 秒`, points: n => `${n} 分`, gained: n => `+${n}`, standings: '積分榜', nextRace: '下一場', toPodium: '前往頒獎台', waiting: '等待其他騎師……', seeStandings: '查看積分榜',
  podium: '頒獎台', places: ['冠軍', '亞軍', '季軍'], yourPlace: o => `你在盃賽獲得${o}`, tapOn: '點按繼續', finalTable: '總成績', anotherCup: '再賽一盃', toLobby: '返回大堂',
  cupRunning: (n, of) => `盃賽進行中：第 ${n} 場，共 ${of} 場。你會參加下一盃。`, gone: '已離開',
  rivals: ['梅姨', '電車伯', '錦鯉船長', '點心博士', '幸運林', '算盤教授', '燈籠小姐', '老船錨', '小彗星'],
};

export const TEXT = { en, zh }, LANGUAGES = { zh: '繁體中文', en: 'English' }, HTML_LANG = { zh: 'zh-Hant', en: 'en' };
export let T = en, language = 'en';
export function useLanguage(k) { language = TEXT[k] ? k : 'en'; T = TEXT[language]; return language; }
// What to offer first: any Chinese phone gets Chinese, everyone else English.
export const guessLanguage = list => /^zh\b/i.test((list && list[0]) || '') ? 'zh' : 'en';

export function mood(h, course) { // what the horse is saying
  const m = T.mood, left = course.len - h.s, [a, b] = h.st.zone, grade = gradeAt(course, h.s);
  if (h.done) return h.rank === 1 ? m.won : m.done;
  if (h.sayT > 0) return T.shouts[h.say] || h.say;
  if (grade > 0 && h.effort < 2) return T.pushNow;
  if (grade < 0 && h.effort > 1) return T.letRoll;
  if (left <= course.sprint) return h.effort < 3 ? m.letGo : h.heart > 0 && h.stamina > 0 ? m.flying : m.holdOn;
  if (h.blocked) return m.boxed;
  if (h.happy) return m.happy;
  if (a >= 5) return h.cover ? m.forward : m.shelter;
  return h.rank < a ? m.forward : h.rank > b ? m.back : m.ease;
}
