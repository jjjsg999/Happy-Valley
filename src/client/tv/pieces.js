// The recorded Cantonese caller: which clips it needs, and how a sentence is put together from them.
// A sentence from src/client/tv/calls.js is cut at the names. The names are recorded once in each mood, and so is every piece of text between them.
// Used by voice/list.mjs, which writes the list for the recording, and by recorded.js, which plays the clips.
export const CALM = 'calm', LIVELY = 'lively';
// Each kind of call has one mood, the one it has in nearly every race. Calm lines are made in way Y, lively ones (building and shouting) in way X.
export const MOOD = Object.fromEntries([
  ...'welcome early pair takes mount run then tail dip rise clear other order half behind home result field cover sits wide back rail table'.split(' ').map(k => [k, CALM]),
  ...'people off bend straight chase third two charge pass one duel fifty last tight photo settled holds wins placed moves whip winsAfter level champion'.split(' ').map(k => [k, LIVELY])]);
// Names stand in the text as single private characters, so that a sentence can be cut without knowing them.
export const NAME = 0xe000, HORSE = 0xe100;
export const nameMark = i => String.fromCodePoint(NAME + i), horseMark = i => String.fromCodePoint(HORSE + i);
const MARKS = /([\ue000-\ue1ff])/, STOP = /^[，。！？、\s]+/;
// Numbers that take too many values to be recorded whole are read from their digits: the winner's time, and points in the cup.
const spell = n => n.match(/[二三四五六七八九]?十|百|./g);
function digits(run) {
  let m = /^時間(?:(.)分)?(零)?(.+)秒(.)(.)。$/.exec(run); if (m) return ['時間', ...(m[1] ? [`${m[1]}分`] : []), ...(m[2] ? ['零'] : []), ...spell(m[3]), '秒', m[4], m[5]];
  m = /^(暫時領先，有|同分，各有)(.+)分([。！])$/.exec(run); if (m) return [m[1], ...spell(m[2]), `分${m[3]}`];
  return null;
}
// Two numbers in one piece would need every pair of them: such a piece is cut at its comma.
const both = /第.+，離頭馬/;
export function pieces(key, text) {
  const mood = MOOD[key], out = [];
  for (const part of text.replace(/\s+/g, '').split(MARKS)) {
    if (!part) continue;
    if (MARKS.test(part)) { const c = part.codePointAt(0); out.push(c >= HORSE ? { horse: c - HORSE, mood } : { name: c - NAME, mood }); continue; }
    const stop = STOP.exec(part)?.[0] ?? ''; if (stop && out.length) out.at(-1).stop = stop.at(-1); // a comma or an exclamation mark after a name is a short rest, not a sound
    const run = part.slice(stop.length); if (!run) continue;
    const cut = key === 'welcome' ? run.match(/跑馬地盃決賽！|第.場，|.+$/g) : digits(run) ?? (both.test(run) ? run.split(/(?<=，)/) : [run]);
    for (const t of cut) out.push({ text: t, mood });
  }
  return out;
}
