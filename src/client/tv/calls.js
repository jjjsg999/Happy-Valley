// What the caller says, in Cantonese and in English. The two are written separately: neither is a translation of the other.
// Cantonese is written as it is spoken, unlike the rest of the game, which uses standard written Chinese.
// Each call has one or more versions, used in turn. d: { a, b, c } names, horse: the first one's horse, n, m, and the race: { place, night, len, straight, no, of, final }.
const ZH = '零一二三四五六七八九十', zh = n => n <= 10 ? ZH[n] : n < 20 ? '十' + (n % 10 ? ZH[n % 10] : '') : ZH[Math.floor(n / 10)] + '十' + (n % 10 ? ZH[n % 10] : '');
const two = n => n === 2 ? '兩' : zh(n);
const metres = m => { const k = Math.floor(m / 1000), h = Math.floor(m % 1000 / 100), t = m % 100; return `${k ? ZH[k] + '千' : ''}${h ? (h === 2 && !k ? '二' : ZH[h]) + '百' : ''}${t ? ZH[t / 10] + '十' : ''}米`; };
const clock = t => { const m = Math.floor(t / 60), s = Math.floor(t - m * 60), q = Math.round((t - m * 60 - s) * 100); return { m, s, q }; };
const lengths = n => n < 0.75 ? '半個馬位' : n < 1.5 ? '一個馬位' : n < 2.5 ? '兩個馬位' : n < 10 ? `${zh(Math.round(n))}個馬位` : '成十個馬位';
const MARGIN = { nose: '鼻位', shortHead: '短馬頭位', head: '馬頭位', neck: '頸位', halfLength: '半個馬位', threeQuarters: '四分三個馬位', length: '一個馬位', oneAndHalf: '一個半馬位', two: '兩個馬位' };
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'], NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const long = n => n < 0.75 ? 'half a length' : n < 1.5 ? 'a length' : `${NUM[Math.min(10, Math.round(n))]} lengths`, listed = a => a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
const EN_LEN = { 1000: 'a thousand', 1200: 'twelve hundred', 1600: 'sixteen hundred', 1650: 'sixteen fifty' };

