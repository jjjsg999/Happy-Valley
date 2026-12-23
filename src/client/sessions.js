// A race as the screen sees it. Alone runs on the phone; Shared predicts the server's race.
import { makeRace, step, whip } from '../shared/race.js';
import { makeField, START_EFFORT } from '../shared/field.js';
import { COUNTDOWN } from '../shared/room.js';
import { Predictor } from '../shared/predict.js';
const DT = 1 / 60;

export class Alone {
  constructor(name, style, now) {
    const roster = makeField([{ id: 1, colour: 0, name, style }]);
    this.race = makeRace(roster); this.index = this.race.horses.findIndex(h => h.id === 1); this.me.effort = START_EFFORT[style];
    this.roster = roster; this.goAt = now + COUNTDOWN; this.acc = 0; this.result = null;
  }
  get me() { return this.race.horses[this.index]; }
  input(now, m) { const h = this.me; if (h.done) return; if (m.steer !== undefined) h.steer = m.steer; if (m.effort !== undefined) h.effort = m.effort; if (m.whip && now >= this.goAt) whip(h); }
  frame(now, dt) {
    const R = this.race;
    if (now >= this.goAt && !this.result) {
      this.acc += Math.min(dt, 0.5);
      while (this.acc >= DT) { step(R, DT); this.acc -= DT; }
      if (R.finished === 10 || R.t > 150) this.result = R.horses.slice().sort((a, b) => (a.done || 999) - (b.done || 999) || b.s - a.s).map(h => ({ i: h.i, id: h.id || null, time: h.done }));
    }
    return { race: R, me: this.me };
  }
}

export class Shared {
  constructor(start, rtt, now) {
    this.p = new Predictor(start.roster, start.you); this.p.rtt = rtt; this.roster = start.roster; this.index = this.p.me;
    this.goAt = now + start.wait; this.result = null;
  }
  get me() { return this.p.race.horses[this.index]; }
  input(now, m) { if (!this.me.done) this.p.input(now, m); }
  snapshot(now, snap) { this.p.snapshot(now, snap); }
  resync() { this.p.clock = null; this.p.off.forEach(o => { o.s = o.x = 0; }); }
  frame(now, dt) { // the predicted race, with any correction still being eased away
    const R = this.p.frame(now, dt), horses = R.horses.map((h, i) => Object.assign({}, h, this.p.shown(i)));
    const race = { t: R.t, horses, order: R.order.map(h => horses[h.i]), finished: R.finished };
    return { race, me: horses[this.index] };
  }
}
