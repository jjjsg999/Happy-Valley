// One shared race. No Cloudflare or browser code here, so it can be unit-tested with plain Node.
import { makeRace, step, whip } from '../prototype/race.js';

export const TICK = 1 / 30, SNAP_EVERY = 2; // simulate at 30 Hz, send at 15 Hz
const r3 = n => Math.round(n * 1000) / 1000;
export const FIELDS = ['s', 'x', 'v', 'vx', 'steer', 'effort', 'stamina', 'heart', 'whips', 'burst', 'ph', 'done'];

// Fill up to ten horses so the whole field is close to 3 leaders, 4 stalkers and 3 closers: the mix that tested as balanced.
export function field(humans, rnd = Math.random) {
  const want = { leader: 3, stalker: 4, closer: 3 }, out = humans.map(h => ({ ...h, human: true }));
  for (const h of humans) want[h.style]--;
  while (out.length < 10) { const k = Object.keys(want).sort((a, b) => want[b] - want[a])[0]; want[k]--; out.push({ style: k, name: '' }); }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } // draw the gates
  return out;
}

export class Room {
  constructor(send, rnd = Math.random) { this.send = send; this.rnd = rnd; this.players = new Map(); this.race = null; this.n = 0; }
  join(id, name, style) { if (this.players.size >= 4 && !this.players.has(id)) return false; this.players.set(id, { id, name, style }); return true; }
  start() {
    const roster = field([...this.players.values()], this.rnd); this.race = makeRace(roster, this.rnd); this.n = 0;
    this.send(null, { k: 'start', roster: this.race.horses.map(h => ({ id: h.id || null, name: h.name, style: h.style, human: !!h.human, form: h.form })) });
  }
  input(id, m) { // only ever accept intentions, never positions
    const h = this.race && this.race.horses.find(q => q.id === id); if (!h || h.done) return;
    if ([-1, 0, 1].includes(m.steer)) h.steer = m.steer; if ([0, 1, 2, 3].includes(m.effort)) h.effort = m.effort; if (m.whip) whip(h);
  }
  tick() {
    const R = this.race; if (!R) return false; step(R, TICK); this.n++;
    const over = R.finished === 10 || R.t > 150;
    if (this.n % SNAP_EVERY === 0 || over) this.send(null, this.snapshot());
    if (over) { this.send(null, { k: 'result', order: R.horses.slice().sort((a, b) => (a.done || 999) - (b.done || 999)).map(h => ({ i: h.i, id: h.id || null, time: r3(h.done) })) }); this.race = null; }
    return !over;
  }
  snapshot() { return { k: 's', t: r3(this.race.t), h: this.race.horses.map(h => FIELDS.map(f => r3(h[f]))) }; }
}
