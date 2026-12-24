// A race as the screen sees it, and Ride alone's room. Shared predicts the server's race; Alone reads the race on this phone.
import { Room, TICK } from '../shared/room.js';
import { VERSION } from '../shared/protocol.js';
import { Predictor } from '../shared/predict.js';
import { Recorder } from '../shared/photo.js';
import { FIELDS } from '../shared/room.js';
const secs = () => performance.now() / 1000;

// Ride alone runs the same room as a shared race, on the phone, with nobody else in it. It has the same face as Net.
export class Local {
  constructor(who, onMessage) {
    this.who = who; this.on = onMessage; this.queue = []; this.acc = 0; this.rtt = 0; this.local = true;
    this.room = new Room({ local: true, send: (cid, m) => { this.queue.push(structuredClone(m)); } });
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

// What both kinds of race keep: the last few seconds, for the replay.
class Session {
  constructor() { this.tape = new Recorder(); this.result = null; }
  record(snap) { this.tape.add(snap.t, snap.h.map(a => Object.fromEntries(FIELDS.map((f, k) => [f, a[k]])))); }
}

export class Alone extends Session {
  constructor(start, race, now) {
    super(); this.race = race; this.roster = start.roster; this.index = race.horses.findIndex(h => h.id === start.you);
    this.goAt = now + start.wait;
  }
  get me() { return this.race.horses[this.index]; }
  input() {} // the room has it already
  snapshot(now, snap) { this.record(snap); }
  frame() { return { race: this.race, me: this.me }; }
}

export class Shared extends Session {
  constructor(start, rtt, now) {
    super(); this.speed = start.speed || 1; this.p = new Predictor(start, this.speed); this.p.rtt = rtt; this.roster = start.roster; this.index = this.p.me;
    this.goAt = now + start.wait / this.speed;
  }
  get me() { return this.p.race.horses[this.index]; }
  input(now, m) { if (!this.me.done) this.p.input(now, m); }
  snapshot(now, snap) { this.p.snapshot(now, snap); this.record(snap); }
  resync() { this.p.clock = null; this.p.off.forEach(o => { o.s = o.x = 0; }); }
  frame(now, dt) { // the predicted race, with any correction still being eased away
    const R = this.p.frame(now, dt), horses = R.horses.map((h, i) => Object.assign({}, h, this.p.shown(i)));
    const race = { t: R.t, course: R.course, mode: R.mode, pace: R.pace, horses, order: R.order.map(h => horses[h.i]), finished: R.finished };
    return { race, me: horses[this.index] };
  }
}

// The race as a big screen or a spectator's phone sees it. Nobody rides here, so it shows each horse where the server last had it, moved on by the moment since, and not ahead of the server as a phone does.
export class Watched extends Shared {
  constructor(start, now) { super(start, 0, now); this.late = start.t > 0; }
  get ready() { return !this.late || this.p.clock !== null; } // a screen that comes in mid-race has nothing to show until the first news
}
