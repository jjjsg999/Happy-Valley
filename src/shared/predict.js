// Runs on each phone. Shows every horse where the server will have it when this phone's next input lands,
// by replaying the shared rules forward from the last snapshot. Rivals keep their last known steering and effort.
import { makeRace, step, whip, COURSES } from './race.js';
import { FIELDS } from './room.js';
const DT = 1 / 60;

export class Predictor {
  constructor(start, speed = 1) { // start: the room's start message. speed is 1 except on a test server.
    // "human" here means: do not run the AI on the phone. "person" says whether the horse is a person's.
    this.race = makeRace(start.roster.map(q => ({ ...q, human: true, person: q.human })), Math.random, COURSES[start.course], start.mode);
    this.race.horses.forEach((h, i) => { const q = start.roster[i]; h.form = q.form; if (q.effort !== undefined) h.effort = q.effort; });
    this.speed = speed; this.me = start.you === null ? -1 : this.race.horses.findIndex(h => h.id === start.you); // a big screen rides nobody
    this.log = []; this.rtt = 0.1; this.off = this.race.horses.map(() => ({ s: 0, x: 0 })); this.clock = null; this.worst = 0;
  }
  setRtt(sec) { this.rtt = this.rtt * 0.8 + sec * 0.2; }
  target(now) { return this.clock === null ? 0 : (now - this.clock + this.rtt) * this.speed; } // race time to show at local time `now` (seconds)
  apply(h, m) { if (m.steer !== undefined) h.steer = m.steer; if (m.effort !== undefined) h.effort = m.effort; if (m.whip) whip(this.race, h); }
  input(now, m) {
    if (this.clock === null && m.whip) return; // no whip before the off
    this.log.push({ t: this.target(now), ...m }); this.apply(this.race.horses[this.me], m);
  }
  snapshot(now, snap) {
    const R = this.race, was = R.horses.map(h => ({ s: h.s, x: h.x })), first = this.clock === null;
    const c = now - snap.t / this.speed - this.rtt / 2; this.clock = first || this.clock - c > 0.5 ? c : this.clock + (c - this.clock) * 0.05; // steady clock, so jitter does not shake the picture
    const showing = R.t; R.t = snap.t; R.finished = 0;
    R.horses.forEach((h, i) => { FIELDS.forEach((f, k) => { h[f] = snap.h[i][k]; }); if (h.done) R.finished++; });
    this.log = this.log.filter(e => e.t > snap.t - 0.05);
    const me = R.horses[this.me], goal = first ? this.target(now) : Math.max(showing, snap.t); let k = 0;
    while (R.t < goal - 1e-6) { while (k < this.log.length && this.log[k].t <= R.t + 1e-6) { const e = this.log[k++]; if (e.t > snap.t) this.apply(me, e); } step(R, Math.min(DT, goal - R.t)); }
    if (!first) R.horses.forEach((h, i) => { const o = this.off[i]; o.s += was[i].s - h.s; o.x += was[i].x - h.x; if (i === this.me) this.worst = Math.max(this.worst, Math.hypot(was[i].s - h.s, was[i].x - h.x)); if (Math.abs(o.s) > 6 || Math.abs(o.x) > 3) o.s = o.x = 0; });
  }
  frame(now, dt) { // advance to the present, then ease away any correction over about a tenth of a second
    const R = this.race; if (this.clock === null) return R; const goal = Math.min(this.target(now), R.t + this.speed); while (R.t < goal - 1e-6) step(R, Math.min(DT, goal - R.t));
    const k = Math.exp(-dt / 0.12); for (const o of this.off) { o.s *= k; o.x *= k; } return R;
  }
  shown(i) { const h = this.race.horses[i], o = this.off[i]; return { s: h.s + o.s, x: h.x + o.x }; }
}
