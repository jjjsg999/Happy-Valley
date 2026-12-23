// Version 2 race rules. No graphics, browser or server code, so the same file runs on the server, on phones and in tests.
// Distances in metres. s = distance run along the rail, x = metres out from the rail.
// The numbers were tuned together by simulation (see next/README.md). Do not change one by itself.

export const EFFORT = ['Rein in', 'Settle', 'Press', 'Drive'];
const SPEED = [14.4, 16.0, 17.2, 18.4];
const HILL = 0.045;                        // the one steepness used
const UP = [1.5, 1.3, 0.55, 0.35];         // speed lost uphill at each effort: pushing uphill keeps your speed
const DOWN = [1, 0.9, 0.35, 0.1];          // speed gained downhill at each effort: letting the horse run down is almost free
const RANGE = 14;                          // Stamina between one step of AI ability and the next

// Hong Kong races clockwise, so every bend turns right and the rail is on the rider's right. The rules only know "distance from the rail"; track.js turns it into left and right.
// The bends were traced from OpenStreetMap and closed to a lap of 1410 m at Happy Valley and 1899 m at Sha Tin. Only Happy Valley 1650 m is more than a lap.
//   gate: a little extra Stamina by gate, for each mode. Normal evens the gates out. Expert follows real results: Happy Valley favours the inside, Sha Tin much less, the straight not at all.
//   suits: extra Stamina by style. best: the style the course favours, null for none.
const wide = most => Array.from({ length: 10 }, (_, i) => most < 0 ? -most * (9 - i) / 9 : most * i / 9);
const deg = a => a * Math.PI / 180;
// Happy Valley's back straight runs down, then up again.
const DIP = from => [{ from, to: from + 120, grade: -HILL }, { from: from + 120, to: from + 240, grade: HILL }];
export const COURSES = {
  valley1200: { key: 'valley1200', place: 'valley', len: 1200, width: 15, sprint: 312, bends: [{ from: 149, len: 130, angle: deg(60) }, { from: 558, len: 130, angle: deg(45) }, { from: 688, len: 200, angle: deg(122) }], hills: DIP(300), gate: { normal: wide(4.2), expert: wide(-0.8) }, suits: { leader: -1, stalker: 1, closer: 0 }, best: 'leader' },
  valley1650: { key: 'valley1650', place: 'valley', len: 1650, width: 15, sprint: 312, bends: [{ from: 263, len: 310, angle: deg(133) }, { from: 599, len: 130, angle: deg(60) }, { from: 1008, len: 130, angle: deg(45) }, { from: 1138, len: 200, angle: deg(122) }], lap: 1410, hills: DIP(750), gate: { normal: wide(6.7), expert: wide(2.7) }, suits: { leader: -4.1, stalker: 3.3, closer: 0.9 }, best: 'stalker' },
  shatin1600: { key: 'shatin1600', place: 'shatin', len: 1600, width: 15, sprint: 430, bends: [{ from: 668, len: 502, angle: Math.PI }], hills: [], gate: { normal: wide(3.1), expert: wide(0.1) }, suits: { leader: -1.2, stalker: 0.1, closer: 1.1 }, best: 'closer' },
  shatin1000: { key: 'shatin1000', place: 'shatin', len: 1000, width: 15, sprint: 400, bends: [], hills: [], gate: { normal: wide(0), expert: wide(0) }, suits: { leader: -1.1, stalker: 2.1, closer: -1 }, best: null },
};

// Each style is happy in a different part of the race. Being happy fills Heart, the fuel for the final kick.
export const STYLES = {
  leader:  { name: 'Leader',  stamina: 106, kick: 1.0, heart: 3.0,  zone: [1, 2],  person: 1 },
  stalker: { name: 'Stalker', stamina: 98,  kick: 1.5, heart: 3.0,  zone: [3, 5],  person: 5 },
  closer:  { name: 'Closer',  stamina: 101, kick: 2.3, heart: 3.39, zone: [5, 10] },
};

