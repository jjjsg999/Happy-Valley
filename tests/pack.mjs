// A stand-in for the recorded clips: the exact list of voice/clips.json, with a tone instead of a voice, exactly as long as the recorded clip.
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync, crc32 } from 'node:zlib';
export const LIST = JSON.parse(readFileSync(new URL('../voice/clips.json', import.meta.url)));
export const PACE = { calm: 7, lively: 8.5, welcome: 4.75 }; // characters a second: docs/VOICE-FULL.md
const units = t => (t.match(/[\u4e00-\u9fff]/g) || []).length + (t.match(/[A-Za-z']+/g) || []).reduce((a, w) => a + Math.max(1, Math.round(w.length / 3)), 0);
export const lasts = (text, mood) => units(text) / (/日馬|夜馬|決賽|^第.場，/.test(text) ? PACE.welcome : PACE[mood]);
export function wav(seconds, hz, rate = 8000) { const n = Math.max(1, Math.round(seconds * rate)), b = Buffer.alloc(44 + 2 * n); b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * n, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin(2 * Math.PI * hz * i / rate)), 44 + 2 * i); return b; }
// files: [[name, Buffer], ...]. Every second one is compressed, so that both ways are read.
export function zip(files) {
  const parts = [], dir = []; let at = 0;
  files.forEach(([name, data], i) => { const n = Buffer.from(name), how = i % 2 ? 8 : 0, d = how ? deflateRawSync(data) : data, sum = crc32(data), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(how, 8); h.writeUInt32LE(sum, 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 6); c.writeUInt16LE(how, 10); c.writeUInt32LE(sum, 16); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42); parts.push(h, n, d); dir.push(c, n); at += 30 + n.length + d.length; });
  const size = dir.reduce((a, b) => a + b.length, 0), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(size, 12); e.writeUInt32LE(at, 16); return Buffer.concat([...parts, ...dir, e]);
}
const real = new Map([...LIST.pieces.map(q => [q.id, q.seconds]), ...LIST.names.flatMap(q => [[`${q.id}-c`, q.seconds?.[0]], [`${q.id}-x`, q.seconds?.[1]]])]); // how long the recorded clips really are, 26 December 2026
const row = (id, text, mood) => ({ id, text, mood, seconds: real.get(id) ?? +lasts(text, mood).toFixed(3), passed: true });
export const rowsOf = names => names.flatMap(q => [row(`${q.id}-c`, q.text, 'calm'), row(`${q.id}-x`, q.text, 'lively')]);
export function pack(rows, { without = () => false, top = '' } = {}) { return zip([[`${top}index.json`, Buffer.from(JSON.stringify(rows))], ...rows.filter(r => !without(r)).map((r, i) => [`${top}clips/${r.id}.wav`, wav(r.seconds, 180 + (i * 37) % 400)])]); }
export const everything = opts => pack([...LIST.pieces.map(q => row(q.id, q.text, q.mood)), ...rowsOf(LIST.names)], opts);
export const own = names => pack(rowsOf(names.map((text, i) => ({ id: `p${String(i).padStart(2, '0')}`, text }))));
if (process.argv[1]?.endsWith('pack.mjs')) { writeFileSync(process.argv[2], everything()); console.log(process.argv[2]); }
