// Race rules only: no graphics here, so the same code can run thousands of test races.
// Distances in metres. s = distance run along the rail, x = metres out from the rail.
export const TRACK = { len: 1000, bendFrom: 230, bendLen: 300, radius: 300 / Math.PI, width: 15, sprint: 350 };
export const EFFORT = ['Rein in', 'Settle', 'Press', 'Drive'];
const SPEED = [14.4, 16.0, 17.2, 18.4];

// Each style is "happy" in a different part of the race. Being happy fills Heart, the fuel for the final kick.
export const STYLES = {
  leader:  { name: 'Leader',  want: 'Happy in the first two, out of trouble', stamina: 104, kick: 1.05, heart: 3.0, zone: [1, 2] },
  stalker: { name: 'Stalker', want: 'Happy in 3rd to 5th, close to the pace', stamina: 104, kick: 1.5, heart: 3.0, zone: [3, 5] },
  closer:  { name: 'Closer',  want: 'Happy tucked in behind other horses',    stamina: 98,  kick: 2.3, heart: 3.4, zone: [5, 10] },
};

// The mock-up gives the player a slightly better horse (form 1.022, 8 more stamina).
export function makeRace(entries, rnd = Math.random) {
  const horses = entries.map((e, i) => {
    const st = STYLES[e.style];
    return { ...e, i, st, s: 0, x: 1.2 + i * 1.35, v: 0, vx: 0, effort: 2, steer: 0, stamina: st.stamina + (e.human ? 8 : 0), max: st.stamina + (e.human ? 8 : 0),
      heart: 0, whips: 3, burst: 0, rank: i + 1, happy: false, cover: false, blocked: false, bump: 0, say: '', sayT: 0, done: 0, ph: rnd(),
      form: e.human ? 1.022 : 1 + (rnd() - 0.5) * 0.012, nerve: rnd(), go: TRACK.sprint + (rnd() - 0.5) * 60, goalX: 1 + i, think: rnd() * 0.3 };
  });
  return { t: 0, horses, order: horses.slice(), finished: 0, rnd };
}

const say = (h, m, t = 1.4) => { h.say = m; h.sayT = t; };

export function whip(h) {
  if (h.whips < 1 || h.done) return;
  h.whips--;
  if (TRACK.len - h.s > TRACK.sprint) { h.stamina -= 7; h.heart = Math.max(0, h.heart - 8); say(h, 'Too soon!'); }
  else { h.burst = 1.6; h.heart = Math.max(0, h.heart - 5); say(h, 'Go!'); }
}

function gapAt(R, h, x) { // clear distance ahead if h ran at lateral position x
  let g = 60;
  for (const o of R.horses) if (o !== h && !o.done) { const d = o.s - h.s; if (d > -2.4 && d < g && Math.abs(o.x - x) < 1.15) g = Math.max(0, d); }
  return g;
}

export function ai(R, h, dt) {
  const left = TRACK.len - h.s, [a, b] = h.st.zone;
  h.think -= dt; if (h.think > 0) return; h.think = 0.25 + R.rnd() * 0.15;
  if (left < h.go) {
    const secs = left / 18.5, spare = h.stamina / Math.max(1, secs);
    h.effort = spare > 4.2 || left < 170 ? 3 : 2;
    if (left < 260 && h.whips && h.burst <= 0 && h.v > 16 && R.rnd() < 0.35) whip(h);
  } else { // hold a place in the field that suits the style: near the front, just behind the pace, or well back
    const lead = R.order[0].s - h.s, budget = h.stamina - (left - 330) * 0.052;
    const spot = a < 3 ? h.nerve * 2 : a < 5 ? 4 + h.nerve * 5 : 8 + h.nerve * 6;
    const duel = a < 3 && R.horses.some(o => o !== h && o.st === h.st && Math.abs(o.s - h.s) < 3);
    h.effort = lead > spot + 9 ? 3 : lead > spot + 1.5 ? 2 : lead < spot - 2 ? 0 : 1;
    if (duel && R.rnd() < 0.45) h.effort = 2;
    if (R.t < 6) h.effort = a < 3 ? 3 : a < 5 ? 2 : 1;
    if (budget < 34 && h.effort > 1) h.effort = 1;
  }
  // choose a line: stay in, but go round anything slower
  let best = -1e9, bx = h.goalX;
  for (let x = 0.9; x < 10; x += 0.6) {
    if (Math.abs(x - h.x) > 4.2) continue;
    const g = gapAt(R, h, x), drive = left < h.go;
    let side = 0; for (const o of R.horses) if (o !== h && Math.abs(o.s - h.s) < 2.8 && (o.x - h.x) * (x - h.x) > 0 && Math.abs(o.x - h.x) < Math.abs(x - h.x) + 1.1) side = 9;
    const score = Math.min(g, drive ? 16 : 9) * (drive ? 1.3 : 1) - x * (drive ? 0.35 : 0.9) - Math.abs(x - h.x) * 0.5 - side - ((!drive && a > 3 && g > 7) ? 1.5 : 0);
    if (score > best) { best = score; bx = x; }
  }
  h.goalX = bx;
}