// Normal is for friends of any skill: someone riding badly should still finish in the first five. Expert is a hard, even race.
//   person: extra Stamina for a person's horse, by style, so that the styles are fair between people.
//   follow: extra speed for a person's tired horse that has fallen 5 to 25 m behind the leader, so that nobody is left stranded. A tired horse in front gets none, or holding Press all the way would win. knock: how much a bump costs a person. soon: how much a whip used too early costs a person.
//   rivals (by the number of AI horses) and pack (best and worst): AI ability, see abilities(). To make a mode easier or harder, change these first.
export const MODES = {
  normal: { person: { leader: 2.5, stalker: 2, closer: 3 }, follow: 1.4, knock: 0.4, soon: 0, rivals: { 9: [-0.2, 0.3, 0.8], 8: [0.2, 0.8], 7: [1.2], 6: [1.5] }, pack: [2, 3] },
  expert: { person: { leader: 2, stalker: 3, closer: 2 }, follow: 0, knock: 1, soon: 1, rivals: {}, pack: [0, 1] },
};
// How good each of n AI horses is, shuffled. 0 is a strong horse, 1 a weak one, 3 hopeless. Expert: an even spread.
// Normal: a few real rivals and a pack that people should beat. The more people ride, the fewer and weaker the rivals: friends are each other's competition.
export function abilities(n, mode, rnd = Math.random) {
  const M = MODES[mode], rivals = M.rivals[n] || [], m = n - rivals.length, [a, b] = M.pack;
  const out = [...rivals, ...Array.from({ length: m }, (_, k) => a + (b - a) * k / Math.max(1, m - 1))];
  for (let k = out.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [out[k], out[j]] = [out[j], out[k]]; }
  return out;
}

export const bendAt = (c, s) => c.bends.find(b => s > b.from && s < b.from + b.len) || null;
export const gradeAt = (c, s) => { const h = c.hills.find(q => s > q.from && s < q.to); return h ? h.grade : 0; };
export const heightAt = (c, s) => c.hills.reduce((y, h) => y + h.grade * Math.max(0, Math.min(s, h.to) - h.from), 0);
export const timeLimit = c => c.len * 0.15; // seconds: end the race even if a horse has not finished

// entries, in gate order: { style, human, person?, ability?, id?, name?, colour? }. Every horse gets the same fields: mixed shapes made the rules five times slower.
//   human: a person is riding now, so the AI does not. person: the horse belongs to a person (defaults to human).
//   ability: see abilities(). Left out, it is worked out here. In a cup, give each AI rider the same ability in every race.
export function makeRace(entries, rnd = Math.random, course = COURSES.valley1200, mode = 'normal') {
  const M = MODES[mode], bots = entries.filter(e => !(e.person ?? e.human) && e.ability === undefined), able = abilities(bots.length, mode, rnd);
  const horses = entries.map((e, i) => {
    const st = STYLES[e.style], person = e.person ?? !!e.human, ability = person ? 0 : e.ability ?? able[bots.indexOf(e)];
    const max = st.stamina + course.gate[mode][i] + course.suits[e.style] + (person ? M.person[e.style] : -RANGE * ability);
    return { id: e.id ?? null, name: e.name ?? '', colour: e.colour ?? null, style: e.style, human: !!e.human, i, st, person, ability, s: 0, x: 1.2 + i * 1.35, v: 0, vx: 0, effort: 2, steer: 0, stamina: max, max,
      heart: 0, kick: 0, whips: 3, burst: 0, rank: i + 1, happy: false, near: false, cover: false, blocked: false, bump: 0, say: '', sayT: 0, done: 0, ph: rnd(),
      form: person ? 1.008 : 1.002 - 0.027 * ability, nerve: rnd(), go: course.sprint + (rnd() - 0.5) * 40, goalX: 1.2 + i * 1.35, think: rnd() * 0.3 };
  });
  return { t: 0, course, mode, pace: 650 / (course.len - course.sprint), horses, order: horses.slice(), finished: 0, rnd };
}

// What the horse says: 'early', 'go', 'tired', 'fast' or 'bump'. These are keys. The words, and whether to say them, belong to the client (see coach.js).
const say = (h, m, t = 1.4) => { h.say = m; h.sayT = t; };

export function whip(R, h) {
  if (h.whips < 1 || h.done) return;
  h.whips--;
  if (R.course.len - h.s > R.course.sprint) { const k = h.person ? MODES[R.mode].soon : 1; h.stamina -= 7 * k; h.heart = Math.max(0, h.heart - 8 * k); say(h, 'early'); }
  else { h.burst = 1.6; say(h, 'go'); }
}

