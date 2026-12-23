// Four simulated phones join one room through a bad connection and race. Prints how closely each phone's picture matches the server.
import { Predictor } from './predict.js';
const URL_ = process.env.WS || 'ws://127.0.0.1:8787/ws/TEST', LAG = +(process.env.LAG || 60), JIT = +(process.env.JITTER || 30);
const now = () => performance.now() / 1000, sleep = ms => new Promise(r => setTimeout(r, ms)), lag = () => LAG + Math.random() * JIT;
class Phone {
  constructor(name, style) { Object.assign(this, { name, style, bytes: 0, snaps: 0, truth: [], seen: [], err: [], outQ: 0, inQ: 0 }); }
  // delay both ways, keeping messages in order as a WebSocket does
  tx(m) { const at = Math.max(this.outQ, performance.now() + lag()); this.outQ = at; setTimeout(() => this.ws.send(JSON.stringify(m)), at - performance.now()); }
  open() { return new Promise((ok, no) => { this.ws = new WebSocket(URL_); this.ws.onerror = no; this.ws.onopen = () => { this.tx({ k: 'join', name: this.name, style: this.style }); this.pinger = setInterval(() => this.tx({ k: 'ping', c: now() }), 500); ok(); };
    this.ws.onmessage = e => { const at = Math.max(this.inQ, performance.now() + lag()); this.inQ = at; setTimeout(() => this.rx(e.data), at - performance.now()); }; }); }
  rx(d) { const m = JSON.parse(d); this.bytes += d.length;
    if (m.k === 'joined') this.id = m.id; else if (m.k === 'pong') { this.p ? this.p.setRtt(now() - m.c) : (this.r0 = now() - m.c); }
    else if (m.k === 'start') { this.p = new Predictor(m.roster, this.id); this.p.rtt = this.r0 || 0.15; this.t0 = now(); this.ride(); }
    else if (m.k === 's') { this.snaps++; this.truth.push({ t: m.t, h: m.h.map(a => [a[0], a[1]]) }); this.p.snapshot(now(), m); }
    else if (m.k === 'result') { this.result = m; clearInterval(this.loop); clearInterval(this.pinger); this.ws.close(); } }
  ride() { let last = now(), think = 0, st = 0; this.loop = setInterval(() => { const n = now(), dt = n - last; last = n; const R = this.p.frame(n, dt), me = R.horses[this.p.me];
      this.seen.push({ t: R.t, h: R.horses.map((_, i) => { const q = this.p.shown(i); return [q.s, q.x]; }) });
      if (n > think && this.p.clock !== null) { think = n + 0.4 + Math.random() * 0.5; const left = 1000 - me.s, m = { steer: st = st ? 0 : Math.random() < 0.5 ? -1 : 1, effort: left < 330 ? 3 : 1 + (Math.random() < 0.3) }; if (left < 220 && me.whips && Math.random() < 0.3) m.whip = 1; this.p.input(n, m); this.tx({ k: 'in', ...m }); } }, 1000 / 60); }
}
const phones = [['Ann', 'leader'], ['Ben', 'stalker'], ['Cat', 'closer'], ['Dan', 'stalker']].map(a => new Phone(...a));
for (const p of phones) await p.open(); await sleep(900); phones[0].tx({ k: 'start' });
while (!phones.every(p => p.result)) await sleep(200);
const orders = phones.map(p => p.result.order.map(o => o.i).join(' ')); console.log('Same result on all four phones:', new Set(orders).size === 1, '| order', orders[0]);
const pct = (a, q) => a.sort((x, y) => x - y)[Math.floor(a.length * q)];
for (const p of phones) { const own = [], riv = []; let k = 0; for (const f of p.seen) { if (f.t < 1 || f.h[p.p.me][0] > 995) continue; while (k < p.truth.length - 2 && p.truth[k + 1].t < f.t) k++; const a = p.truth[k], b = p.truth[k + 1]; if (!b || a.t > f.t || b.t < f.t) continue; const w = (f.t - a.t) / (b.t - a.t);
    f.h.forEach((q, i) => { const e = Math.hypot(q[0] - a.h[i][0] - (b.h[i][0] - a.h[i][0]) * w, q[1] - a.h[i][1] - (b.h[i][1] - a.h[i][1]) * w); (i === p.p.me ? own : riv).push(e); }); }
  console.log(p.name.padEnd(4), `snapshots ${p.snaps}  ${(p.bytes / 1024 / 64).toFixed(1)} KB/s  round trip ${(p.p.rtt * 1000).toFixed(0)} ms | own horse error median ${pct(own, .5).toFixed(2)} m, 99% ${pct(own, .99).toFixed(2)} m | rivals median ${pct(riv, .5).toFixed(2)} m, 99% ${pct(riv, .99).toFixed(2)} m | largest single correction ${p.p.worst.toFixed(2)} m`); }
process.exit(0);
