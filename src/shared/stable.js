// Who rides what, and what they wear. Names, colours and pictures belong to the client: here everything is a number.
// Nothing here touches the race: whoever calls this passes random numbers of its own, never the race's.
import { STYLE_KEYS } from './field.js';

// The horses, by the style they always run in. Their place in this list is their number: it also picks the name (text.js) and the coat (scene.js).
export const STABLE = ['closer', 'leader', 'stalker', 'stalker', 'leader', 'closer', 'closer', 'stalker', 'stalker', 'closer', 'leader', 'leader'];
export const JOCKEYS = 9;                                  // the computer's jockeys: rivals in text.js
export const ROLES = ['jockey', 'spectator'];
const draw = (list, rnd) => list.splice(Math.floor(rnd() * list.length), 1)[0];

// styles: what each runner rides, in gate order. A horse for each, never the same one twice. (A field has at most four of a style, and so has the stable.)
export function drawHorses(styles, rnd = Math.random) {
  const free = Object.fromEntries(STYLE_KEYS.map(k => [k, STABLE.flatMap((s, i) => s === k ? [i] : [])]));
  return styles.map(k => draw(free[k], rnd));
}
export function drawJockeys(n, rnd = Math.random) { const free = Array.from({ length: JOCKEYS }, (_, i) => i); return Array.from({ length: n }, () => draw(free, rnd)); }

// A jacket: [its colour, the colour of the cap and the pattern, the pattern]. The colours are in client/jackets.js. Cap 0 is white.
// Patterns 6 to 9 are earned: see RANKS in career.js. They are for looks only, so nobody but the phone itself checks that. The last one is the gold jacket, whose colours are fixed.
export const JACKETS = 8, CAPS = 8, PATTERNS = 10, FREE = 6, GOLD = 9, GOLD_JACKET = [7, 3, GOLD];
const SAME = [1, 2, 3, 4, 5, -1, 6, 7];                    // the cap of the same colour as each jacket
const READY = [[0, 0, 1], [4, 0, 0], [3, 3, 3], [6, 0, 5]]; // for a phone that sends none: by seat
export const readyJacket = seat => READY[seat % 4].slice();
export function cleanJacket(v) { // null if it is not one
  const ok = (x, n) => Number.isInteger(x) && x >= 0 && x < n; if (!Array.isArray(v) || v.length !== 3 || !ok(v[0], JACKETS) || !ok(v[1], CAPS) || !ok(v[2], PATTERNS)) return null;
  if (v[2] === GOLD) return GOLD_JACKET.slice();
  return [v[0], SAME[v[0]] === v[1] ? 0 : v[1], v[2]]; // a pattern has to show
}
export const anyJacket = (rnd = Math.random) => cleanJacket([Math.floor(rnd() * JACKETS), Math.floor(rnd() * CAPS), Math.floor(rnd() * FREE)]);