function gapAt(R, h, x) { // clear distance ahead if h ran at lateral position x
  let g = 60;
  for (const o of R.horses) if (o !== h && !o.done) { const d = o.s - h.s; if (d > -2.4 && d < g && Math.abs(o.x - x) < 1.15) g = Math.max(0, d); }
  return g;
}

export function ai(R, h, dt) {
  const c = R.course, left = c.len - h.s, [a] = h.st.zone, drive = left < h.go;
  h.think -= dt; if (h.think > 0) return; h.think = 0.25 + R.rnd() * 0.15;
  if (drive) {
    const spare = h.stamina / Math.max(1, left / 18.5);
    h.effort = spare > (h.heart > 30 ? 3.4 : 4.2) || left < 170 ? 3 : 2;
    if (left < 260 && h.whips && h.burst <= 0 && h.v > 16 && R.rnd() < 0.35) whip(R, h);
  } else { // hold a place in the field that suits the style: near the front, just behind the pace, or well back
    const lead = R.order[0].s - h.s, budget = h.stamina - (left - c.sprint + 20) * 0.052 * R.pace;
    const spot = a < 3 ? h.nerve * 2 : a < 5 ? 4 + h.nerve * 5 : 8 + h.nerve * 6;
    const duel = a < 3 && R.horses.some(o => o !== h && o.st === h.st && Math.abs(o.s - h.s) < 3);
    h.effort = lead > spot + 9 ? 3 : lead > spot + 1.5 ? 2 : lead < spot - 2 ? 0 : 1;
    if (duel && R.rnd() < 0.45) h.effort = 2;
    if (R.t < 6) h.effort = a < 3 ? 3 : a < 5 ? 2 : 1;
    const g = gradeAt(c, h.s); if (g > 0 && h.effort === 1 && h.nerve > 0.35) h.effort = 2; if (g < 0 && h.effort === 2) h.effort = 1; // push up, rest down
    if (budget < 34 && h.effort > 1) h.effort = 1;
  }
  // choose a line: go round anything slower, but tuck in behind another horse until the sprint
  let best = -1e9, bx = h.goalX;
  for (let x = 0.9; x < 10; x += 0.6) {
    const g = gapAt(R, h, x), follow = !drive && a >= 3;
    let side = 0; for (const o of R.horses) if (o !== h && Math.abs(o.s - h.s) < 2.8 && (o.x - h.x) * (x - h.x) > 0 && Math.abs(o.x - h.x) < Math.abs(x - h.x) + 1.1) side = 9;
    const score = Math.min(g, drive ? 16 : 9) * (drive ? 1.3 : follow ? 0.3 : 1) - x * (drive ? 0.35 : 0.2) - Math.abs(x - h.x) * 0.5 - side + (!follow ? 0 : g < 3 ? -2 : g <= 8.5 ? 6 : 0);
    if (score > best) { best = score; bx = x; }
  }
  h.goalX = bx;
}

