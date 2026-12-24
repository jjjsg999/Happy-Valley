// The race caller: decides what is worth saying, and when. No words, sound or browser code here. The words are in calls.js, and a voice speaks them.
// Everything it says is taken from the race as it is at that moment, so it can never be wrong about who is where.
// It never says what a player did wrong, and never names a winner that a photo still has to settle.
import { contested, home } from './photo.js';
import { gradeAt } from './race.js';

export const LENGTH = 2.4;                                    // metres in one horse's length
const QUIET = [0, 0.5, 0.3, 0.1];                            // seconds of silence between two calls: calm, building, shouting. A real caller hardly stops
const AGAIN = { run: 21, order: 16, clear: 19, sits: 10, cover: 12, rail: 14, wide: 12, back: 12, behind: 9, pair: 8, mount: 6, takes: 5, moves: 7, charge: 2.6, chase: 3.2, third: 4, whip: 99, duel: 2.8, pass: 2, holds: 2.6, field: 24, other: 6 }; // seconds before the same kind of call comes back
const NOSE = 2.3;                                             // metres: a finish closer than this might need a photo (CLOSE in photo.js, and a little more)

export class Caller {
  // course: from COURSES. runners: [{ person }] in gate order.
  constructor({ course, runners }) {
    Object.assign(this, { course, runners, people: runners.map((r, i) => r.person ? i : -1).filter(i => i >= 0), once: new Set(), last: {}, about: runners.map(() => -99), ends: -99, level: 1, past: [], leader: null, since: 0, named: null, whips: null, contest: undefined, first: -1, row: 0, hush: false, field: null });
    this.bend = course.bends.at(-1) || null;
  }
  // Ask often, about ten times a second. wait: seconds until the off. busy: is the voice still speaking? Returns null, or a call:
  //   { key, who: [gate order], n, m, level: 1 calm, 2 building, 3 shouting, cut: true if it may interrupt }
  // The voice then tells the caller when it has finished: spoken(t).
  look(race, wait = 0, busy = false) {
    const t = wait > 0 ? -wait : race.t, c = this.watch(race, t); let call = this.must(race, t, c); if (call && busy && !call.cut) call = null; // it keeps its turn, and is tried again
    if (!call && !busy && t - this.ends >= QUIET[c.level]) call = this.may(race, t, c);
    if (!call) return null;
    const { then, ...said } = call; then?.(); call = { who: [], n: 0, m: 0, level: c.level, cut: false, ...said }; if (call.once !== false) this.once.add(call.key); this.last[call.key] = t; for (const i of call.who) this.about[i] = t; if (call.who.length) { this.row = call.who[0] === this.first ? this.row + 1 : 1; this.first = call.who[0]; } this.ends = t; return call;
  }
  spoken(t) { this.ends = t; }
  watch(R, t) { // what has changed
    const O = R.order, L = O[0], left = Math.max(0, this.course.len - L.s), sprint = this.course.sprint; if (L.i !== this.leader) { this.leader = L.i; this.since = t; }
    if (!this.past.length || t - this.past.at(-1).t >= 0.5) { this.past.push({ t, rank: R.horses.map(h => O.indexOf(h)), s: R.horses.map(h => h.s) }); if (this.past.length > 9) this.past.shift(); }
    this.whips ??= R.horses.map(h => h.whips); const cracked = R.horses.filter((h, i) => h.whips < this.whips[i]); this.whips = R.horses.map(h => h.whips); if (cracked.length) this.cracked = { t, i: (cracked.find(h => this.runners[h.i].person) || cracked[0]).i };
    return { O, L, left, level: this.level = R.finished ? 2 : left <= 200 ? 3 : left <= sprint + 60 ? 2 : 1 };
  }
  did(key) { return this.once.has(key); }
  ready(key, t) { return t - (this.last[key] ?? -99) >= AGAIN[key] * (this.hush && this.level < 3 ? 0.5 : 1); }
  gap(a, b) { return a.s - b.s; }

