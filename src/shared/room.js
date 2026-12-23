// One room: lobby, host, countdown, race, dropping and returning. No Cloudflare or browser code, so Node can test it.
// The caller passes the clock in (seconds) and calls tick() TICK times a second while `running` is true.
import { makeRace, step, whip } from './race.js';
import { makeField, RIDERS_MAX, START_EFFORT } from './field.js';
import { parse } from './protocol.js';

export const TICK = 1 / 30, SNAP_EVERY = 2;       // simulate at 30 Hz, send at 15 Hz
export const COUNTDOWN = 7;                       // 4 s to read the entry list, then 3, 2, 1
export const SILENT_RACE = 1.6, SILENT_LOBBY = 45; // seconds without a message before a phone counts as gone
export const EMPTY_GRACE = 10;                    // if every phone drops (rather than leaves), how long the race is kept
export const RATE = 30, BURST = 60;               // messages a second allowed from one phone
export const FIELDS = ['s', 'x', 'v', 'vx', 'steer', 'effort', 'stamina', 'heart', 'whips', 'burst', 'ph', 'done', 'bump'];
const r3 = n => Math.round(n * 1000) / 1000;

export class Room {
  constructor({ send, rnd = Math.random, code = '' }) {
    this.send = send; this.rnd = rnd; this.code = code;
    this.members = []; // in join order: {id, token, name, style, ready, cid, away, seen}
    this.conns = new Map(); // cid -> {tokens, at}
    this.race = null; this.nextId = 1; this.hostId = null; this.n = 0; this.wait = 0; this.emptyFor = 0; this.roster = null;
  }
  get running() { return !!this.race; }
  byCid(cid) { return this.members.find(m => m.cid === cid); }
  horseOf(member) { return this.race && this.race.horses.find(h => h.id === member.id); }

  // cid is the connection's id; raw is the text it sent.
  message(cid, raw, now) {
    let c = this.conns.get(cid); if (!c) this.conns.set(cid, c = { tokens: BURST, at: now });
    c.tokens = Math.min(BURST, c.tokens + Math.max(0, now - c.at) * RATE); c.at = now;
    if (c.tokens < 1) return; c.tokens--;
    const m = parse(raw); if (!m) return;
    const sender = this.byCid(cid); if (sender && !sender.away) sender.seen = now; // never sweep the phone that is talking
    this.sweep(now);
    if (m.k === 'ping') { this.send(cid, { k: 'pong', c: m.c }); }
    if (m.k === 'join') return this.join(cid, m, now);
    const p = this.byCid(cid); if (!p) return;
    p.seen = now;
    if (m.k === 'away') return this.goAway(p);
    if (p.away) this.comeBack(p);
    if (m.k === 'leave') return this.leave(p);
    if (m.k === 'in') return this.input(p, m);
    if (m.k === 'again') { if (!this.race) { for (const q of this.members) if (q.cid) this.send(q.cid, { k: 'again' }); this.lobby(); } return; }
    if (this.race) return;
    if (m.k === 'ready') { p.ready = m.ready; this.lobby(); }
    else if (m.k === 'name') { p.name = m.name; this.lobby(); }
    else if (m.k === 'style') { p.style = m.style; this.lobby(); }
    else if (m.k === 'start') this.start(p, now);
  }

  join(cid, m, now) {
    if (this.byCid(cid)) return;
    let p = this.members.find(q => q.token === m.token);
    if (p) { // the same phone coming back
      const old = p.cid; p.cid = cid; p.seen = now; if (old && old !== cid) this.conns.delete(old);
      if (!this.race) { p.name = m.name || p.name; p.away = false; }
      else this.comeBack(p);
    } else {
      if (!this.members.length && !m.create) return this.send(cid, { k: 'none' });
      if (this.members.length && m.create) return this.send(cid, { k: 'taken' });
      if (this.members.length >= RIDERS_MAX) return this.send(cid, { k: 'full' });
      const colour = [0, 1, 2, 3].find(k => !this.members.some(q => q.colour === k));
      p = { id: this.nextId++, colour, token: m.token, name: m.name, style: m.style, ready: false, cid, away: false, seen: now };
      this.members.push(p);
    }
    if (this.hostId === null) this.hostId = p.id;
    this.lobby();
    if (this.race && this.horseOf(p)) this.send(cid, this.startMessage(p));
  }

