// Four simulated phones on slow connections race on `wrangler dev`, using the game's own prediction code.
import assert from 'node:assert/strict';
import { Predictor } from '../src/shared/predict.js';
import { makeCode, VERSION } from '../src/shared/protocol.js';
import { server, sleep, PORT } from './browser/lib.mjs';
const now = () => performance.now() / 1000;

class Phone {
  constructor(name, style, code, lag, jitter) { Object.assign(this, { name, style, code, lagMs: () => lag + Math.random() * jitter, truth: [], seen: [], outQ: 0, inQ: 0, bytes: 0, away: false }); }
  tx(m) { const at = Math.max(this.outQ, performance.now() + this.lagMs()); this.outQ = at; setTimeout(() => this.ws.readyState === 1 && this.ws.send(JSON.stringify(m)), at - performance.now()); } // delayed, in order, as a WebSocket is
  open(create) {
    return new Promise((ok, no) => {
      this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws/${this.code}`); this.ws.onerror = no;
      this.ws.onopen = () => { this.tx({ k: 'join', v: VERSION, name: this.name, style: this.style, token: `net-${this.name}-${this.code}`, create }); this.pinger = setInterval(() => this.tx({ k: 'ping', c: now() }), 500); ok(); };
      this.ws.onmessage = e => { const at = Math.max(this.inQ, performance.now() + this.lagMs()); this.inQ = at; setTimeout(() => this.rx(e.data), at - performance.now()); };
    });
  }
  rx(d) {
    const m = JSON.parse(d); this.bytes += d.length;
    if (m.k === 'pong') { this.p ? this.p.setRtt(now() - m.c) : (this.r0 = now() - m.c); }
    else if (m.k === 'lobby') { this.lobby = m; if (m.riders.some(r => r.away)) this.away = true; }
    else if (m.k === 'start') { this.p = new Predictor(m); this.p.rtt = this.r0 || 0.15; this.ride(); }
    else if (m.k === 's') { this.truth.push({ t: m.t, h: m.h.map(a => [a[0], a[1]]) }); this.p.snapshot(now(), m); }
    else if (m.k === 'result') { this.result = m; clearInterval(this.loop); clearInterval(this.pinger); this.tx({ k: 'leave' }); }
  }
  ride() {
    let last = now(), think = 0, st = 0;
    this.loop = setInterval(() => {
      const n = now(), dt = n - last; last = n; const R = this.p.frame(n, dt), me = R.horses[this.p.me];
      if (this.p.clock === null) return;
      this.seen.push({ t: R.t, h: R.horses.map((_, i) => { const q = this.p.shown(i); return [q.s, q.x]; }) });
      if (n > think) {
        think = n + 0.4 + Math.random() * 0.5; const left = R.course.len - me.s, m = { steer: st = st ? 0 : Math.random() < 0.5 ? -1 : 1, effort: left < 330 ? 3 : 1 + (Math.random() < 0.3 ? 1 : 0) };
        if (left < 220 && me.whips && Math.random() < 0.3) m.whip = 1; this.p.input(n, m); this.tx({ k: 'in', ...m });
      }
    }, 1000 / 60);
  }
}

const pct = (a, q) => a.sort((x, y) => x - y)[Math.floor(a.length * q)];
async function race(course, lag, jitter, ownMax, rivalMax) {
  const code = makeCode(), phones = [['Ann', 'leader'], ['Ben', 'stalker'], ['Cat', 'closer'], ['Dan', 'stalker']].map(a => new Phone(...a, code, lag, jitter));
  for (const [i, p] of phones.entries()) { await p.open(i === 0); await sleep(500); }
  phones[0].tx({ k: 'setup', game: 'single', course, mode: 'normal' });
  for (const p of phones) p.tx({ k: 'ready', ready: true });
  await sleep(900); phones[0].tx({ k: 'start' });
  for (let i = 0; !phones.every(p => p.result); i++) { assert.ok(i < 1100, 'the race did not finish'); await sleep(200); }
  const orders = phones.map(p => p.result.order.map(o => o.i).join(' '));
  const lines = [`${course}: one-way delay ${lag} to ${lag + jitter} ms: identical order on all four: ${new Set(orders).size === 1} | ${orders[0]}`]; let ownWorst = 0, rivalWorst = 0;
  for (const p of phones) {
    const own = [], riv = []; let k = 0;
    for (const f of p.seen) {
      if (f.t < 1 || f.h[p.p.me][0] > p.p.race.course.len - 5) continue;
      while (k < p.truth.length - 2 && p.truth[k + 1].t < f.t) k++; const a = p.truth[k], b = p.truth[k + 1]; if (!b || a.t > f.t || b.t < f.t) continue; const w = (f.t - a.t) / (b.t - a.t);
      f.h.forEach((q, i) => { (i === p.p.me ? own : riv).push(Math.hypot(q[0] - a.h[i][0] - (b.h[i][0] - a.h[i][0]) * w, q[1] - a.h[i][1] - (b.h[i][1] - a.h[i][1]) * w)); });
    }
    assert.ok(own.length > 500, `${p.name}: too few frames measured (${own.length})`);
    const o = pct(own, 0.99), r = pct(riv, 0.99); ownWorst = Math.max(ownWorst, o); rivalWorst = Math.max(rivalWorst, r);
    lines.push(`  ${p.name}: ${(p.bytes / 1024 / p.truth.at(-1).t).toFixed(1)} KB/s, own horse 99% within ${o.toFixed(2)} m, rivals 99% within ${r.toFixed(2)} m`);
  }
  console.log(lines.join('\n')); phones.forEach(p => p.ws.close());
  assert.equal(new Set(orders).size, 1); assert.ok(phones.every(p => p.p.race.course.key === course)); assert.ok(!phones.some(p => p.away), 'no phone was treated as dropped');
  assert.ok(ownWorst <= ownMax, `own horse ${ownWorst.toFixed(2)} m, limit ${ownMax}`);
  if (rivalMax) assert.ok(rivalWorst <= rivalMax, `rivals ${rivalWorst.toFixed(2)} m, limit ${rivalMax}`);
  console.log(`  within limits: own ${ownWorst.toFixed(2)} <= ${ownMax} m${rivalMax ? `, rivals ${rivalWorst.toFixed(2)} <= ${rivalMax} m` : ''}`);
}

const stop = await server();
try { for (const course of ['valley1200', 'valley1650']) { await race(course, 60, 30, 0.4, 0.7); await race(course, 150, 60, 1.0); } } finally { stop(); }
process.exit(0);
