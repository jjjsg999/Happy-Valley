// The horse as a coach, for Normal. It says what to do next and never what went wrong. One short line at a time, and nothing here changes the race.
// Runs on each phone, on the race as that phone shows it, and only for its own rider. Words for every key are in docs/GLOSSARY.md.
import { gradeAt } from './race.js';

export const GOOD_HEART = 60;    // Heart at the sprint point that counts as having done the horse's job
export const LEARNED = 2;        // after this many good races with a style, only the timing hints are left
const TIMING = ['drive', 'whip', 'up', 'down', 'home', 'keepWhip']; // hints that are never retired
const URGENT = ['drive', 'whip', 'round', 'home', 'keepWhip', 'steady'];      // these may replace a line that has just appeared
const TOUCH = { leader: [0, 3], stalker: [2.5, 9], closer: [6, 14] }; // metres behind the leader: closer than the first is too eager, further than the second is losing touch
const SHOW = 2.6, GAP = 3.2, AGAIN = 9;   // seconds a line stays, seconds between lines, seconds before the same one is said again

// What to call before the race: the one job of this style. After it, course.key for the one thing to know about the course.
export const job = style => `job.${style}`;

// Is there room ahead on this line, and on which side is there more? -1 towards the rail, 1 away from it, 0 stay.
function ahead(R, h, x) { let g = 30; for (const o of R.horses) if (o !== h && !o.done) { const d = o.s - h.s; if (d > -2.6 && d < g && Math.abs(o.x - x) < 1.15) g = Math.max(0, d); } return g; }
function side(R, h, good) { // the nearest line that good() accepts
  for (let k = 0.6; k < 5; k += 0.6) for (const q of [-1, 1]) { const x = h.x + q * k; if (x > 0.8 && x < R.course.width - 1.2 && good(ahead(R, h, x)) && ahead(R, h, h.x + q * 1.2) > 1) return q; } return 0;
}

export class Coach {
  constructor(style, { goodRuns = 0 } = {}) {
    this.style = style; this.light = goodRuns >= LEARNED; this.key = null; this.side = 0; this.since = 9; this.said = {}; this.t = 0;
    this.sum = { run: 0, happy: 0, heart: null, atSprint: null, bumps: 0, tiredAt: 0, early: 0, led: false, whips: 0, left: 0, up: 0, hill: 0, place: null };
  }
  // The most useful thing to do now, or null.
  want(R, h) {
    const c = R.course, left = c.len - h.s, [a, b] = h.st.zone, final = left <= c.sprint, g = gradeAt(c, h.s);
    if (h.done || R.t < 5) return null;
    if (h.sayT > 0 && h.say === 'early') return ['keepWhip'];
    if (final) {
      if (h.stamina <= 0 && left < 260 && !this.said.home) return ['home'];
      const spare = h.stamina / Math.max(1, left / 18.5), ready = spare > (h.heart > 30 ? 3.2 : 4) || left < 200;
      if (h.effort < 3 && ready) return ['drive'];
      if (h.blocked || ahead(R, h, h.x) < 4) { const q = side(R, h, d => d > 9); if (q) return ['round', q]; }
      if (h.effort === 3 && left < 250 && h.whips > 0 && h.burst <= 0) return ['whip'];
      if (h.effort === 3 && !ready && left > 230) return ['hold'];
      return null;
    }
    const budget = h.stamina - (left - c.sprint + 20) * 0.052 * R.pace;
    if (h.effort === 3 && R.t > 7) return ['save'];
    if (g < 0 && h.effort >= 2) return ['down'];
    if (budget < 34 && h.effort > 1) return ['breathe'];
    if (g > 0 && h.effort < 2 && budget > 40) return ['up'];
    // Stay in touch with the leader first, then find the right place, then shelter. Judged by metres as well as by place: a good place 20 m behind is a lost race.
    const lead = R.order[0].s - h.s, [near, far] = TOUCH[this.style];
    if (h.effort === 0 && (lead > near || h.rank >= a)) return ['steady'];                          // enough: back to Settle
    if (h.effort === 2 && lead < (near + far) / 2 && h.rank <= b && g <= 0 && (a > 1 || budget < 45)) return [h.rank < a ? 'dropBack' : 'steady'];
    if (lead > far && h.effort < 2) return ['moveUp'];
    if (lead < near && h.rank < a && h.effort > 0) return ['dropBack'];
    if (h.rank > b && h.effort < 2) return ['moveUp'];
    if (a >= 3 && !h.cover) { const q = side(R, h, d => d > 1.5 && d < 9); if (q) return ['tuck', q]; }
    if (h.happy) return ['good'];
    return null;
  }
  // Call every frame. Returns the key of the line to show, or null. this.side says which way for 'round' and 'tuck'.
  look(R, h, dt) {
    this.watch(R, h, dt); this.t += dt; this.since += dt;
    if (this.key && this.since > SHOW) this.key = null;
    const w = this.want(R, h); if (!w || (this.light && !TIMING.includes(w[0]))) return this.key;
    const [k, q = 0] = w, urgent = URGENT.includes(k); if (k === this.key && q === this.side) return this.key;
    if (this.since < (urgent ? 1.2 : GAP) || this.t - (this.said[k] ?? -99) < (k === 'whip' ? 2.4 : k === 'good' ? 14 : urgent ? 4 : AGAIN)) return this.key;
    this.key = k; this.side = q; this.since = 0; this.said[k] = this.t; return k;
  }
  watch(R, h, dt) {
    const m = this.sum, c = R.course, left = c.len - h.s; if (R.t <= 0) return;
    if (h.done) { m.place ??= h.rank; return; }
    if (left > c.sprint) { m.run += dt; if (h.happy) m.happy += dt; const g = gradeAt(c, h.s); if (g) { m.hill += dt; if (g > 0 ? h.effort >= 2 : h.effort <= 1) m.up += dt; } }
    else if (m.heart === null) { m.heart = Math.round(h.heart); m.atSprint = h.rank; }
    if (h.effort === 3 && R.t > 7 && left > 200 && h.stamina / Math.max(1, left / 18.5) < 3.2) m.early += dt; // driving before there is Stamina for it
    if (h.rank === 1 && R.t > 8) m.led = true;
    if (h.say === 'bump' && h.sayT > 1.35 && !this.hit) m.bumps++; this.hit = h.say === 'bump' && h.sayT > 1.35;
    if (h.stamina <= 0 && !m.tiredAt) m.tiredAt = left; m.whips = h.whips; m.left = h.stamina;
  }
  // The short report: the best moment, Heart at the sprint point, and one thing to try. place: the final place.
  report(place) {
    const m = this.sum, passed = (m.atSprint ?? place) - place, share = Math.round(100 * m.happy / Math.max(1, m.run)), heart = m.heart ?? 0;
    const best = passed >= 2 ? ['passed', passed] : share >= 55 ? ['spot', share] : heart >= 70 ? ['bigHeart', heart] : m.led ? ['led'] : m.hill > 4 && m.up / m.hill > 0.7 ? ['hills'] : !m.bumps ? ['clean'] : passed === 1 ? ['passed', 1] : ['together'];
    const next = heart < 45 ? [`sit.${this.style}`] : place === 1 ? ['tryStyle'] : m.early > 3 && m.tiredAt > 60 ? ['later'] : m.left > 14 ? ['sooner'] : m.whips >= 2 && m.tiredAt < 60 ? ['useWhip'] : m.hill > 4 && m.up / m.hill < 0.4 ? ['tryHills'] : ['tryStyle'];
    return { best, heart, next, good: heart >= GOOD_HEART };
  }
}
