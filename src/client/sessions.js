// A race as the screen sees it, and Ride alone's room. Shared predicts the server's race; Alone reads the race on this phone.
import { Room, TICK } from '../shared/room.js';
import { VERSION } from '../shared/protocol.js';
import { Predictor } from '../shared/predict.js';
const secs = () => performance.now() / 1000;

// Ride alone runs the same room as a shared race, on the phone, with nobody else in it. It has the same face as Net.
export class Local {
  constructor(who, onMessage) {
    this.who = who; this.on = onMessage; this.queue = []; this.acc = 0; this.rtt = 0; this.local = true;
    this.room = new Room({ local: true, send: (cid, m) => { if (m.k !== 's') this.queue.push(structuredClone(m)); } });
    this.send({ k: 'join', v: VERSION, ...who(), create: true });
  }
  send(m) { if (this.closed) return; this.room.message('me', JSON.stringify(m), secs()); if (this.queue.length) queueMicrotask(() => this.flush()); }
  flush() { while (this.queue.length && !this.closed) this.on(this.queue.shift()); }
  frame(dt) { // called every frame: the room's clock
    const room = this.room;
    if (room.running) { this.acc += Math.min(dt, 0.5); while (this.acc >= TICK && room.running) { room.tick(secs()); this.acc -= TICK; } }
    else { this.acc = 0; const at = room.wakeAt; if (at !== null && secs() >= at) room.tick(secs()); }
    this.flush();
  }
  pace() {} ping() {} open() {}
  leave() { this.close(); }
  close() { this.closed = true; this.queue.length = 0; }
}

export class Alone {
  constructor(start, race, now) {
    this.race = race; this.roster = start.roster; this.index = race.horses.findIndex(h => h.id === start.you);
    this.goAt = now + start.wait; this.result = null;
  }
  get me() { return this.race.horses[this.index]; }
  input() {} // the room has it already
  frame() { return { race: this.race, me: this.me }; }
}

export class Shared {
  constructor(start, rtt, now) {
    this.speed = start.speed || 1; this.p = new Predictor(start, this.speed); this.p.rtt = rtt; this.roster = start.roster; this.index = this.p.me;
    this.goAt = now + start.wait / this.speed; this.result = null;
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
