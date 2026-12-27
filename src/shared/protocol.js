// The message format between phones and the room, and the checks on everything a phone sends.
//
// Phone to room:  join {v, name, style, token, create, role, jacket, person, back} (person: their number in the group, back: it had joined before)  ready {ready}  style {style}  name {name}  role {role}  jacket {jacket}  setup {game, course, time, mode, random}  start
//                 pick {style, gate} from a rider in a cup, pick {runner} from a spectator before a race  next  again  lobby  leave  away  in {steer: -1|0|1, effort: 0..3, whip: 1}  ping {c}
//                 test {speed, close}  (only a test server listens to it)
// Big screen to room:  watch {v, create}  away  leave  ping {c}. A big screen only watches: anything else it sends is ignored
// Room to phone:  lobby  cup  start  wait (a shorter countdown)  with (which runner a spectator is with)  s (snapshot)  result  again  pong  full  none  taken  dropped  moved (this person is on another phone now)  old  career {fact, view} (what a race was worth: career.js). A big screen gets the same, with nobody's name in `you`, and season (the group's table for the month)
// Phones send intentions only. There is no message that carries a position.
import { STYLE_KEYS, FIELD_SIZE } from './field.js';
import { ROLES, cleanJacket } from './stable.js';
import { COURSES, MODES } from './race.js';
import { GATES, TIMES, usualTime } from './cup.js';

export const VERSION = 6; // a page older than the server is told to reload
export const MAX_BYTES = 300, NAME_MAX = 12;
export const GAMES = ['single', 3, 5];
export const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O: they read like 1 and 0
export const CODE_RE = /^[A-HJ-NP-Z]{4}$/;
export const makeCode = (rnd = Math.random) => Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(rnd() * CODE_LETTERS.length)]).join('');

export function cleanName(v) {
  if (typeof v !== 'string') return '';
  const s = v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, NAME_MAX).join('').trim();
}

// Returns a clean copy of a message, or null if it is malformed, oversized or unknown.
export function parse(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_BYTES) return null;
  let m; try { m = JSON.parse(raw); } catch { return null; }
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  switch (m.k) {
    case 'join':
      if (typeof m.token !== 'string' || !/^[a-z0-9-]{8,64}$/i.test(m.token) || !STYLE_KEYS.includes(m.style)) return null;
      return { k: 'join', v: Number.isInteger(m.v) ? m.v : 1, name: cleanName(m.name), style: m.style, token: m.token, create: m.create === true, role: ROLES.includes(m.role) ? m.role : 'jockey', jacket: cleanJacket(m.jacket), person: Number.isInteger(m.person) && m.person > 0 && m.person < 10000 ? m.person : null, back: m.back === true };
    case 'watch': return { k: 'watch', v: Number.isInteger(m.v) ? m.v : 1, create: m.create === true };
    case 'ready': return { k: 'ready', ready: m.ready === true };
    case 'name': return { k: 'name', name: cleanName(m.name) };
    case 'style': return STYLE_KEYS.includes(m.style) ? { k: 'style', style: m.style } : null;
    case 'role': return ROLES.includes(m.role) ? { k: 'role', role: m.role } : null;
    case 'jacket': { const jacket = cleanJacket(m.jacket); return jacket && { k: 'jacket', jacket }; }
    case 'setup': return GAMES.includes(m.game) && Object.hasOwn(COURSES, m.course) && Object.hasOwn(MODES, m.mode) ? { k: 'setup', game: m.game, course: m.course, time: TIMES.includes(m.time) ? m.time : usualTime(m.course), mode: m.mode, random: m.random === true } : null;
    case 'pick':
      if (Number.isInteger(m.runner)) return m.runner >= 0 && m.runner < FIELD_SIZE ? { k: 'pick', runner: m.runner } : null;
      return STYLE_KEYS.includes(m.style) ? { k: 'pick', style: m.style, gate: Object.hasOwn(GATES, m.gate) ? m.gate : undefined } : null;
    case 'start': case 'next': case 'again': case 'lobby': case 'leave': case 'away': return { k: m.k };
    case 'ping': return typeof m.c === 'number' && Number.isFinite(m.c) ? { k: 'ping', c: m.c } : null;
    case 'test': return { k: 'test', speed: [1, 2, 3, 4, 5, 6, 7, 8].includes(m.speed) ? m.speed : 1, close: [1, 2, 3].includes(m.close) ? m.close : 0 };
    case 'in': {
      const o = { k: 'in' };
      if ([-1, 0, 1].includes(m.steer)) o.steer = m.steer;
      if ([0, 1, 2, 3].includes(m.effort)) o.effort = m.effort;
      if (m.whip === 1) o.whip = 1;
      return o;
    }
    default: return null;
  }
}