// How fast it is spoken, as a multiple of the voice's ordinary speed: calm, building, shouting. The owner found the first version half as fast as a real caller (24 December 2026).
export const RATE = { zh: [1, 1.7, 1.85, 2], en: [1, 1.35, 1.48, 1.62] };
export const CALLS = {
  zh: {
    welcome: [d => `${d.final ? '跑馬地盃決賽！' : d.of > 1 ? `第${zh(d.no)}場，` : ''}${d.place === 'valley' ? '跑馬地' : '沙田'}${d.night ? '夜馬' : '日馬'}，草地${metres(d.len)}${d.straight ? '直路' : ''}。`],
    people: [d => `${d.names.join('、')}，準備好未？`],
    off: [() => '開閘！', () => '開閘喇！'],
    early: [d => `一出閘，${d.a} 快放，${d.b} 跟住上。`, d => `${d.a} 出閘最快，${d.b} 跟實。`, d => `一出閘，${d.a} 即刻搶放，${d.b} 跟住。`],
    takes: [d => `${d.a} 過咗頭，而家佢帶住跑。`, d => `轉咗 ${d.a} 帶頭。`, d => `又有變化，${d.a} 走上前。`],
    clear: [d => `${d.a} 一馬當先，拋離${lengths(d.n)}。`, d => `${d.a} 放到好前，有${lengths(d.n)}咁多。`],
    order: [d => `${d.a} 帶頭，${d.b} 第二，${d.c} 第三。`, d => `前面係 ${d.a}，跟住係 ${d.b}，再嚟就係 ${d.c}。`, d => `頭三匹，${d.a}，${d.b}，${d.c}。`],
    run: [d => `睇返成個形勢，${d.a} 帶頭，${d.b} 第二，${d.c} 第三。`, d => `由頭數落去，${d.a} 行先，跟住 ${d.b}，再到 ${d.c}。`, d => `而家係 ${d.a} 帶出，${d.b} 跟喺後面，第三位 ${d.c}。`],
    then: [d => `跟住落嚟係 ${d.names.join('，')}。`, d => `之後到 ${d.names.join('，')}。`, d => `再睇落去，${d.names.join('，')}。`],
    tail: [d => `後面仲有 ${d.names.join('，')}。`, d => `留喺後面等機會嘅，有 ${d.names.join('，')}。`],
    behind: [d => `${d.a} 而家第${zh(d.n)}，離頭馬${lengths(d.m)}。`, d => `第${zh(d.n)}位 ${d.a}，同頭馬爭${lengths(d.m)}。`],
    pair: [d => `${d.a} 同 ${d.b} 並排跑，爭緊第${zh(d.n)}位。`, d => `${d.a}、${d.b}，兩匹馬貼到實。`, d => `第${zh(d.n)}位好多爭，${d.a} 同 ${d.b}。`],
    mount: [d => `${d.a} 今場策騎${d.horse}，而家第${zh(d.n)}。`, d => `${d.horse}，由 ${d.a} 策騎，排喺第${zh(d.n)}。`],
    chase: [d => `${d.a} 追緊 ${d.b}！`, d => `${d.a} 仲爭${lengths(d.n)}！`, d => `${d.a} 逼近 ${d.b}！`, d => `${d.a} 想爬 ${d.b} 頭！`],
    third: [d => `第三位 ${d.a}！`, d => `${d.a} 跟喺第三！`, d => `${d.a} 都嚟緊，第三！`],
    sits: [d => `${d.a} 守喺第${zh(d.n)}位，跑得幾舒服。`, d => `${d.a} 而家第${zh(d.n)}，睇住前面。`, d => `第${zh(d.n)}位，${d.a}，個勢幾好。`],
    cover: [d => `${d.a} 匿喺馬後面，慳緊力。`, d => `${d.a} 有馬擋風，第${zh(d.n)}位。`, d => `${d.a} 有遮擋，慢慢等。`],
    rail: [d => `${d.a} 貼住欄跑，慳返啲路。`, d => `${d.a} 行最入面，第${zh(d.n)}位。`],
    wide: [d => `${d.a} 走外疊，前面冇馬阻住。`, d => `${d.a} 喺外面望空跑，第${zh(d.n)}位。`],
    back: [d => `${d.a} 留喺後面，唔使急，仲有排跑。`, d => `${d.a} 而家第${zh(d.n)}，等緊機會。`],
    field: [d => d.n < 7 ? '成個馬群埋晒堆，好接近。' : d.n < 13 ? `頭馬同尾馬，爭${zh(Math.round(d.n))}個馬位。` : '馬群拉得好長。'],
    other: [d => `${d.a} 都跟得幾好，第${zh(d.n)}位。`, d => `${d.a} 排第${zh(d.n)}，仲未發力。`, d => `第${zh(d.n)}位係 ${d.a}。`, d => `${d.a} 跑緊第${zh(d.n)}，都有機會。`],
    moves: [d => `${d.a} 郁喇！追到上第${zh(d.n)}！`, d => `留意 ${d.a}，一路追上嚟，第${zh(d.n)}喇！`],
    dip: [() => '馬群落斜，個個順勢放。'], rise: [() => '跟住要上返斜，最考腳力。'],
    half: [d => `仲有${metres(d.m)}，${d.a} 帶住。`],
    bend: [d => d.n < 7 ? '轉入最後一個彎，馬群開始埋堆喇！' : `轉入最後一個彎，${d.a} 仲帶住頭。`],
    straight: [d => `${d.straight ? `最後${metres(d.m)}喇！` : '入直路喇！'}${d.n < 2 ? `${d.a} 帶頭，${d.b} 跟到實！` : `${d.a} 拋離${lengths(d.n)}！`}`],
    pass: [d => `${d.a} 過頭喇！`, d => `爬頭喇！${d.a}！`, d => `${d.a} 上咗頭喇！`],
    two: [d => `最後二百米！${d.n < 1.2 ? `${d.b} 追緊 ${d.a}！` : `${d.a} 仲有${lengths(d.n)}！`}`],
    one: [d => `最後一百米！${d.a} 頂住呀！`], last: [d => `${d.a}！`, d => `${d.a} 呀！`, () => '頂住呀！'], fifty: [d => `仲有五十米！${d.a}！`, d => `最後五十米！${d.a} 帶住頭！`],
    duel: [d => `${d.a} 同 ${d.b}，頭並頭！`, d => `${d.a}！${d.b}！鬥到盡呀！`, d => `${d.a}！${d.b}！邊個快啲？`, d => `${d.a} 同 ${d.b} 鬥緊！`],
    holds: [d => `${d.a} 仲頂得住！`, d => `${d.a} 帶住頭！`, d => `仲係 ${d.a}！`, d => `${d.a} 唔肯放！`, d => `行先嘅仲係 ${d.a}！`],
    charge: [d => `${d.a} 衝上嚟喇！`, d => `${d.a} 越追越近！`, d => `仲有 ${d.a}！`, d => `${d.a} 發力喇！`, d => `${d.a} 飛上嚟！`],
    whip: [d => `${d.a} 出鞭！`],
    wins: [d => d.n > 2.5 ? `過終點！${d.a} 輕鬆贏出！` : `過終點！${d.a} 贏咗！`], tight: [() => '過終點！嘩，爭好少呀！'],
    placed: [d => `第二係 ${d.b}，第三係 ${d.c}。`], winsAfter: [d => `贏嘅係 ${d.a}！${d.b} 第二，${d.c} 第三。`],
    photo: [d => d.n === 1 ? `${d.a} 同 ${d.b}，邊個第一？要影相！` : `${d.m ? `贏嘅係 ${d.c}！` : ''}第${zh(d.n)}名要影相，${d.a} 定 ${d.b}？`],
    home: [d => `${d.a} 都返到嚟，第${zh(d.n)}名。`],
    settled: [d => d.n === 1 ? `影相結果出咗！${d.a} 贏${MARGIN[d.margin]}！` : `影相結果，第${zh(d.n)}名係 ${d.a}！`],
    result: [d => { const { m, s, q } = clock(d.time); return `頭馬 ${d.a}，策騎${d.horse}，時間${m ? `${zh(m)}分` : ''}${s < 10 && m ? '零' : ''}${zh(s)}秒${ZH[Math.floor(q / 10)]}${ZH[q % 10]}。`; }],
    table: [d => `跑咗${two(d.n)}場，${d.a} 暫時領先，有${zh(d.m)}分。`], level: [d => `跑咗${two(d.n)}場，${d.a} 同 ${d.b} 同分，各有${zh(d.m)}分！`],
    champion: [d => `跑馬地盃冠軍，${d.a}！`],
  },
  en: {
    welcome: [d => `${d.final ? 'The cup final! ' : d.of > 1 ? `Race ${NUM[d.no]}. ` : ''}${d.night ? 'Night racing' : 'Racing'} at ${d.place === 'valley' ? 'Happy Valley' : 'Sha Tin'}, ${EN_LEN[d.len]} metres${d.straight ? ', straight' : ''}.`],
    people: [d => `${listed(d.names)}, ready to go.`],
    off: [() => "And they're off!"],
    early: [d => `Out of the gates, ${d.a} shows early speed, ${d.b} goes too.`, d => `${d.a} jumps best, ${d.b} close up.`, d => `Straight from the gates, ${d.a} goes forward, then ${d.b}.`],
    takes: [d => `${d.a} goes on and takes the lead.`, d => `A new leader, and it's ${d.a}.`, d => `They swap again, ${d.a} in front.`],
    clear: [d => `${d.a} has skipped ${long(d.n)} clear.`, d => `${d.a} leads by ${long(d.n)}.`],
    order: [d => `${d.a} leads from ${d.b}, then ${d.c}.`, d => `${d.a} in front, ${d.b} second, ${d.c} third.`, d => `The first three, ${d.a}, ${d.b}, ${d.c}.`],
    run: [d => `A look through the field. ${d.a} leads, ${d.b} second, ${d.c} third.`, d => `From the front, it's ${d.a}, from ${d.b}, then ${d.c}.`, d => `${d.a} shows the way, ${d.b} is next, ${d.c} third.`],
    then: [d => `Then comes ${d.names.join(', ')}.`, d => `Next it's ${d.names.join(', ')}.`, d => `They're followed by ${d.names.join(', ')}.`],
    tail: [d => `Behind them, ${listed(d.names)}.`, d => `And biding their time, ${listed(d.names)}.`],
    behind: [d => `${d.a} is ${NTH[d.n]}, ${long(d.m)} off the lead.`, d => `In ${NTH[d.n]}, ${d.a}, ${long(d.m)} from the front.`],
    pair: [d => `${d.a} and ${d.b} race side by side.`, d => `There's little between ${d.a} and ${d.b}.`, d => `${d.a} from ${d.b}, for ${NTH[d.n]}.`],
    mount: [d => `${d.a}, on ${d.horse} today, is ${NTH[d.n]}.`, d => `${d.horse}, with ${d.a} aboard, runs ${NTH[d.n]}.`],
    chase: [d => `${d.a} is after ${d.b}!`, d => `${d.a} has ${long(d.n)} to find!`, d => `${d.a} is reeling in ${d.b}!`, d => `${d.a} wants ${d.b}'s place!`],
    third: [d => `${d.a} is third!`, d => `In third, ${d.a}!`, d => `${d.a} comes too, in third!`],
    sits: [d => `${d.a} sits ${NTH[d.n]}, travelling well.`, d => `${d.a} is ${NTH[d.n]}, watching them.`, d => `In ${NTH[d.n]}, ${d.a}, going sweetly.`],
    cover: [d => `${d.a} has found some cover.`, d => `${d.a} is tucked in, ${NTH[d.n]}.`, d => `${d.a} has shelter, and can wait.`],
    rail: [d => `${d.a} hugs the rail and saves ground.`, d => `${d.a} is down on the inside, ${NTH[d.n]}.`],
    wide: [d => `${d.a} is out wide, with a clear run.`, d => `${d.a} is ${NTH[d.n]}, wide, with daylight in front.`],
    back: [d => `${d.a} is back in the field. Plenty of time.`, d => `${d.a} is ${NTH[d.n]}, and waiting.`],
    field: [d => d.n < 7 ? 'They are all bunched up together.' : d.n < 13 ? `${NUM[Math.round(d.n)] ?? 'a dozen'} lengths from first to tenth.`.replace(/^./, q => q.toUpperCase()) : 'The field is well strung out.'],
    other: [d => `${d.a} is going nicely in ${NTH[d.n]}.`, d => `${d.a}, ${NTH[d.n]}, has not been asked yet.`, d => `${d.a} runs ${NTH[d.n]}.`, d => `${d.a} is ${NTH[d.n]}, with every chance.`],
    moves: [d => `Here's a move from ${d.a}, up into ${NTH[d.n]}!`, d => `Watch ${d.a}, ${NTH[d.n]} now and going forward!`],
    dip: [() => 'Down the hill they go, letting them roll.'], rise: [() => 'And now the climb. This finds them out.'],
    half: [d => `${d.m === 600 ? 'Six hundred' : d.m === 800 ? 'Eight hundred' : 'Five hundred'} to run, and ${d.a} leads.`],
    bend: [d => d.n < 7 ? 'Into the final bend, and the field bunches up!' : `Into the final bend, ${d.a} still leads.`],
    straight: [d => `${d.straight ? 'Four hundred to go!' : 'Into the straight!'} ${d.n < 2 ? `${d.a} leads, ${d.b} is right there!` : `${d.a} is ${long(d.n)} clear!`}`],
    pass: [d => `${d.a} hits the front!`, d => `And now it's ${d.a}!`, d => `${d.a} takes it up!`],
    two: [d => `Two hundred to go! ${d.n < 1.2 ? `${d.b} is after ${d.a}!` : `${d.a}, by ${long(d.n)}!`}`],
    one: [d => `One hundred left! ${d.a} in front!`], last: [d => `${d.a}!`, d => `It's ${d.a}!`], fifty: [d => `Fifty to go! ${d.a}!`, d => `Inside the final fifty! ${d.a}!`],
    duel: [d => `${d.a} and ${d.b}, neck and neck!`, d => `${d.a}! ${d.b}! Nothing in it!`, d => `${d.a}! ${d.b}! Which one?`, d => `${d.a} and ${d.b}, stride for stride!`],
    holds: [d => `${d.a} is holding on!`, d => `${d.a} still in front!`, d => `${d.a}! It's still ${d.a}!`, d => `${d.a} won't let go!`, d => `${d.a}, all the way so far!`],
    charge: [d => `Here comes ${d.a}!`, d => `${d.a} is closing!`, d => `${d.a} is flying!`, d => `${d.a} goes for home!`, d => `And ${d.a}, finishing fast!`],
    whip: [d => `${d.a} goes for the whip!`],
    wins: [d => d.n > 2.5 ? `${d.a} wins it, and wins it well!` : `${d.a} wins!`], tight: [() => 'On the line! Oh, that is close!'],
    placed: [d => `${d.b} second, ${d.c} third.`], winsAfter: [d => `It's ${d.a}! ${d.b} second, ${d.c} third.`],
    photo: [d => d.n === 1 ? `${d.a} or ${d.b}? We need the photo!` : `${d.m ? `${d.c} wins! ` : ''}A photo for ${NTH[d.n]}, ${d.a} or ${d.b}.`],
    home: [d => `And ${d.a} comes home ${NTH[d.n]}.`],
    settled: [d => d.n === 1 ? `The photo is in, and it's ${d.a}, by ${{ nose: 'a nose', shortHead: 'a short head', head: 'a head', neck: 'a neck', halfLength: 'half a length', threeQuarters: 'three quarters of a length', length: 'a length', oneAndHalf: 'a length and a half', two: 'two lengths' }[d.margin]}!` : `The photo gives ${NTH[d.n]} to ${d.a}.`],
    result: [d => { const { m, s, q } = clock(d.time); return `${d.a} wins on ${d.horse}. The time, ${m ? `${NUM[m]} minute ` : ''}${s} point ${String(q).padStart(2, '0')}.`; }],
    table: [d => `After ${NUM[d.n]} ${d.n === 1 ? 'race' : 'races'}, ${d.a} leads the cup with ${d.m} points.`], level: [d => `After ${NUM[d.n]} ${d.n === 1 ? 'race' : 'races'}, ${d.a} and ${d.b} are level on ${d.m} points!`],
    champion: [d => `The Happy Valley Cup goes to ${d.a}!`],
  },
};
export const KEYS = Object.keys(CALLS.zh);
// Turns calls into sentences, taking the versions in turn. turn: how many races were called before this one, so that lines heard once in a race also vary. names: how each jockey is called aloud, and horses, both in gate order; race as above.
export class Speaker {
  constructor(language, { names, horses, race, turn = 0 }) { Object.assign(this, { language, names, horses, race, turn, used: {}, heard: [], end: '' }); }
  say(call) {
    const said = call.names ?? call.who.map(i => this.names[i]), [a, b, c] = said, list = CALLS[this.language][call.key];
    const words = { ...this.race, a, b, c, names: said, horse: this.horses[call.who[0]], n: call.n, m: call.m, margin: call.margin, time: call.time }, from = (this.used[call.key] ?? this.turn - 1) + 1, zh = this.language === 'zh'; let best = null;
    // The next version, unless it was heard a moment ago. If all of them were, the one heard longest ago.
    // In Cantonese no name is said twice in a row: a recorded name sounds the same every time, and the owner heard that at once (26 December 2026). So a version that begins with the name just said comes after the others.
    for (let k = from; k < from + list.length; k++) {
      let text = list[k % list.length](words); if (zh) text = text.replace(/([\u4e00-\u9fff，。！？、]) (?=[\u4e00-\u9fff])/g, '$1').replace(/([，。！？、]) /g, '$1'); // spaces only beside names in Latin letters
      const ago = this.heard.lastIndexOf(text), rank = (ago < 0 ? 0 : 2) + (zh && this.end && text.startsWith(this.end) ? 1 : 0); if (!best || rank < best.rank || (rank === best.rank && ago < best.ago)) best = { k, text, ago, rank }; if (!rank) break;
    }
    const { text } = best, bare = text.replace(/[，。！？、呀\s]+$/, ''); this.used[call.key] = best.k; this.end = said.find(q => q && bare.endsWith(q)) ?? '';
    this.heard = [...this.heard.slice(-9), text]; return text;
  }
}
// About how long a sentence takes to say, in seconds: for tests, and for a voice that does not report when it has finished. speed: what the owner of the screen chose, 1 for the usual.
export function seconds(text, level = 1, speed = 1) {
  const rate = RATE[/[\u4e00-\u9fff]/.test(text) ? 'zh' : 'en'][level] * speed, pace = 4.8 * rate, han = (text.match(/[\u4e00-\u9fff]/g) || []).length, words = (text.match(/[A-Za-z']+/g) || []).reduce((a, w) => a + Math.max(1, Math.round(w.length / 3)), 0), stops = (text.match(/[，。！？、,.!?]/g) || []).length;
  return (han + words) / pace + Math.max(0, stops - 1) * 0.16 / rate + 0.15;
}
