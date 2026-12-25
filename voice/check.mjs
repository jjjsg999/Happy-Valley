// Looks at a pack of recorded clips before it goes into the game. Usage: node voice/check.mjs caller-pack.zip
import { readFileSync } from 'node:fs';
import { Pack, plain } from '../src/client/tv/recorded.js';
const file = process.argv[2], data = readFileSync(file), LIST = JSON.parse(readFileSync(new URL('./clips.json', import.meta.url))), p = await Pack.open(new Uint8Array(data).buffer);
const lost = LIST.pieces.filter(q => !p.said.has(`${q.mood} ${q.text}`)), nameless = LIST.names.filter(q => !p.names.has(plain(q.text))), known = new Set([...LIST.names.map(q => q.id)]), strange = [...p.names.values()].filter(q => !known.has(q.base)).length;
console.log(`${(data.length / 1e6).toFixed(1)} MB, ${p.files.size} clips. Pieces: ${p.said.size} of ${LIST.pieces.length}. Names: ${p.names.size} of ${LIST.names.length}.`);
if (lost.length) console.log(`Pieces that are not there (the caller uses another wording): ${lost.map(q => `${q.id} ${q.text}`).join(' | ')}`); if (nameless.length) console.log(`Names that are not there: ${nameless.map(q => q.text).join(', ')}`);
const bad = []; if (strange) bad.push(`${strange} names that are not in the public list. Private names must not go into the game`); if (data.length > 24e6) bad.push('too large: Cloudflare takes files up to 25 MB'); if (nameless.some(q => q.kind !== 'name')) bad.push('a rival or a horse has no name'); if (lost.reduce((a, q) => a + q.uses, 0) > 3000) bad.push('too many of the most used pieces are missing');
console.log(bad.length ? `NOT READY: ${bad.join('. ')}.` : 'Ready for the game.'); process.exitCode = bad.length ? 1 : 0;
