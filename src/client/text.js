// Signs around the courses, the same in both languages, as signs in Hong Kong are. wide: along the buildings beside the track. towers: on top of the city's towers. All invented.
export const SIGNS = { wide: ['HAPPY VALLEY 跑馬地', 'GOOD LUCK 馬到功成', 'SHA TIN 沙田'], towers: ['飛馬', 'LUCKY PLUM', '翡翠', 'NIGHT FERRY', '大勝', 'PAPER KITE', '紅封包', 'SILVER WOK'] };
// Every word the player reads is here, in each language. Add a key to one language and the unit tests ask for the others.
// After changing the Chinese, run scripts/font-zh.sh so that the display font has every character. Terms: docs/GLOSSARY.md
const en = {
  welcome: 'Welcome', next: 'Continue', comma: ', ', signSprint: 'SPRINT',
  title: 'Happy Valley', tagline: 'Set your effort and leave it there. Watch the pack, find your spot, pick your moment.',
  nameLabel: 'Your name', namePlaceholder: 'Up to 12 letters', defaultName: 'Rider',
  create: 'Create a race', join: 'Join a race', alone: 'Ride alone', codeLabel: 'Race code', joinGo: 'Join', home: 'Home', connecting: 'Connecting…',
  badCode: 'A race code is four letters (no I or O).', noRace: 'There is no race with that code.', full: 'That race is full. Four people is the limit.',
  noServer: 'Cannot reach the race server. Check your connection, or ride alone.', lost: 'Connection lost. Trying again…',
  lobby: 'Your race', aloneLobby: 'Ride alone', shareHint: 'Friends scan this, open the link, or type the code.', copy: 'Copy link', copied: 'Link copied', copyFail: 'Copy the address bar instead',
  pick: 'Pick your horse', ready: 'I am ready', readyOn: '✓ Ready', notReady: 'Not ready yet', start: 'Start race', startCup: 'Start cup', waitHost: 'Waiting for the host to start', waitReady: 'Waiting for everyone to be ready',
  running: 'A race is running. You are in the next one.', you: 'you', host: 'host', isReady: 'ready', isAway: 'away', isRacing: 'racing', choosing: 'choosing', empty: 'Open place',
  styles: { leader: ['Leader', 'Happy in the first two'], stalker: ['Stalker', 'Happy in 3rd to 5th'], closer: ['Closer', 'Happy behind other horses'] },
  entries: 'The runners', gate: 'Gate', go: 'And they’re off!', sprint: 'Sprint point!', winner: 'Winner!',
  horses: ['Morning Star', 'Jade Lantern', 'Copper Kettle', 'Night Ferry', 'Lucky Plum', 'Silver Wok', 'Harbour Mist', 'Red Envelope', 'Bamboo Flyer', 'Paper Kite', 'Dragon Boat', 'Firecracker'], // by their number in shared/stable.js
  effort: ['Rein in', 'Settle', 'Press', 'Drive'], effortLabel: 'Effort', stamina: 'Stamina', heart: 'Heart', whip: 'Whip', left: n => `${n} left`, moveLeft: 'Move left', moveRight: 'Move right',
  toGo: m => `${Math.max(0, Math.ceil(m))} m to go`,
  ord: n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'),
  canvas: '3D horse race seen from behind your horse',
  result: 'Result', won: 'You won!', placed: p => `You finished ${p}`, again: 'Race again', noTime: 'no time', seconds: t => `${t.toFixed(2)} s`,
  mood: { letGo: 'Let me go!', flying: 'Flying!', holdOn: 'Hold on…', boxed: 'Boxed in!', happy: 'Happy here' },
  // version 2
  metres: n => `${n} m`, dip: 'A dip', flatTrack: 'Flat', straight: 'Straight',
  courses: { valley1200: ['Happy Valley 1200\u00a0m', 'Suits a Leader'], valley1650: ['Happy Valley 1650\u00a0m', 'Suits a Stalker'], shatin1600: ['Sha Tin 1600\u00a0m', 'Suits a Closer'], shatin1000: ['Sha Tin 1000\u00a0m straight', 'Suits anyone'] },
  places2: { valley: 'Happy Valley', shatin: 'Sha Tin' }, credit: 'Course shapes © OpenStreetMap contributors',
  modes: { normal: ['Normal', 'For everyone. Your horse helps you.'], expert: ['Expert', 'Real gate odds. Every mistake costs.'] },
  games: { single: 'Single race', 3: 'Cup of 3', 5: 'Cup of 5' }, gameLabel: 'Race or cup', courseLabel: 'Course', timeLabel: 'Day or night', times: { day: 'Day', night: 'Night' }, modeLabel: 'Mode', orders: { fixed: 'Fixed order', random: 'Random order' }, orderLabel: 'Order of courses',
  bigHeart: 'Big Heart!', heartReady: 'Heart ready!', letsGo: 'Let’s go!', heartWas: n => `Heart ${n}`,
  photo: 'Photo!', photoFor: ['Photo for 1st', 'Photo for 2nd', 'Photo for 3rd'], margins: { nose: 'Nose', shortHead: 'Short head', head: 'Head', neck: 'Neck', halfLength: 'Half length', threeQuarters: 'Three quarters of a length', length: 'Length', oneAndHalf: 'Length and a half', two: 'Two lengths' }, by: (who, m) => `${who} by ${/^T/.test(m) ? '' : 'a '}${m.toLowerCase()}`, skip: 'Tap to skip', replay: 'Replay', boardTitle: 'ORDER',
  coach: {
    'job.leader': 'Get me to the front early, then settle.', 'job.stalker': 'Keep me 3rd to 5th, just behind the leaders.', 'job.closer': 'Tuck me in behind the others, and wait.',
    valley1200: 'Short home straight: be close by the last bend.', valley1650: 'There’s a dip in the back straight: roll down, push up.', shatin1600: 'Long home straight: there’s time, so wait.', shatin1000: 'Straight all the way: find a clear path.',
    save: 'Let’s save some for the sprint', breathe: 'Settle for a bit', steady: 'That’s it. Settle here', 'moveUp.leader': 'Let’s get to the front', moveUp: 'Move up a little', dropBack: 'Let one or two go by',
    tuck: side => side < 0 ? 'Tuck in behind, to the right' : 'Tuck in behind, to the left', up: 'Uphill: give me a push!', down: 'Downhill: let me roll', good: 'Lovely, right here!', drive: 'Now! Drive!', hold: 'Press, and wait a moment',
    round: side => side < 0 ? 'There’s room on the right!' : 'There’s room on the left!', whip: 'Now the whip!', keepWhip: 'Keep the whip for the orange sign', home: 'Nearly home. Stay with me!',
  },
  report: {
    passed: n => `You passed ${n} ${n === 1 ? 'horse' : 'horses'} in the home straight!`, spot: n => `Your horse was in its favourite spot for ${n}% of the run-up.`, bigHeart: 'You reached the sprint with a big Heart.', led: 'You led the field!', hills: 'You rode the hill just right.', clean: 'A clean ride from start to finish.', together: 'You and your horse got home together.',
    heart: n => `Heart at the sprint: ${n}`,
    'sit.leader': 'Next time, try staying in the first two.', 'sit.stalker': 'Next time, try sitting 3rd to 5th.', 'sit.closer': 'Next time, try tucking in behind other horses.', later: 'Next time, try Drive a little later.', sooner: 'Next time, try Drive a little sooner.', useWhip: 'Next time, try the whip after the orange sign.', tryHills: 'Next time, push uphill and ease down.', tryStyle: 'Next time, try another style.',
  },
  soundOn: 'Sound on', soundOff: 'Sound off', reload: 'The game has been updated. Please reload the page.',
  no3d: 'This browser can’t show 3D', no3dHelp: 'Please open the game in Safari or Chrome, up to date.',
  cupTitle: 'Happy Valley Cup', cupFinal: 'Cup final', raceOf: (n, of) => `Race ${n} of ${of}`, pointsWord: 'Points', finalDouble: 'The final counts double',
  opening: ['Pick any horse, in secret, before every race.', 'Each course suits a different style.', 'Points by place add up, and the final counts double.'],
  toPick: 'Pick your horse', suits: 'Suits this course', gateLabel: 'Gate', gateIs: g => `Gate: ${g.toLowerCase()}`,
  gates: { any: 'Any', inside: 'Inside', middle: 'Middle', outside: 'Outside' }, ride: 'Ride this horse', rideOn: '✓ Picked', secret: 'Picks stay secret until the start.', others: 'Your friends', hasPicked: 'picked', choosingNow: 'choosing',
  secs: n => `${n} s`, points: n => `${n} pts`, gained: n => `+${n}`, standings: 'Standings', nextRace: 'Next race', toPodium: 'To the podium', waiting: 'Waiting for the others…', seeStandings: 'See the standings',
  podium: 'Podium', places: ['Champion', 'Second', 'Third'], yourPlace: o => `You finished the cup ${o}`, tapOn: 'Tap to go on', finalTable: 'Final standings', anotherCup: 'Another cup', toLobby: 'Back to lobby',
  cupRunning: (n, of) => `A cup is running: race ${n} of ${of}. You are in the next one.`, gone: 'left',
  rivals: ['Auntie Plum', 'Uncle Tram', 'Captain Koi', 'Doctor Dumpling', 'Lucky Lam', 'Professor Abacus', 'Miss Lantern', 'Old Anchor', 'Young Comet'],
  shorts: ['Plum', 'Tram', 'Koi', 'Dumpling', 'Lam', 'Abacus', 'Lantern', 'Anchor', 'Comet'], // the same, where there is little room
  // jackets, and riding or watching
  joinRace: 'Join the race', roleLabel: 'Ride or watch', roles: { jockey: 'Ride', spectator: 'Watch' }, jacket: 'Jacket', capPattern: 'Cap and pattern', patternLabel: 'Pattern', changeJacket: 'Change jacket', done: 'Done',
  colours: { white: 'White', red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', blue: 'Blue', purple: 'Purple', pink: 'Pink', black: 'Black' },
  patterns: { plain: 'Plain', hoops: 'Hoops', stripes: 'Stripes', sash: 'Sash', chevron: 'Chevron', spots: 'Spots' },
  spectator: 'Spectator', watching: 'Watching', watchJob: 'Before each race, pick the runner you think will do best. You earn the same points it does.', whoBest: 'Who will do best?', sameAs: 'You earn the same points as your runner.',
  with: who => `You are with ${who}`, pickedWho: who => `picked ${who}`, finished: (who, o) => `${who} finished ${o}`, needRider: 'Choose Ride, and the race can start.', ridersPick: 'Riders are picking their horses', nextIs: 'Next race',
  // the big screen: a computer that only watches. On the screen itself both languages are shown together
  // a group's own race, reached from J Games Library
  ours: 'Our race', joinOurs: 'Join our race', shareOurs: 'Everyone in your group comes straight here from J Games. A friend can scan this.', shareGuest: 'Another friend can scan this to join.', moved: 'You are in this race on another phone now.', allGames: 'All games',
  watchOurs: 'Show our race', screenOurs: 'Big screen: open your group link on a computer and choose “Big screen” under Happy Valley.',
  watch: 'Watch on this screen', watchTitle: 'Big screen', watchHint: 'This computer shows the race to the whole room. Everyone rides on their own phone.', watchNew: 'Show a code to scan', watchCode: 'Or type the code from a phone', watchGo: 'Watch',
  screenTip: 'Big screen: open this page on a computer, choose “Watch on this screen” and type the code.', screenOn: 'The big screen is on. The sound comes from there.', screensFull: 'This race already has four big screens. Close one to add this one.',
  tv: {
    ours: 'Scan with your phone, or tap Happy Valley in J Games', join: 'Join the race', scan: 'Scan with your phone, or open', code: 'Race code', room: 'Room for one more', preparing: 'Getting ready', ready: 'Ready', starts: who => `${who} starts the race`, first: 'The first phone to join starts the race',
    off: 'Off!', view: 'TV view', split: 'Split screen', full: 'Full screen', leave: 'Leave', keys: 'V changes the view · C the caller · S the speed of the call · F full screen · M sound',
    caller: 'Caller', voices: { zh: 'Cantonese', en: 'English', off: 'Off' }, pace: 'Speed of the call', paces: { easy: 'Relaxed', race: 'Race', flat: 'Flat out' }, names: 'Our names', namesKnown: n => `Our names: ${n}`, namesForget: 'Forget our names', namesKept: n => `The caller knows ${n} ${n === 1 ? 'name' : 'names'} of your own now. They stay on this computer.`, namesBad: 'Choose the file our-names-pack.zip.', edge: 'To hear the caller, open this page in Microsoft Edge.',
    picking: 'Riders are picking their horses', clock: 'Time to pick', sound: 'Press any key for sound', resting: 'Resting. Press any key to open the race again.', hurry: 'Riders tap Next race on their phones', hurryLast: 'Riders tap To the podium on their phones',
  },
};

const zh = {
  welcome: '歡迎', next: '繼續', comma: '、', signSprint: '衝刺',
  title: '跑馬地', tagline: '定好力度就放手，不用連按。看清馬群，搶好位置，把握時機。',
  nameLabel: '你的名字', namePlaceholder: '最多 12 個字', defaultName: '騎師',
  create: '開新賽事', join: '加入賽事', alone: '單人比賽', codeLabel: '賽事代碼', joinGo: '加入', home: '主頁', connecting: '連接中……',
  badCode: '賽事代碼是四個英文字母（不含 I 和 O）。', noRace: '找不到這個代碼的賽事。', full: '這場賽事已滿，最多四人。',
  noServer: '連接不到賽事伺服器。請檢查連線，或選擇單人比賽。', lost: '連線中斷，正在重新連接……',
  lobby: '你的賽事', aloneLobby: '單人比賽', shareHint: '朋友可掃描 QR Code、打開連結，或輸入代碼。', copy: '複製連結', copied: '已複製連結', copyFail: '請改為複製網址',
  pick: '選擇你的馬', ready: '我準備好了', readyOn: '✓ 已準備', notReady: '未準備好', start: '開始比賽', startCup: '開始盃賽', waitHost: '等待房主開始比賽', waitReady: '等待所有騎師準備好',
  running: '比賽進行中，你會參加下一場。', you: '你', host: '房主', isReady: '已準備', isAway: '暫離', isRacing: '比賽中', choosing: '選馬中', empty: '空位',
  styles: { leader: ['領放', '喜歡跑在頭兩位'], stalker: ['跟前', '喜歡排第三至五'], closer: ['後上', '喜歡躲在馬群後'] },
  entries: '出賽馬匹', gate: '檔位', go: '開閘！', sprint: '衝刺！', winner: '勝出！',
  horses: ['晨星', '翡翠燈籠', '銅壺', '夜渡輪', '幸運梅', '銀鑊', '海港薄霧', '紅封包', '翠竹飛馬', '紙鳶', '龍舟', '炮仗'],
  effort: ['收韁', '留力', '加速', '全力'], effortLabel: '力度', stamina: '體力', heart: '鬥心', whip: '揮鞭', left: n => `剩 ${n} 次`, moveLeft: '向左', moveRight: '向右',
  toGo: m => `尚餘 ${Math.max(0, Math.ceil(m))} 米`,
  ord: n => `第 ${n} 名`,
  canvas: '從馬匹後方觀看的 3D 賽馬',
  result: '賽果', won: '你贏了！', placed: p => `你獲得${p}`, again: '再賽一場', noTime: '沒有時間', seconds: t => `${t.toFixed(2)} 秒`,
  mood: { letGo: '讓我衝！', flying: '飛起來了！', holdOn: '撐住……', boxed: '被困住了！', happy: '這位置真舒服' },
  // version 2
  metres: n => `${n} 米`, dip: '有落坡', flatTrack: '平路', straight: '直路',
  courses: { valley1200: ['跑馬地 1200\u00a0米', '適合領放'], valley1650: ['跑馬地 1650\u00a0米', '適合跟前'], shatin1600: ['沙田 1600\u00a0米', '適合後上'], shatin1000: ['沙田 1000\u00a0米直路', '任何跑法皆宜'] },
  places2: { valley: '跑馬地', shatin: '沙田' }, credit: '賽道形狀 © OpenStreetMap 貢獻者',
  modes: { normal: ['普通', '適合所有人，馬匹會給你提示'], expert: ['專家', '檔位優劣如真實賽事，失誤代價更大'] },
  games: { single: '單場賽事', 3: '三場盃賽', 5: '五場盃賽' }, gameLabel: '單場或盃賽', courseLabel: '賽道', timeLabel: '日間或夜間', times: { day: '日間', night: '夜間' }, modeLabel: '模式', orders: { fixed: '固定賽程', random: '隨機賽程' }, orderLabel: '賽道次序',
  bigHeart: '鬥心旺盛！', heartReady: '鬥心就緒！', letsGo: '出發！', heartWas: n => `鬥心 ${n}`,
  photo: '影相！', photoFor: ['影相定第一', '影相定第二', '影相定第三'], margins: { nose: '鼻位', shortHead: '短馬頭位', head: '馬頭位', neck: '頸位', halfLength: '半個馬位', threeQuarters: '四分三個馬位', length: '一個馬位', oneAndHalf: '一個半馬位', two: '兩個馬位' }, by: (who, m) => `${who}以${m}勝出`, skip: '點按略過', replay: '重播', boardTitle: '走位',
  coach: {
    'job.leader': '早段帶我搶到前面，然後留力。', 'job.stalker': '讓我排第三至第五，緊跟領放馬。', 'job.closer': '讓我躲在馬群後面，等待時機。',
    valley1200: '終點直路較短：最後一彎前就要靠近。', valley1650: '對面直路先落後上：落坡順勢，上坡加把勁。', shatin1600: '終點直路很長：時間充裕，沉住氣。', shatin1000: '全程直路：找一條暢通的路。',
    save: '留點力給衝刺吧', breathe: '先留力，喘口氣', steady: '就這樣，在這裏留力', 'moveUp.leader': '上前領放吧', moveUp: '跟上一點', dropBack: '讓一兩匹馬先過',
    tuck: side => side < 0 ? '向右靠，躲到馬後面' : '向左靠，躲到馬後面', up: '上坡了，加把勁！', down: '落坡了，讓我順勢跑', good: '這位置真舒服！', drive: '就是現在，全力衝！', hold: '先加速，再等一等',
    round: side => side < 0 ? '右邊有空位！' : '左邊有空位！', whip: '揮鞭！', keepWhip: '過了橙色牌才揮鞭', home: '快到終點了，撐住！',
  },
  report: {
    passed: n => `你在終點直路追過了 ${n} 匹馬！`, spot: n => `衝刺前，你的馬有 ${n}% 的時間跑在最喜歡的位置。`, bigHeart: '你帶着旺盛的鬥心進入衝刺。', led: '你曾經帶領全場！', hills: '上落坡處理得恰到好處。', clean: '全程走位乾淨利落。', together: '你和愛駒一起跑完全程。',
    heart: n => `衝刺時的鬥心：${n}`,
    'sit.leader': '下次試試保持在頭兩位。', 'sit.stalker': '下次試試排在第三至第五。', 'sit.closer': '下次試試躲在馬群後面。', later: '下次試試遲一點才出全力。', sooner: '下次試試早一點出全力。', useWhip: '下次過了橙色牌，試試揮鞭。', tryHills: '下次試試上坡加把勁，落坡留力。', tryStyle: '下次試試另一種跑法。',
  },
  soundOn: '音效：開', soundOff: '音效：關', reload: '遊戲已更新，請重新整理頁面。',
  no3d: '此瀏覽器無法顯示 3D 畫面', no3dHelp: '請使用最新版本的 Safari 或 Chrome 打開遊戲。',
  cupTitle: '跑馬地盃', cupFinal: '跑馬地盃決賽', raceOf: (n, of) => `第${'零一二三四五'[n]}場，共${'零一二三四五'[of]}場`, pointsWord: '分數', finalDouble: '決賽雙倍計分',
  opening: ['每場比賽前，秘密選任何一匹馬。', '每條賽道適合不同的跑法。', '按名次累積分數，決賽雙倍計分。'],
  toPick: '選擇馬匹', suits: '適合此賽道', gateLabel: '檔位', gateIs: g => `檔位：${g}`,
  gates: { any: '不拘', inside: '內檔', middle: '中檔', outside: '外檔' }, ride: '策騎這匹', rideOn: '✓ 已選', secret: '開賽前，各人的選擇保密。', others: '你的朋友', hasPicked: '已選', choosingNow: '選馬中',
  secs: n => `${n} 秒`, points: n => `${n} 分`, gained: n => `+${n}`, standings: '積分榜', nextRace: '下一場', toPodium: '前往頒獎台', waiting: '等待其他騎師……', seeStandings: '查看積分榜',
  podium: '頒獎台', places: ['冠軍', '亞軍', '季軍'], yourPlace: o => `你在盃賽獲得${o}`, tapOn: '點按繼續', finalTable: '總成績', anotherCup: '再賽一盃', toLobby: '返回大堂',
  cupRunning: (n, of) => `盃賽進行中：第 ${n} 場，共 ${of} 場。你會參加下一盃。`, gone: '已離開',
  rivals: ['梅姨', '電車伯', '錦鯉船長', '點心博士', '幸運林', '算盤教授', '燈籠小姐', '老船錨', '小彗星'],
  shorts: ['梅姨', '電車伯', '錦鯉船長', '點心博士', '幸運林', '算盤教授', '燈籠小姐', '老船錨', '小彗星'],
  joinRace: '加入賽事', roleLabel: '策騎或觀戰', roles: { jockey: '策騎', spectator: '觀戰' }, jacket: '彩衣', capPattern: '帽與圖案', patternLabel: '圖案', changeJacket: '更換彩衣', done: '完成',
  colours: { white: '白', red: '紅', orange: '橙', yellow: '黃', green: '綠', blue: '藍', purple: '紫', pink: '粉紅', black: '黑' },
  patterns: { plain: '淨色', hoops: '橫間', stripes: '直間', sash: '斜帶', chevron: '人字', spots: '圓點' },
  spectator: '觀眾', watching: '觀戰中', watchJob: '每場賽事前，選出你最看好的騎師。騎師得多少分，你就得多少分。', whoBest: '你看好哪一位？', sameAs: '你選中的騎師得多少分，你就得多少分。',
  with: who => `你看好 ${who}`, pickedWho: who => `看好 ${who}`, finished: (who, o) => `${who} 獲得${o}`, needRider: '選擇「策騎」，就可以開始比賽。', ridersPick: '騎師選馬中', nextIs: '下一場',
  ours: '我們的賽事', joinOurs: '加入我們的賽事', shareOurs: '群組成員從 J Games 一按就到。朋友可掃描 QR Code。', shareGuest: '其他朋友可掃描 QR Code 加入。', moved: '你已在另一部手機加入這場賽事。', allGames: '所有遊戲',
  watchOurs: '顯示我們的賽事', screenOurs: '大螢幕：在電腦打開群組連結，在 Happy Valley 選擇「大螢幕」。',
  watch: '在此螢幕觀看', watchTitle: '大螢幕', watchHint: '這部電腦向全場播放賽事，各位用自己的手機策騎。', watchNew: '顯示 QR Code 供掃描', watchCode: '或輸入手機上的代碼', watchGo: '觀看',
  screenTip: '大螢幕：在電腦打開此網頁，選擇「在此螢幕觀看」，然後輸入代碼。', screenOn: '大螢幕已連接，聲音由大螢幕播放。', screensFull: '這場賽事已有四個大螢幕，請先關閉一個。',
  tv: {
    ours: '用手機掃描，或在 J Games 點按 Happy Valley', join: '加入賽事', scan: '用手機掃描，或打開網址', code: '賽事代碼', room: '還有空位', preparing: '準備中', ready: '已準備', starts: who => `由${who}開始比賽`, first: '最先加入的手機負責開始比賽',
    off: '開閘！', view: '電視畫面', split: '分割畫面', full: '全螢幕', leave: '離開', keys: 'V 鍵轉換畫面 · C 鍵評述 · S 鍵評述速度 · F 鍵全螢幕 · M 鍵聲音',
    caller: '評述', voices: { zh: '粵語', en: '英語', off: '關' }, pace: '評述速度', paces: { easy: '從容', race: '賽馬', flat: '極速' }, names: '自己人名字', namesKnown: n => `自己人名字：${n}`, namesForget: '刪除自己人名字', namesKept: n => `評述員已認識 ${n} 個自己人名字，只會留在這部電腦。`, namesBad: '請選擇檔案 our-names-pack.zip。', edge: '用 Microsoft Edge 開啟此頁，即可聽到評述。',
    picking: '騎師選馬中', clock: '選馬時間', sound: '按任何鍵開啟聲音', resting: '休息中，按任何鍵重新打開賽事。', hurry: '請在手機點按「下一場」', hurryLast: '請在手機點按「前往頒獎台」',
  },
};

export const TEXT = { en, zh }, LANGUAGES = { zh: '繁體中文', en: 'English' }, HTML_LANG = { zh: 'zh-Hant', en: 'en' };
export let T = en, language = 'en';
export function useLanguage(k) { language = TEXT[k] ? k : 'en'; T = TEXT[language]; return language; }
// What to offer first: any Chinese phone gets Chinese, everyone else English.
export const guessLanguage = list => /^zh\b/i.test((list && list[0]) || '') ? 'zh' : 'en';

// The five things the horse says when the coach has nothing to say, or in Expert. An empty string means no bubble.
export function mood(h, course) {
  const m = T.mood;
  if (h.done) return '';
  if (course.len - h.s <= course.sprint) return h.effort < 3 ? m.letGo : h.heart > 0 && h.stamina > 0 ? m.flying : m.holdOn;
  return h.blocked ? m.boxed : h.happy ? m.happy : '';
}
// A line from the coach, by the key that shared/coach.js gives.
export function coachLine(key, side, style) {
  const line = T.coach[key === 'moveUp' && style === 'leader' ? 'moveUp.leader' : key];
  return typeof line === 'function' ? line(side) : line;
}
