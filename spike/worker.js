import { DurableObject } from 'cloudflare:workers';
import { Room, TICK } from './room.js';

export class RaceRoom extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.room = new Room((id, m) => { const s = JSON.stringify(m); for (const w of this.ctx.getWebSockets()) try { w.send(s); } catch {} }); this.timer = null; }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.serializeAttachment({ id: crypto.randomUUID() });
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; } const { id } = ws.deserializeAttachment();
    if (m.k === 'ping') ws.send(JSON.stringify({ k: 'pong', c: m.c }));
    else if (m.k === 'join') ws.send(JSON.stringify({ k: this.room.join(id, String(m.name).slice(0, 12), m.style) ? 'joined' : 'full', id }));
    else if (m.k === 'start' && !this.timer) { this.room.start(); let last = Date.now(), due = 0; // a running timer keeps the room awake; it stops when the race ends
      this.timer = setInterval(() => { const n = Date.now(); due += (n - last) / 1000; last = n; for (let k = 0; due >= TICK && k < 8; k++, due -= TICK) if (!this.room.tick()) { clearInterval(this.timer); this.timer = null; return; } }, 1000 * TICK); }
    else if (m.k === 'in') this.room.input(id, m);
  }
  webSocketClose(ws) { this.room.players.delete(ws.deserializeAttachment().id); }
}
export default { fetch(req, env) { const m = new URL(req.url).pathname.match(/^\/ws\/([A-Z]{4})$/); return m ? env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req) : new Response('Not found', { status: 404 }); } };
