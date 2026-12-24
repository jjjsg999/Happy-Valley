// The line to a room, for a phone or a big screen: joining, pinging, and coming back after a drop.
import { VERSION } from '../shared/protocol.js';
const secs = () => performance.now() / 1000;

export class Net {
  // on = {message(m), lost(), unreachable()}. as: 'join' to ride, 'watch' for a big screen.
  constructor(code, who, { create = false, link = false, as = 'join' } = {}, on) {
    Object.assign(this, { code, who, on, create, link, as, joined: false, closed: false, rtt: 0.15, every: 4000, held: false });
    this.open();
  }
  open() {
    if (this.closed || this.held) return;
    clearTimeout(this.retry); let ws;
    try { ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.code}`); } catch { return this.failed(); }
    this.ws = ws; this.since ||= secs();
    clearTimeout(this.watch);
    // No answer at all. A slow phone can be busy building the 3D picture for seconds, so a first join is given longer. (A refused line closes by itself, at once.)
    let more = 3; const give = () => { if (!this.joined && ws.readyState === 1 && more--) this.watch = setTimeout(give, 5000); else this.failed(); }; // the line is open, but this phone has been too busy to notice: a little longer
    this.watch = setTimeout(() => { this.watch = setTimeout(give, this.joined ? 0 : 15000); }, 5000);
    ws.onopen = () => { if (ws !== this.ws) return; this.join(this.create && !this.joined); this.pace(this.every); };
    ws.onmessage = e => {
      if (ws !== this.ws) return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.k === 'pong') { const r = secs() - m.c; this.rtt = this.rtt * 0.6 + r * 0.4; return this.on.message({ k: 'pong', rtt: r }); }
      clearTimeout(this.watch); this.since = 0;
      if (m.k === 'dropped') return this.join(false);
      if (m.k === 'taken' && (this.joined || this.link)) return this.join(false); // someone else reopened it a moment before
      if (m.k === 'none' && (this.joined || this.link)) return this.join(true); // our own room, or a shared link: open it again
      if (m.k === 'lobby') this.joined = true;
      this.on.message(m);
    };
    ws.onclose = () => { if (ws === this.ws) this.failed(); };
  }
  failed() {
    clearTimeout(this.watch); clearInterval(this.pinger);
    const ws = this.ws; this.ws = null; try { ws?.close(); } catch {}
    if (this.closed || this.held) return;
    if (!this.joined || secs() - (this.since || secs()) > 12) { this.close(); return this.on.unreachable(); }
    this.since ||= secs(); this.on.lost(); this.retry = setTimeout(() => this.open(), 700);
  }
  join(create) { this.send({ k: this.as, v: VERSION, ...this.who(), create }); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  ping() { this.send({ k: 'ping', c: secs() }); }
  pace(ms) { this.every = ms; clearInterval(this.pinger); this.ping(); this.pinger = setInterval(() => { if (!document.hidden) this.ping(); }, ms); }
  leave() { this.send({ k: 'leave' }); this.close(); }
  close() { this.closed = true; clearTimeout(this.watch); clearTimeout(this.retry); clearInterval(this.pinger); try { this.ws?.close(); } catch {} this.ws = null; }
}
