// The caller's recorded voice, in Cantonese. It says a sentence by playing clips one after another: the names, and the pieces between them (pieces.js).
// The clips come in a zip file made on the owner's laptop (docs/VOICE-FULL.md). A second one, with the names of the owner's own people, is chosen by hand
// and kept in this browser only: it is never sent anywhere. Without the first file, or with a clip missing, nothing breaks: see tell() and Commentator.
import { pieces, nameMark, horseMark, NAME, HORSE } from './pieces.js';
import { CALLS } from './calls.js';
export const PACES = { easy: 0.85, race: 1, flat: 1.2 };  // how fast the clips are played, for the S key. The pitch stays as it is
const REST = 0.06, RATE = 32000, LEVEL = 1;               // the short rest at a comma after a name; samples a second, enough for a voice; loudness

// ---- the zip file ----
export async function unzip(file) { // file: an ArrayBuffer. Gives a Map from each name to a function that reads it
  const v = new DataView(file), out = new Map(); let e = file.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('not a zip file');
  let at = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    if (v.getUint32(at, true) !== 0x02014b50) throw new Error('a damaged zip file');
    const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), long = v.getUint16(at + 28, true), head = v.getUint32(at + 42, true), name = new TextDecoder().decode(new Uint8Array(file, at + 46, long));
    out.set(name, async () => { const from = head + 30 + v.getUint16(head + 26, true) + v.getUint16(head + 28, true), raw = file.slice(from, from + size); return how === 0 ? raw : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); });
    at += 46 + long + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return out;
}
// How a typed name is looked up: without emoji and signs, and small and capital letters are the same.
export const plain = name => String(name ?? '').normalize('NFKC').replace(/[^\p{L}\p{N}\p{M}\s'’.-]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const now = () => performance.now() / 1000, isName = /^([a-z]\d+)-([cx])$/;                     // r0-c: a name, calm. r0-x: lively

export class Pack {
  static async open(file) {
    const zip = await unzip(file), index = [...zip.keys()].find(k => /(^|\/)index\.json$/.test(k)); if (!index) throw new Error('no index.json in it');
    const j = JSON.parse(new TextDecoder().decode(await zip.get(index)())), rows = Array.isArray(j) ? j : Object.values(j).some(Array.isArray) ? Object.values(j).filter(Array.isArray).flat() : Object.entries(j).map(([id, q]) => ({ id, ...q }));
    const files = new Map([...zip].filter(([k]) => /\.(ogg|opus|webm|wav|mp3|m4a)$/i.test(k)).map(([k, read]) => [k.replace(/^.*\//, '').replace(/\.\w+$/, ''), read])), p = new Pack(); Object.assign(p, { files, said: new Map(), names: new Map(), clips: new Map() });
    for (const { id, text, mood } of rows) { if (!files.has(id) || typeof text !== 'string') continue; const m = isName.exec(id); if (m) { if (files.has(`${m[1]}-c`) && files.has(`${m[1]}-x`)) p.names.set(plain(text), { base: m[1], text }); } else p.said.set(`${mood === 'calm' ? 'calm' : 'lively'} ${text}`, id); }
    return p;
  }
  // Turns a clip into sound that can be played at once.
  async ready(id) { if (this.clips.has(id)) return; try { this.clips.set(id, await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await this.files.get(id)())); } catch { this.files.delete(id); } } // one that cannot be read counts as missing
  async warm(ids) { const todo = [...ids]; await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await this.ready(todo.shift()); })); }
}

// Plays sound faster or slower without changing its pitch: short overlapping slices, each moved a little to where it fits the one before (WSOLA).
export function stretch(d, speed, rate = RATE) {
  if (speed === 1) return d; const hop = Math.round(rate * 0.015), long = hop * 2, seek = Math.round(rate * 0.008), n = Math.max(1, Math.floor((d.length / speed - hop) / hop)), out = new Float32Array(n * hop + hop), win = Float32Array.from({ length: long }, (_, i) => 0.5 - 0.5 * Math.cos(Math.PI * i / hop));
  let was = 0;
  for (let k = 0; k < n; k++) {
    const want = Math.round(k * hop * speed); let best = Math.min(want, Math.max(0, d.length - long)), most = -Infinity;
    if (k) for (let at = Math.max(0, want - seek); at <= Math.min(d.length - long, want + seek); at += 2) { let sum = 0; for (let i = 0; i < hop; i += 4) sum += d[at + i] * (d[was + hop + i] ?? 0); if (sum > most) { most = sum; best = at; } }
    for (let i = 0; i < long; i++) out[k * hop + i] += (d[best + i] ?? 0) * (k === 0 && i < hop ? 1 : win[i]); was = best;
  }
  return out;
}

export class Recorded {
  // sound: the page's sounds. changed(): the clips have arrived, or will not.
  constructor({ sound, changed }) { Object.assign(this, { sound, changed, main: null, own: null, loading: false, said: null, speed: 1, cast: [], horses: [], other: new Map(), voice: { name: 'Recorded' }, spoken: 0, able: true }); }
  async load(url) { // the clips that come with the game. Until all of them are ready the browser's voice speaks, and also in a browser that cannot play them (an old Safari)
    if (!url) return; this.loading = true; try { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); const p = await Pack.open(await r.arrayBuffer()); await p.warm(p.said.values()); if (p.said.size && p.clips.size > 0.9 * p.said.size) this.main = p; } catch {} this.loading = false; this.changed?.();
  }
  has(language) { return language === 'zh' && !!this.main; }
  // The names of the owner's own people. Gives how many there are, or throws if the file is something else.
  async keep(file) { const p = await Pack.open(file); if (!p.names.size) throw new Error('no names in it'); this.own = p; return p.names.size; }

  // ---- one race ----
  // names: { text, person, horse } for each runner. A person whose name was never recorded is called by their horse's name.
  begin(runners) { this.stop(); this.cast = []; this.horses = runners.map(q => this.find(q.horse)); for (const h of this.horses) this.fetch(h); for (const q of runners) this.add(q); return { names: runners.map((_, i) => nameMark(i)), horses: runners.map((_, i) => horseMark(i)) }; }
  add({ text, person = false, horse }) { let who = this.find(text); if (!who && person) who = this.find(plain(text).split(' ')[0]); if (!who) who = this.find(horse) && { ...this.find(horse), byHorse: true }; this.cast.push(who); this.fetch(who); return nameMark(this.cast.length - 1); }
  fetch(who) { who?.pack.warm([`${who.base}-c`, `${who.base}-x`]); } // names are made ready when they are needed: seven seconds before the off
  find(text) { const k = plain(text); for (const pack of [this.own, this.main]) { const q = k && pack?.names.get(k); if (q) return { ...q, pack }; } return null; }

  // Says a call in the first wording for which there are clips. Gives the words, or null if there are none: then nothing is said.
  tell(speaker, call) {
    for (let k = CALLS.zh[call.key].length; k > 0; k--) { const parts = this.parts(call.key, speaker.say(call)); if (parts && this.play(parts)) return parts.map(p => p.text + (p.stop ?? '')).join(''); }
    return null;
  }
  parts(key, text) {
    let list = pieces(key, text); const who = p => p.name !== undefined ? this.cast[p.name] : p.horse !== undefined ? this.horses[p.horse] : null;
    const twice = list.some(p => p.horse !== undefined && list.some(q => q.name !== undefined && who(q)?.byHorse && who(q).base === who(p)?.base)); // somebody who is called by their horse's name: "Morning Star, on Morning Star"
    if (twice && key !== 'result') return null; if (twice) list = list.filter(p => p.horse === undefined && p.text !== '策騎');
    const out = list.map(p => { const w = who(p), pack = w ? w.pack : this.main, id = w ? `${w.base}-${p.mood === 'calm' ? 'c' : 'x'}` : p.text && pack?.said.get(`${p.mood} ${p.text}`); return { id, stop: p.stop, text: w ? w.text : p.text, sound: id && pack.clips.get(id), pack }; });
    return out.every(p => p.sound) ? out : null;
  }
  play(parts) {
    const line = this.sound.line; if (!line) return false; if (this.said) this.stop(); const { ctx, out } = line, gain = ctx.createGain(), from = ctx.currentTime + 0.02, sources = []; let t = from; gain.gain.value = LEVEL; gain.connect(out);
    for (const p of parts) { const s = ctx.createBufferSource(); s.buffer = this.paced(p, ctx); s.connect(gain); s.start(t); t += s.buffer.duration + (p.stop ? REST / this.speed : 0); sources.push(s); }
    this.said = { ctx, gain, sources, from, until: t, asked: now(), clips: parts.map(p => p.id) }; this.spoken++; return true;
  }
  paced({ pack, id, sound }, ctx) { if (this.speed === 1) return sound; const k = `${id} ${this.speed}`; let b = pack.clips.get(k); if (!b) { const d = stretch(sound.getChannelData(0), this.speed, sound.sampleRate); b = ctx.createBuffer(1, d.length, sound.sampleRate); b.copyToChannel(d, 0); pack.clips.set(k, b); } return b; }
  // Looked at about ten times a second. If the computer's sound stands still (no loudspeaker any more, or no time for it), the sentence is given up and holds nothing up.
  get busy() { const q = this.said; if (q && q.ctx.currentTime >= q.until) { this.said = null; q.gain.disconnect(); } else if (q && now() - q.asked > (q.until - q.from) * 1.5 + 1.5) this.stop(); return !!this.said; }
  stop() { const q = this.said; if (!q) return; this.said = null; try { q.gain.gain.setTargetAtTime(0, q.ctx.currentTime, 0.012); for (const s of q.sources) s.stop(q.ctx.currentTime + 0.07); } catch {} }
}

// ---- the owner's own names, kept in this browser ----
const store = (mode, f) => new Promise((done, fail) => { const o = indexedDB.open('hv-caller', 1); o.onupgradeneeded = () => o.result.createObjectStore('packs'); o.onerror = () => fail(o.error); o.onsuccess = () => { const t = o.result.transaction('packs', mode), r = f(t.objectStore('packs')); t.oncomplete = () => { o.result.close(); done(r.result); }; t.onerror = t.onabort = () => { o.result.close(); fail(t.error); }; }; });
export const remembered = () => store('readonly', s => s.get('names')).catch(() => null), remember = file => store('readwrite', s => s.put(file, 'names')), forget = () => store('readwrite', s => s.delete('names')).then(() => true, () => false); // true when they are really gone
export { NAME, HORSE };