export function step(R, dt) {
  const c = R.course, M = MODES[R.mode]; R.t += dt;
  R.order.sort((p, q) => (q.done ? 1e6 - q.done : q.s) - (p.done ? 1e6 - p.done : p.s));
  R.order.forEach((h, k) => { h.rank = k + 1; });
  const settling = R.t < 8; // the first seconds after the gate are cheap and bumps cost nothing, so a wide gate is no handicap
  for (const h of R.horses) {
    if (h.done) { h.v += (13 - h.v) * dt * 0.5; h.s += h.v * dt; h.ph += dt * h.v / 7.4; continue; }
    if (!h.human) { ai(R, h, dt); h.steer = Math.max(-1, Math.min(1, (h.goalX - h.x) * 1.4)); }
    const left = c.len - h.s, final = left <= c.sprint, [a, b] = h.st.zone, late = 350 / c.sprint;
    const ahead = gapAt(R, h, h.x), going = !final && h.v > 14.2 && h.effort < 3;
    h.cover = ahead > 1 && ahead < 9;
    // Heart fills fast in the right place, half as fast close to it, and slowly anywhere else
    h.happy = going && (a >= 5 ? h.cover && h.rank >= 4 : h.rank >= a && h.rank <= b);
    h.near = going && !h.happy && (a >= 5 ? h.rank >= 4 : h.rank >= a - 1 && h.rank <= b + 2);
    if (!final) h.heart = Math.min(100, h.heart + (h.happy ? h.st.heart : h.near ? 1.5 : 0.5) * R.pace * dt);
    // speed the rider is asking for
    const grade = gradeAt(c, h.s) / HILL; let want = SPEED[h.effort] * h.form, free = 0;
    if (grade > 0) want -= UP[h.effort] * grade; else if (grade < 0) want += DOWN[h.effort] * -grade;
    // the kick runs on Heart, not Stamina, and a fuller Heart kicks harder
    if (!final) h.kick = 0.35 + 0.65 * h.heart / 100;
    else if (h.effort === 3 && h.heart > 0) { free = h.st.kick * 0.45 * h.kick; want += free; h.heart = Math.max(0, h.heart - 4.6 * late * dt); }
    if (h.burst > 0) { want += 0.8; h.burst -= dt; }
    if (h.stamina <= 0) { want = Math.min(want, 14.6 + (final && h.heart > 0 ? 0.7 * h.kick : 0) + (h.person ? M.follow * Math.max(0, Math.min(1, (R.order[0].s - h.s - 5) / 20)) : 0)); if (h.sayT <= 0) say(h, 'tired'); }
    h.v += Math.max(-3.2, Math.min(h.v < 13 ? 6 : 1.5, (want - h.v) * 1.6)) * dt;
    // cost of running: rises steeply with speed, less behind another horse, more uphill; a horse rests downhill only if you ease off
    const over = Math.max(0, h.v - free * 0.75 - 14.2 + (grade > 0 ? 0.91 * grade : grade < 0 && h.effort < 2 ? 0.72 * grade : 0));
    const cost = 0.22 + 0.27 * over * over, easy = Math.min(cost, 1.095);
    h.stamina = Math.max(0, h.stamina - ((easy * (final ? late : R.pace) + (cost - easy) * (final ? late : 1)) * (h.cover ? 0.76 : 1) + Math.abs(h.vx) * 0.12) * (settling ? 0.3 : 1) * dt);
    if (h.human && h.sayT <= 0 && !final && h.effort === 3 && R.t > 6) say(h, 'fast');
    // sideways
    h.vx += (h.steer * 2.5 - h.vx) * Math.min(1, dt * 6);
    h.x += h.vx * dt;
    const bend = bendAt(c, h.s);
    if (bend && h.v > 17.6) h.x += (h.v - 17.6) * 0.5 * dt; // too fast in the bend: drift wide
    if (h.x < 0.7) { h.x = 0.7; h.vx = Math.max(0, h.vx); }
    if (h.x > c.width - 1) h.x = c.width - 1;
    const radius = bend ? bend.len / bend.angle : 0;
    h.s += h.v * dt * (bend ? radius / (radius + h.x * 0.15) : 1); // the rail saves a little ground
    h.ph += dt * h.v / 7.4; h.sayT -= dt; h.bump -= dt; h.blocked = ahead < 3.4;
    if (h.s >= c.len) { h.done = R.t - (h.s - c.len) / h.v; R.finished++; }
  }
  // horses take up room
  for (let i = 0; i < R.horses.length; i++) for (let j = i + 1; j < R.horses.length; j++) {
    let p = R.horses[i], q = R.horses[j]; if (p.done || q.done) continue;
    if (p.s < q.s) [p, q] = [q, p];
    const ds = p.s - q.s, dx = p.x - q.x;
    if (ds > 2.7 || Math.abs(dx) > 0.95) continue;
    if (ds > 1.7 && Math.abs(dx) < 0.75) { // ran up behind
      const rel = q.v - p.v; if (rel > 0) { if (rel > 0.7 && q.bump <= 0 && !settling) { q.stamina -= 4 * (q.person ? M.knock : 1); q.bump = 1; say(q, 'bump'); } q.v = p.v - (settling ? 0.05 : 0.25); }
    } else { const push = (0.95 - Math.abs(dx)) * (dx >= 0 ? 1 : -1) * 0.5; p.x += push * dt * 8; q.x -= push * dt * 8;
      if (!settling) for (const h of [p, q]) if (h.bump <= 0 && Math.abs(h.vx) > 1) { const k = h.person ? M.knock : 1; h.stamina -= 3 * k; h.v -= 0.5 * k; h.bump = 1; say(h, 'bump'); } }
    p.x = Math.max(0.7, p.x); q.x = Math.max(0.7, q.x);
  }
}

export const finishers = R => R.horses.slice().sort((a, b) => (a.done || 1e9) - (b.done || 1e9) || b.s - a.s);
