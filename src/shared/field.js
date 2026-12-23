// Who is in the race: the people first, then AI horses up to ten.
export const RIDERS_MAX = 4, FIELD_SIZE = 10;
export const STYLE_KEYS = ['leader', 'stalker', 'closer'];
export const START_EFFORT = { leader: 3, stalker: 2, closer: 1 };
const WANT = { leader: 3, stalker: 4, closer: 3 }; // the mix that tested as balanced

// Returns ten entries in gate order. People keep their chosen style; AI horses take whatever brings the field closest to 3/4/3.
export function makeField(humans, rnd = Math.random) {
  const want = { ...WANT }, out = humans.map(h => ({ ...h, human: true }));
  for (const h of humans) want[h.style]--;
  while (out.length < FIELD_SIZE) { const k = STYLE_KEYS.slice().sort((a, b) => want[b] - want[a])[0]; want[k]--; out.push({ style: k, name: '', human: false }); }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } // draw the gates
  return out;
}
