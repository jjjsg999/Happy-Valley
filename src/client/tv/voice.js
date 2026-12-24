// The caller's voice: the browser's own speech. Free, no key and no sound files. Anything with speak(), stop(), busy and has() can take its place.
import { seconds, RATE } from './calls.js';
const now = () => performance.now() / 1000;
// Which voices will do for each language, the best first. A Mandarin voice is never used for Cantonese: better no caller than one nobody here would understand.
const GOOD = {
  zh: { is: v => /^(zh[-_]hk|yue|zh[-_]yue)/i.test(v.lang), best: [/WanLung/i, /HiuGaai/i, /HiuMaan/i, /natural/i, /./] },
  en: { is: v => /^en/i.test(v.lang), best: [/(Ryan|Thomas).*Natural/i, v => /^en[-_]gb/i.test(v.lang) && /natural/i.test(v.name), v => /^en[-_]gb/i.test(v.lang), /natural/i, /./] },
};
export const SPEEDS = { easy: 0.65, race: 1, flat: 1.2 }; // chosen on the big screen, on top of RATE in calls.js. Edge's natural voices ignore pitch, so excitement comes from speed
const SLOW = { first: 3, later: 1.5 };           // seconds a sentence may take to start. After that it would be out of date. The first one may have to fetch the voice
const TRIES = 3;                                 // so many failures in a row, and there is no voice for the rest of the race

export class Voice {
  constructor({ changed } = {}) { // changed(): the list of voices has arrived, or is different now
    Object.assign(this, { synth: window.speechSynthesis, said: null, failed: 0, spoke: false, language: null, speed: 1 });
    this.synth?.addEventListener?.('voiceschanged', () => changed?.()); this.known = this.voices().length > 0; setTimeout(() => { this.known = true; changed?.(); }, 2500); // a browser with no voices at all never says so
  }
  voices() { try { return this.synth?.getVoices() ?? []; } catch { return []; } }
  find(language) { const { is, best } = GOOD[language], list = this.voices().filter(is); for (const b of best) { const v = list.find(q => typeof b === 'function' ? b(q) : b.test(q.name)); if (v) return v; } return null; }
  has(language) { return !!this.find(language); }
  get missing() { return this.known || this.voices().length > 0; } // do we know enough to say that a voice is not there?
  begin(language) { this.stop(); this.language = language; this.voice = this.find(language); this.failed = 0; this.spoke = false; } // for one race
  get able() { return !!this.voice && this.failed < TRIES; }
  speak(text, level = 1) {
    if (!this.able) return false; if (this.said) this.stop();
    const u = new SpeechSynthesisUtterance(text), q = this.said = { u, text, level, asked: now(), started: 0 }; u.voice = this.voice; u.lang = this.voice.lang; u.rate = Math.round(RATE[this.language][level] * this.speed * 100) / 100; u.volume = 1;
    const over = ok => () => { if (this.said !== q) return; this.said = null; if (ok) { this.failed = 0; this.spoke = true; } else this.failed++; };
    u.onstart = () => { if (this.said === q) { q.started = now(); this.failed = 0; } }; u.onend = over(true); u.onerror = over(false);
    try { this.synth.resume(); this.synth.speak(u); } catch { over(false)(); } return true;
  }
  stop() { if (!this.said) return; this.said = null; try { this.synth.cancel(); } catch {} }
  // Looked at about ten times a second. A voice that never starts, or never says that it has finished, holds nothing up.
  get busy() {
    const q = this.said; if (!q) return false; const t = now();
    if (!q.started && t - q.asked > (this.spoke ? SLOW.later : SLOW.first)) { this.stop(); this.failed++; } else if (q.started && t - q.started > seconds(q.text, q.level, this.speed) * 1.8 + 1.5) { this.stop(); this.spoke = true; }
    return !!this.said;
  }
}
