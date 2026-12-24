// Prints what the caller says in one simulated race. Usage: node next/call-race.mjs [zh|en] [course] [seed]
import { makeRace, step, COURSES, timeLimit } from './race.js';
import { seeded, shuffle, rideLike, KEYS, MIX } from './tune.mjs';
import { Caller } from './caller.js';
import { Speaker, seconds } from './calls.js';
const HORSES = { zh: ['晨星', '翡翠燈籠', '銅壺', '夜渡輪', '幸運梅', '銀鑊', '海港薄霧', '紅封包', '翠竹飛馬', '紙鳶'], en: ['Morning Star', 'Jade Lantern', 'Copper Kettle', 'Night Ferry', 'Lucky Plum', 'Silver Wok', 'Harbour Mist', 'Red Envelope', 'Bamboo Flyer', 'Paper Kite'] };
const BOTS = { zh: ['梅姨', '電車伯', '錦鯉船長', '點心博士', '幸運林', '算盤教授', '燈籠小姐', '老船錨', '小彗星'], en: ['Auntie Plum', 'Uncle Tram', 'Captain Koi', 'Doctor Dumpling', 'Lucky Lam', 'Professor Abacus', 'Miss Lantern', 'Old Anchor', 'Young Comet'] };
// people: [[name, style, plan], ...]
export function called({ language = 'zh', key = 'valley1200', seed = 1, people = [['Ann', 'stalker', 'careful'], ['Ben', 'leader', 'careful'], ['Cat', 'closer', 'careful']], info = {}, mode = 'normal', make = { Caller, Speaker }, listen = true, from = -99, turn = 0 }) {
  const rnd = seeded(seed), course = COURSES[key], want = { ...MIX }; for (const [, s] of people) want[s]--; const bots = [];
  while (bots.length < 10 - people.length) { const k = KEYS.slice().sort((a, b) => want[b] - want[a])[0]; want[k]--; bots.push({ style: k, name: BOTS[language][bots.length] }); }
  const R = makeRace(shuffle([...people.map(([name, style], k) => ({ name, style, human: true, id: k })), ...bots], rnd), rnd, course, mode), rides = people.map(([, , plan], k) => rideLike(plan, R.horses.find(h => h.id === k)));
  const caller = new make.Caller({ course, runners: R.horses.map(h => ({ person: h.person })) }), voice = new make.Speaker(language, { turn, names: R.horses.map(h => h.name), horses: HORSES[language], race: { place: course.place, night: course.place === 'valley', len: course.len, straight: !course.bends.length, no: 1, of: 1, final: false, ...info } });
  const lines = []; let until = -99, wait = 7;
  const ask = t => { if (!listen || t < from) return; const call = caller.look(R, Math.max(0, wait), t < until); if (!call) return; if (t < until) lines.at(-1).cut = t; const text = voice.say(call), took = seconds(text, call.level); until = t + took; caller.spoken(until); lines.push({ t, took, call, text, person: R.horses.map(h => h.person), order: R.order.map(h => h.i), s: R.horses.map(h => h.s), left: course.len - R.order[0].s, done: R.horses.map(h => h.done) }); };
  while (wait > 0) { ask(-wait); wait -= 0.1; } wait = 0;
  for (let n = 0; R.finished < 10 && R.t < timeLimit(course); n++) { rides.forEach(f => f(R)); step(R, 1 / 30); if (n % 3 === 0) ask(R.t); }
  const end = R.horses.map(h => ({ i: h.i, time: h.done })).sort((a, b) => a.time - b.time), after = (call, t) => { const text = voice.say(call), took = seconds(text, call.level); lines.push({ t, took, call, text, order: end.map(o => o.i), left: 0, after: true, done: R.horses.map(h => h.done) }); return t + took + 1; };
  let t = Math.max(until, R.t) + 1; if (listen && caller.contest) t = after(caller.settled(caller.contest), t + 5); if (listen) after(caller.result(end), t);
  return { R, lines, course, end, contest: caller.contest, names: R.horses.map(h => h.name) };
}
if (process.argv[1]?.endsWith('call-race.mjs')) {
  const [, , language = 'zh', key = 'valley1200', seed = '1'] = process.argv, r = called({ language, key, seed: +seed });
  for (const l of r.lines) console.log(`${l.t < 0 ? '-' : ' '}${Math.floor(Math.abs(l.t) / 60)}:${(Math.abs(l.t) % 60).toFixed(1).padStart(4, '0')}  ${l.after ? '      ' : String(Math.max(0, Math.round(l.left))).padStart(4) + ' m'}  ${'·'.repeat(l.call.level).padEnd(3)} ${l.text}${l.cut ? '  [cut short]' : ''}`);
  const talk = r.lines.filter(l => !l.after && l.t >= 0).reduce((a, l) => a + (l.cut ? l.cut - l.t : l.took), 0); console.log(`\ntalking ${(100 * talk / r.end[3].time).toFixed(0)}% of the race. Order: ${r.end.map(o => r.names[o.i]).join(', ')}. First two: ${(r.end[1].time - r.end[0].time).toFixed(3)} s apart${r.contest ? `, photo for place ${r.contest.place}` : ''}`);
}
