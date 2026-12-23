// A thin Cloudflare wrapper: one Durable Object per race code around the shared room. The page is served as static assets.
import { DurableObject } from 'cloudflare:workers';
import { Room, TICK } from '../shared/room.js';
import { CODE_RE } from '../shared/protocol.js';

export class RaceRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.env = env; this.sockets = new Map(); this.timer = null; this.wake = null; this.room = null;
  }
  send(cid, msg) { try { this.sockets.get(cid)?.send(JSON.stringify(msg)); } catch {} }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const code = new URL(req.url).pathname.slice(-4);
    this.room ||= new Room({ send: (cid, m) => this.send(cid, m), code, testing: this.env.HV_TEST === '1' }); // HV_TEST is set only by the tests
    const [client, server] = Object.values(new WebSocketPair()); server.accept();
    const cid = crypto.randomUUID(); this.sockets.set(cid, server);
    server.addEventListener('message', e => { this.room.message(cid, e.data, Date.now() / 1000); this.run(); });
    const gone = () => { if (!this.sockets.delete(cid)) return; this.room.close(cid, Date.now() / 1000); this.run(); try { server.close(1000); } catch {} };
    server.addEventListener('close', gone); server.addEventListener('error', gone);
    return new Response(null, { status: 101, webSocket: client });
  }
  run() { // a running timer keeps the room awake and uses the free allowance, so it runs only during a race
    clearTimeout(this.wake); this.wake = null;
    if (!this.room.running) { // between races: one deadline timer, if anything is due
      const at = this.room.wakeAt; if (at === null) return;
      this.wake = setTimeout(() => { this.wake = null; this.room.tick(Math.max(at, Date.now() / 1000)); this.run(); }, Math.max(0, at * 1000 - Date.now()) + 5);
      return;
    }
    if (this.timer) return;
    let last = Date.now(), due = 0;
    this.timer = setInterval(() => {
      const n = Date.now(); due += (n - last) / 1000; last = n; // the clock only moves between events, so count fixed steps
      for (let k = 0; due >= TICK && k < 8; k++, due -= TICK) if (!this.room.tick(n / 1000)) { clearInterval(this.timer); this.timer = null; this.run(); return; }
    }, 1000 * TICK);
  }
}

export default {
  fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/ws\/([A-Z]{4})$/);
    if (m && CODE_RE.test(m[1])) return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
    return new Response('Not found', { status: 404 });
  },
};