export function step(R, dt) {
  R.t += dt;
  R.order.sort((p, q) => (q.done ? 1e6 - q.done : q.s) - (p.done ? 1e6 - p.done : p.s));
  R.order.forEach((h, k) => { h.rank = k + 1; });
  for (const h of R.horses) {
    if (h.done) { h.v += (13 - h.v) * dt * 0.5; h.s += h.v * dt; h.ph += dt * h.v / 7.4; continue; }
    if (!h.human) { ai(R, h, dt); h.steer = Math.max(-1, Math.min(1, (h.goalX - h.x) * 1.4)); }
    const left = TRACK.len - h.s, final = left <= TRACK.sprint, [a, b] = h.st.zone;
    const ahead = gapAt(R, h, h.x);
    h.cover = ahead > 1 && ahead < 9;
    h.happy = !final && h.v > 14.5 && h.effort < 3 && (a >= 5 ? h.cover && h.rank >= 4 : h.rank >= a && h.rank <= b);
    if (h.happy) h.heart = Math.min(100, h.heart + h.st.heart * dt);
    else if (!final) h.heart = Math.min(100, h.heart + 0.7 * dt);
    // speed the rider is asking for
    let want = SPEED[h.effort] * h.form;
    if (final && h.effort === 3 && h.heart > 0) { want += h.st.kick; h.heart -= 4.6 * dt; }
    if (h.burst > 0) { want += 0.8; h.burst -= dt; }
    if (h.stamina <= 0) { want = Math.min(want, 14.6); if (h.sayT <= 0) say(h, 'I\u2019m finished\u2026'); }
    h.v += Math.max(-3.2, Math.min(h.v < 13 ? 6 : 1.5, (want - h.v) * 1.6)) * dt;
    // cost of running: rises steeply with speed, less behind another horse
    const over = Math.max(0, h.v - 14.2);
    h.stamina = Math.max(0, h.stamina - (0.22 + 0.27 * over * over) * (h.cover ? 0.76 : 1) * dt - Math.abs(h.vx) * 0.12 * dt);
    if (h.human && h.sayT <= 0 && !final && h.effort === 3 && R.t > 6) say(h, 'Too fast!');
    // sideways
    h.vx += (h.steer * 2.5 - h.vx) * Math.min(1, dt * 6);
    h.x += h.vx * dt;
    const inBend = h.s > TRACK.bendFrom && h.s < TRACK.bendFrom + TRACK.bendLen;
    if (inBend && h.v > 17.6) h.x += (h.v - 17.6) * 0.5 * dt; // too fast in the bend: drift wide
    if (h.x < 0.7) { h.x = 0.7; h.vx = Math.max(0, h.vx); }
    if (h.x > TRACK.width - 1) h.x = TRACK.width - 1;
    h.s += h.v * dt * (inBend ? TRACK.radius / (TRACK.radius + h.x) : 1);
    h.ph += dt * h.v / 7.4; h.sayT -= dt; h.bump -= dt; h.blocked = ahead < 3.4;
    if (h.s >= TRACK.len) { h.done = R.t - (h.s - TRACK.len) / h.v; R.finished++; }
  }
  // horses take up room
  for (let i = 0; i < R.horses.length; i++) for (let j = i + 1; j < R.horses.length; j++) {
    let p = R.horses[i], q = R.horses[j]; if (p.done || q.done) continue;
    if (p.s < q.s) [p, q] = [q, p];
    const ds = p.s - q.s, dx = p.x - q.x;
    if (ds > 2.7 || Math.abs(dx) > 0.95) continue;
    if (ds > 1.7 && Math.abs(dx) < 0.75) { // ran up behind
      const rel = q.v - p.v; if (rel > 0) { if (rel > 0.7 && q.bump <= 0) { q.stamina -= 4; q.bump = 1; say(q, 'Ouch!'); } q.v = p.v - 0.25; }
    } else { const push = (0.95 - Math.abs(dx)) * (dx >= 0 ? 1 : -1) * 0.5; p.x += push * dt * 8; q.x -= push * dt * 8;
      for (const h of [p, q]) if (h.bump <= 0 && Math.abs(h.vx) > 1) { h.stamina -= 3; h.v -= 0.5; h.bump = 1; say(h, 'Ouch!'); } }
    p.x = Math.max(0.7, p.x); q.x = Math.max(0.7, q.x);
  }
}
