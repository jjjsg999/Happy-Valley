// A thin Cloudflare wrapper: one Durable Object per race code, or per group, around the shared room. The page is served as static assets.
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import { Room, TICK } from '../shared/room.js';
import { CODE_RE } from '../shared/protocol.js';
import { KEY, isGroup, roomOf } from '../shared/group.js';
import { Book } from '../shared/career.js';

const CAREER = /^\/career\/(g\/[0-9a-f]{24})\/([1-9]\d{0,3})$/; // the career of one of a group's people: /career/<the room>/<their number>

export class RaceRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.env = env; this.sockets = new Map(); this.timer = null; this.wake = null; this.room = null; this.book = null; this.unread = false;
  }
  send(cid, msg) { try { this.sockets.get(cid)?.send(JSON.stringify(msg)); } catch {} }
  async fetch(req) {
    const career = CAREER.exec(new URL(req.url).pathname); if (career) return this.career(req, +career[2]);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const code = new URL(req.url).pathname.slice(4); if (isGroup(code)) await this.open(); // after /ws/
    this.room ||= new Room({ send: (cid, m) => this.send(cid, m), code, testing: this.env.HV_TEST === '1', book: this.unread ? null : this.book, save: () => this.save() }); // with no book to trust, the phones count for themselves // HV_TEST is set only by the tests
    const [client, server] = Object.values(new WebSocketPair()); server.accept();
    const cid = crypto.randomUUID(); this.sockets.set(cid, server);
    server.addEventListener('message', e => { this.room.message(cid, e.data, Date.now() / 1000); this.run(); });
    const gone = () => { if (!this.sockets.delete(cid)) return; this.room.close(cid, Date.now() / 1000); this.run(); try { server.close(1000); } catch {} };
    server.addEventListener('close', gone); server.addEventListener('error', gone);
    return new Response(null, { status: 101, webSocket: client });
  }
  // ---- a group's careers: kept in this object's own storage, by number and never by name. One small write after each race ----
  async open() {
    if (this.book) return;
    await this.ctx.blockConcurrencyWhile(async () => { if (this.book) return; let kept; try { kept = await this.ctx.storage.get('book'); this.unread = !!kept && kept.v !== 1; } catch { this.unread = true; } this.book = new Book(kept); });
  }
  save() { if (this.unread) return; try { this.ctx.storage.put('book', this.book.data).catch(() => {}); } catch {} } // a book that could not be read is never written over
  async career(req, person) { // GET: what the server has. POST: a phone also leaves the safe copy of what it has counted elsewhere. Both give the same answer
    await this.open(); if (this.unread) return new Response('Try again later', { status: 503 }); const text = req.method === 'POST' || req.method === 'PUT' ? await req.text() : ''; if (text.length > 6000) return new Response('Too long', { status: 413 });
    let sent = null; if (text) try { sent = JSON.parse(text); } catch { return new Response('Not JSON', { status: 400 }); }
    if (req.method === 'PUT') { if (this.env.HV_TEST !== '1') return new Response('No', { status: 405 }); this.book.data = new Book(sent).data; this.save(); } // only a test server
    const kept = req.method === 'POST' && this.book.keep(person, sent); if (this.book.settle(Date.now()) || kept) this.save();
    return Response.json(this.book.view(person, Date.now()), { headers: { 'Cache-Control': 'no-store' } });
  }
  peek() { return this.room ? this.room.peek(Date.now() / 1000) : { phase: 'lobby', people: [], seated: [] }; }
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

// For J Games Library only, over a private line inside the same Cloudflare account. It has no public address.
export class Library extends WorkerEntrypoint {
  async table(key) { return KEY.test(key) ? this.env.ROOMS.get(this.env.ROOMS.idFromName(await roomOf(key))).peek() : null; }
}

export default {
  fetch(req, env) {
    const at = new URL(req.url).pathname, code = at.startsWith('/ws/') ? at.slice(4) : CAREER.exec(at)?.[1] ?? '';
    if (CODE_RE.test(code) || isGroup(code)) return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
    return new Response('Not found', { status: 404 });
  },
};