  // The connection closed without the rider saying goodbye.
  close(cid) {
    this.conns.delete(cid);
    const p = this.byCid(cid); if (!p) return;
    p.cid = null;
    if (this.horseOf(p)) this.goAway(p); else this.remove(p);
  }
  goAway(p) {
    if (!this.race) return;
    p.away = true;
    const h = this.horseOf(p); if (h && !h.done) { h.human = false; h.think = 0; } // the AI rides until the phone returns
    this.passHost(); this.lobby();
  }
  comeBack(p) {
    p.away = false;
    const h = this.horseOf(p); if (h && !h.done) { h.human = true; h.steer = 0; }
    this.passHost(); this.lobby();
  }
  leave(p) {
    const cid = p.cid, h = this.horseOf(p); if (h) { h.human = false; h.think = 0; }
    this.remove(p); if (cid) this.conns.delete(cid);
    if (this.race && !this.members.some(q => q.cid)) this.forget();
  }
  remove(p) {
    this.members.splice(this.members.indexOf(p), 1);
    this.passHost(); this.lobby();
  }
  passHost() { // the next rider in join order who is still here
    const host = this.members.find(q => q.id === this.hostId);
    if (host && host.cid && !host.away) return;
    const next = this.members.find(q => q.cid && !q.away);
    this.hostId = next ? next.id : host ? host.id : this.members[0]?.id ?? null;
  }
  sweep(now) { // phones that have gone quiet without closing: locked, asleep or out of signal
    for (const p of this.members.slice()) {
      const racing = !!this.horseOf(p);
      if (!p.cid || p.away || now - p.seen <= (racing ? SILENT_RACE : SILENT_LOBBY)) continue;
      if (racing) this.goAway(p);
      else { this.send(p.cid, { k: 'dropped' }); this.conns.delete(p.cid); this.remove(p); } // it may still be listening: tell it to join again
    }
  }

  lobby() {
    const riders = this.members.map(q => ({ id: q.id, colour: q.colour, name: q.name, style: q.style, ready: q.ready, host: q.id === this.hostId, away: q.away || !q.cid, racing: !!this.horseOf(q) }));
    for (const q of this.members) if (q.cid) this.send(q.cid, { k: 'lobby', code: this.code, you: q.id, racing: !!this.race, riders });
  }

  start(by, now) {
    if (by.id !== this.hostId || !this.members.every(q => q.ready && q.cid)) return;
    this.roster = makeField(this.members.map(q => ({ id: q.id, colour: q.colour, name: q.name, style: q.style })), this.rnd);
    this.race = makeRace(this.roster, this.rnd); this.n = 0; this.wait = Math.round(COUNTDOWN / TICK); this.emptyFor = 0;
    for (const h of this.race.horses) if (h.human) h.effort = START_EFFORT[h.style];
    for (const q of this.members) { q.ready = false; q.seen = now; }
    this.lobby();
    for (const q of this.members) this.send(q.cid, this.startMessage(q));
  }
  startMessage(p) {
    return { k: 'start', you: p.id, wait: r3(this.wait * TICK), t: r3(this.race.t),
      roster: this.race.horses.map((h, i) => ({ id: h.id || null, name: h.name, style: h.style, human: !!this.roster[i].human, colour: this.roster[i].colour ?? null, form: h.form, effort: h.effort })) };
  }
  input(p, m) { // only ever intentions, never positions
    const h = this.horseOf(p); if (!h || h.done) return;
    if (m.steer !== undefined) h.steer = m.steer;
    if (m.effort !== undefined) h.effort = m.effort;
    if (m.whip && !this.wait) whip(h);
  }

  tick(now) {
    if (!this.race) return false;
    this.sweep(now);
    if (!this.members.some(q => q.cid)) { this.emptyFor += TICK; if (this.emptyFor >= EMPTY_GRACE) { this.forget(); return false; } }
    else this.emptyFor = 0;
    if (this.wait > 0) { this.wait--; return true; }
    const R = this.race; step(R, TICK); this.n++;
    const over = R.finished === 10 || R.t > 150;
    if (this.n % SNAP_EVERY === 0 || over) this.broadcast(this.snapshot());
    if (over) this.finish();
    return !over;
  }
  broadcast(msg) { for (const q of this.members) if (q.cid && this.horseOf(q)) this.send(q.cid, msg); }
  snapshot() { return { k: 's', t: r3(this.race.t), h: this.race.horses.map(h => FIELDS.map(f => r3(h[f]))) }; }
  finish() {
    const order = this.race.horses.slice().sort((a, b) => (a.done || 999) - (b.done || 999) || b.s - a.s).map(h => ({ i: h.i, id: h.id || null, time: r3(h.done) }));
    this.broadcast({ k: 'result', order });
    this.race = null; this.roster = null;
    for (const q of this.members.slice()) if (!q.cid) this.members.splice(this.members.indexOf(q), 1); else { q.away = false; q.ready = false; }
    this.passHost(); this.lobby();
  }
  forget() { this.race = null; this.roster = null; this.members = []; this.conns.clear(); this.hostId = null; }
}
