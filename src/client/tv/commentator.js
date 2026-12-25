// Puts the caller to work on the big screen: what it sees (shared/caller.js), its words (calls.js) and its voice, in time with the pictures.
// The voice is the recorded one in Cantonese, if its clips are here when the race begins (recorded.js), and otherwise the browser's own (voice.js). Never both in one race.
import { Caller } from '../../shared/caller.js';
import { Speaker } from './calls.js';
import { Voice, SPEEDS } from './voice.js';
import { Recorded, PACES } from './recorded.js';
const now = () => performance.now() / 1000, EVERY = 0.1, DIGITS = '一二三四五六七八九十', NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const VOICES = ['zh', 'en', 'off'];
const kept = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
// How a name is said. Emoji and signs are left out; a person whose name has nothing to say is called by their number.
export function aloud(name, gate, language) { const s = String(name ?? '').replace(/[^\p{L}\p{N}\p{M}\s'’.-]/gu, ' ').replace(/\s+/g, ' ').trim(); return /[\p{L}\p{N}]/u.test(s) ? s : language === 'zh' ? `${DIGITS[gate]}號` : `number ${NUMBERS[gate]}`; }

export class Commentator {
  // sound: the page's sounds, which dip while it speaks. changed(): something about the voices is different, so show the waiting room again. pack: where the recorded clips are, or null.
  constructor({ sound, changed, pack = null }) {
    const was = kept('hv-caller'); this.choice = VOICES.includes(was) ? was : 'zh'; this.sound = sound; this.voice = this.browser = new Voice({ changed }); this.recorded = new Recorded({ sound, changed }); this.recorded.load(pack); this.log = []; this.hurry(kept('hv-pace') in SPEEDS ? kept('hv-pace') : 'race'); this.reset();
  }
  reset() { this.caller = this.speaker = null; this.live = false; this.settled = this.told = false; this.next = null; this.asked = 0; this.talking = false; this.quietAt = 0; }
  // Cantonese, English, off. A change counts from the next race, and off at once.
  choose(k = VOICES[(VOICES.indexOf(this.choice) + 1) % VOICES.length]) { this.choice = k; keep('hv-caller', k); if (k === 'off') this.silence(); }
  // How fast it speaks. A change counts from the next sentence.
  hurry(k = Object.keys(SPEEDS)[(Object.keys(SPEEDS).indexOf(this.pace) + 1) % 3]) { this.pace = k; this.browser.speed = SPEEDS[k]; this.recorded.speed = PACES[k]; keep('hv-pace', k); }
  get language() { return this.choice === 'off' ? kept('hv-caller-last') === 'en' ? 'en' : 'zh' : this.choice; } // for names on the screen, which need a language also when nobody speaks
  get lacks() { return this.choice !== 'off' && !(this.choice === 'zh' && this.recorded.loading) && !this.recorded.has(this.choice) && this.browser.missing && !this.browser.has(this.choice); }
  get may() { return this.live && this.voice.able && this.sound.on && this.sound.tapped && !document.hidden; }

  // ---- one race ----
  // runners: from runnersOf(). names of people as they typed them. race: { place, night, len, straight, no, of, final }.
  open({ course, runners, roster, race }) {
    this.silence(); this.reset(); if (this.choice === 'off') return; const k = this.choice; keep('hv-caller-last', k); const recorded = this.recorded.has(k); this.voice = recorded ? this.recorded : this.browser; if (!recorded) { this.browser.begin(k); if (!this.browser.voice) return; }
    const turn = +kept('hv-calls') || 0; keep('hv-calls', String(turn + 1)); this.live = true; this.course = course;
    this.caller = new Caller({ course, runners }); this.speaker = new Speaker(k, { ...(recorded ? this.recorded.begin(runners.map((q, i) => ({ text: q.person ? roster[i].name : q.zh, person: q.person, horse: q.horse.zh }))) : { names: runners.map((q, i) => q.person ? aloud(roster[i].name, i, k) : q[k]), horses: runners.map(q => q.horse[k]) }), race, turn }); this.runners = runners;
  }
  // Called for every picture of the race. wait: seconds until the off.
  watch(race, wait) {
    this.mind(); if (!this.may) return; const t = now(); if (t - this.asked < EVERY) return; this.asked = t; const at = wait > 0 ? -wait : race.t, busy = this.voice.busy;
    if (this.talking && !busy) this.caller.spoken(at); this.talking = busy; const call = this.caller.look(race, Math.max(0, wait), busy); if (call) this.say(call, at);
  }
  say(call, at = null) { if (!this.may) return; const text = this.voice === this.recorded ? this.recorded.tell(this.speaker, call) : (t => this.voice.speak(t, call.level) && t)(this.speaker.say(call)); if (text) { this.talking = true; this.log.push({ key: call.key, text, at, when: now(), cut: !!call.cut }); if (this.log.length > 400) this.log.shift(); } }
  replay(shot, order) { if (this.caller && !this.caller.did('photo')) this.soon({ who: [], n: 0, m: 0, cut: false, ...this.caller.doubt(shot, order[0].i) }); } // the pictures moved on before there was a moment to say it
  // While the photo is up, and with the result. Each is said once, and never on top of something else.
  photo(shot, age) { this.mind(); if (!this.settled && age > 2 && !this.voice.busy) { this.settled = true; if (this.caller) this.say(this.caller.settled(shot)); } }
  result(order, age) { this.mind(); if (!this.told && age > 1.2 && order?.length && !this.voice.busy) { this.told = true; if (this.caller) this.say(this.caller.result(order)); } }
  soon(call) { this.next = { call, until: now() + 6 }; this.mind(); } // when the sentence before it is finished, if that is soon enough
  // ---- the cup ----
  who(cup, id) { const r = cup.riders.find(q => q.id === id), k = this.speaker.language; if (this.voice === this.recorded) return this.recorded.add({ text: r.person ? r.name : this.rivals.zh[r.bot], person: r.person, horse: this.runners.find(q => q.id === id)?.horse.zh }); return r.person ? aloud(r.name, this.caller.runners.findIndex(q => q.id === id), k) : this.rivals[k][r.bot]; }
  table(cup) { if (!this.caller || cup.race >= cup.of) return; const [a, b] = cup.order.map(id => cup.riders.find(q => q.id === id)), level = a.points === b.points; this.soon(this.caller.table(level ? [this.who(cup, a.id), this.who(cup, b.id)] : [this.who(cup, a.id)], a.points, cup.race, level)); }
  champion(cup) { if (this.caller) { const id = cup.order[0]; this.soon(this.caller.champion([this.who(cup, id)], cup.riders.find(q => q.id === id).points)); } }

  silence() { this.voice.stop(); this.live = false; this.next = null; this.mind(); }
  hold() { this.voice.stop(); this.next = null; this.mind(); } // the page is hidden
  mind() { // called for every picture. The crowd makes room for the voice
    if (this.voice.said && (!this.sound.on || document.hidden)) this.voice.stop();
    if (this.next && !this.voice.busy) { const { call, until } = this.next; this.next = null; if (now() < until) this.say(call); }
    this.sound.dip(this.voice.busy);
  }
  state() { return { choice: this.choice, pace: this.pace, live: this.live, able: this.voice.able, voice: this.voice.voice?.name ?? null, lacks: this.lacks, recorded: this.recorded.has('zh'), log: this.log }; }
}