  // Calls that have their moment. Tried first.
  must(R, t, { O, L, left }) {
    const c = this.course, half = Math.round((c.len / 2) / 100) * 100, lead = () => { this.named = L.i; };
    if (t < 0) { if (!this.did('welcome')) return { key: 'welcome', level: 1 }; if (!this.did('people') && this.people.length && t > -4.4 && t < -1.8) return { key: 'people', who: this.people, level: 2 }; return null; }
    if (!R.finished) {
      if (!this.did('off')) return t < 1.5 ? { key: 'off', level: 3, cut: true } : (this.once.add('off'), null);
      if (left <= c.sprint - 60) this.once.add('straight');
      if (left <= c.sprint && !this.did('straight')) return { then: lead, key: 'straight', who: [L.i, O[1].i], n: this.gap(L, O[1]) / LENGTH, m: Math.round(c.sprint / 100) * 100, level: 2, cut: true };
      if (left <= 205 && left > 172 && !this.did('two')) return { then: lead, key: 'two', who: [L.i, O[1].i], n: this.gap(L, O[1]) / LENGTH, level: 3 };
      if (left <= 105 && left > 78 && !this.did('one')) return { then: lead, key: 'one', who: [L.i], level: 3 };
      if (left <= 56 && left > 34 && !this.did('fifty')) return { then: lead, key: 'fifty', who: [L.i], level: 3 };
      if (this.bend && L.s >= this.bend.from && L.s < this.bend.from + 60 && !this.did('bend')) return { key: 'bend', who: [L.i], n: (L.s - O[5].s) / LENGTH, level: 2 };
      const g = gradeAt(c, L.s); if (g < 0 && !this.did('dip')) return { key: 'dip', level: 1 }; if (g > 0 && !this.did('rise')) return { key: 'rise', level: 1 };
      if (t > 8 && !this.did('early')) { this.once.add('early'); lead(); } // the screen came in late, or was hidden: go on from here
      if (t > 2 && !this.did('early')) return { then: lead, key: 'early', who: [L.i, O[1].i], level: 1 };
      if (left <= half && left > half - 40 && !this.did('half')) return { key: 'half', m: half, who: [L.i], level: 1 };
      return null;
    }
    // They are coming home.
    if (!this.did('line')) { const second = R.horses.filter(h => h !== L).reduce((a, h) => h.done ? Math.max(a, 1e9) : Math.max(a, h.s), 0), close = second >= 1e9 || c.len + (R.t - L.done) * 17 - second < NOSE; this.once.add('line'); this.open = close || R.t - L.done > 1.5; if (R.t - L.done > 1.5) return null; return close ? { key: 'tight', level: 3, cut: true } : { key: 'wins', who: [L.i], n: (L.s - second) / LENGTH, level: 3, cut: true }; }
    if (R.finished < 4) return null; this.four ??= t; // a moment later the first four have the server's own times, not this screen's forecast
    if (t - this.four >= 0.4 && this.contest === undefined) {
      const order = home(R.horses), contest = contested(order), then = () => { this.contest = contest; };
      if (contest) return { ...this.doubt(contest, order[0].i), then };
      return { then, key: this.open ? 'winsAfter' : 'placed', who: order.slice(0, 3).map(o => o.i), level: 2 };
    }
    return null;
  }
  // Calls to choose from in a quiet moment: the best story goes first.
  may(R, t, { O, L, left, level }) {
    if (t < 3 || !this.did('off')) return null;
    if (R.finished) { 
      if (this.contest === undefined) return null; const q = this.contest, order = home(R.horses), at = order.findIndex((o, k) => k > 2 && this.runners[o.i].person && !this.did(`home${o.i}`) && o.i !== q?.first && o.i !== q?.second); if (at < 0) return null;
      const { i } = order[at]; return { then: () => this.once.add(`home${i}`), key: 'home', who: [i], n: at + 1, level: 1, once: false };
    }
    if (left < 26) return left > 7 && !this.did('last') ? { key: 'last', who: [L.i], level: 3 } : null; // the name in front, once more, right up to the line
    if ( [[this.course.sprint, 24], [200, 14], [100, 12], [56, 9]].some(([m, k]) => left > m && left < m + k)) return null; // the next words belong to the finish, the straight or the 200 m mark
    this.hush = t - this.ends > 2.4; // too quiet for too long: be easier to please
    const sprint = this.course.sprint, old = this.past[0], list = [], add = (score, key, who, more = {}) => { if (this.ready(key, t)) list.push({ score, key, who, ...more }); }, person = h => this.runners[h.i].person, fresh = h => Math.min(26, t - this.about[h.i]), bend = this.course.bends.some(b => L.s > b.from - 40 && L.s < b.from + b.len);
    if (this.did('early') && this.leader !== this.named && t - this.since > (level === 3 ? 0.35 : 1.2)) list.push({ score: 99, key: level > 1 ? 'pass' : 'takes', who: [L.i], then: () => { this.named = L.i; } });
    // A run through the whole field, front to back, as real callers do two or three times in a race. It comes in three or four parts, and each part is taken from the race when it is said.
    if (level === 1 && this.field) { const rest = O.filter((h, k) => k > 2 && !this.field.said.has(h.i)); if (!rest.length) this.field = null; else if (t - this.field.t > 7) { this.field = null; delete this.last.run; } // broken off: start another one soon
       else { const end = rest.length <= 4, part = rest.slice(0, end ? 4 : 3); list.push({ score: 90, key: end ? 'tail' : 'then', who: part.map(h => h.i), n: O.indexOf(part[0]) + 1, then: () => { for (const h of part) this.field?.said.add(h.i); if (end) this.field = null; else this.field.t = t; } }); } } else { if (this.field) delete this.last.run; this.field = null; }
    if (level === 1 && !this.field && t > 7 && left > sprint + 210 && !(this.bend && L.s > this.bend.from - 150 && L.s < this.bend.from + 60)) add(33, 'run', [L.i, O[1].i, O[2].i], { then: () => { this.field = { said: new Set([L.i, O[1].i, O[2].i]), t }; this.last.order = t; } });
    const race = () => { // the front of the race, in the straight
      if (O[1].v > L.v + 0.15 && this.gap(L, O[1]) >= 0.9 && this.gap(L, O[1]) < 7) add(30, 'chase', [O[1].i, L.i], { n: this.gap(L, O[1]) / LENGTH }); if (fresh(O[2]) > 2.4) add(16 + (person(O[2]) ? 8 : 0), 'third', [O[2].i]);
    };
    if (level === 3) {
      if (this.gap(L, O[1]) < 0.9) add(60, 'duel', [L.i, O[1].i]); else add(20, 'holds', [L.i], { n: this.gap(L, O[1]) / LENGTH });
      race(); for (const h of O.slice(1, 5)) if (h.v > L.v + 0.35 && this.gap(L, h) < 9) add(40 + (person(h) ? 12 : 0) + Math.min(12, fresh(h)), 'charge', [h.i], { n: O.indexOf(h) + 1 });
      if (this.cracked && t - this.cracked.t < 1.2 && t - (this.last.whip ?? -9) > 2.2 && this.runners[this.cracked.i].person && !this.did(`whip${this.cracked.i}`)) list.push({ score: 50, key: 'whip', who: [this.cracked.i], then: () => this.once.add(`whip${this.cracked.i}`) });
    } else {
      for (const i of this.people) { const h = R.horses[i], k = O.indexOf(h), up = old.rank[i] - k; if (k === 0) continue;
        if (up >= 2 && t > 8) add(34 + 3 * up, 'moves', [i], { n: k + 1 });
        const w = 8 + 1.6 * fresh(h); if (t < 7 || fresh(h) < 3.4) continue;
        if (level === 1 && !this.did(`mount${i}`)) list.push({ score: w + 4, key: 'mount', who: [i], n: k + 1, then: () => this.once.add(`mount${i}`) }); if (k < 8) add(w + 0.8, 'behind', [i], { n: k + 1, m: this.gap(L, h) / LENGTH });
        if (level === 2) add(w, 'sits', [i], { n: k + 1 }); else if (k >= 6) add(w + 2, 'back', [i], { n: k + 1 }); else if (h.cover && h.x > 1.8) add(w + 1.5, 'cover', [i], { n: k + 1 }); else if (h.x < 1.6 && k < 6 && bend) add(w + 1, 'rail', [i], { n: k + 1 }); else if (h.x > 5.2 && !h.blocked) add(w + 0.5, 'wide', [i], { n: k + 1 }); else add(w, 'sits', [i], { n: k + 1 }); }
      for (let k = 1; k < 8; k++) if (O[k].s - O[k + 1].s < 0.6 && left > sprint) { add(14.5 + (person(O[k]) || person(O[k + 1]) ? 3 : 0) + Math.min(3, Math.min(fresh(O[k]), fresh(O[k + 1])) / 5), 'pair', [O[k].i, O[k + 1].i], { n: k + 1 }); break; }
      if (t > 9) { add(18, 'order', [L.i, O[1].i, O[2].i]); if (this.gap(L, O[1]) > 2.6 * LENGTH) add(21, 'clear', [L.i], { n: this.gap(L, O[1]) / LENGTH }); }
      if (level === 1 && t > 9) { // the rest of the field
        const spread = this.gap(L, O[9]) / LENGTH, h = O.slice(1, 6).filter(q => !person(q)).sort((a, b) => this.about[a.i] - this.about[b.i])[0];
        add(16, 'field', [], { n: spread }); if (h) add(13 + Math.min(6, fresh(h) / 4), 'other', [h.i], { n: O.indexOf(h) + 1 });
      }
      if (level === 2 && left <= sprint) { race(); add(15, this.gap(L, O[1]) < 0.9 ? 'duel' : 'holds', this.gap(L, O[1]) < 0.9 ? [L.i, O[1].i] : [L.i]); }
      if (level === 2) for (const h of O.slice(1, 6)) if (h.v > L.v + 0.4) add(24 + (person(h) ? 10 : 0), 'charge', [h.i], { n: O.indexOf(h) + 1 });
    }
    if (level < 3) for (const q of list) if (q.who.length && q.who[0] === this.first && q.score < 99) q.score -= 7 * this.row; // not the same name again and again
    list.sort((a, b) => b.score - a.score); const best = list[0]; if (!best || (level === 1 && !this.hush && best.score < 14)) return null;
    const { score, ...call } = best; return { ...call, level: Math.max(level, best.key === 'moves' ? 2 : 1), once: false };
  }
  // A photo will decide. The two names go in gate order, so that the order gives nothing away. When only a place is in doubt, the winner is known: say who won if nobody has yet.
  // (Also for the screen to use, if its replay starts before there was a moment to say it.)
  doubt(contest, winner) { return { key: 'photo', who: [...[contest.first, contest.second].sort((p, q) => p - q), winner], n: contest.place, m: contest.place > 1 && this.open ? 1 : 0, level: 2 }; }
  // After the photo has been shown, with the result, and in a cup. order: [{ i, time }] from first to last. leader, champion: a gate number, or a name put in its place by the speaker.
  settled(contest) { return { key: 'settled', who: [contest.first, contest.second], n: contest.place, margin: contest.margin, level: 2, cut: false }; }
  result(order) { return { key: 'result', who: order.slice(0, 3).map(o => o.i), time: order[0].time, level: 1, cut: false }; }
  // The cup has its own riders, so these two carry names. ran: races run so far.
  table(names, points, ran, tie = false) { return { key: tie ? 'level' : 'table', who: [], names, n: ran, m: points, level: 1, cut: false }; }
  champion(names, points) { return { key: 'champion', who: [], names, m: points, level: 3, cut: false }; }
}
