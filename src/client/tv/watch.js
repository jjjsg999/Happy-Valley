// A computer that only watches a room. Loaded only when somebody chooses "Watch on this screen".
// The room tells it what happens; here that becomes: the waiting room, the race, the replay and photo, the result, the standings, the pick and the podium.
import '@fontsource/nunito/600.css'; import './tv.css';
import qrcode from 'qrcode-generator';
import { COURSES } from '../../shared/race.js';
import { cupTimes } from '../../shared/cup.js';
import { makeCode } from '../../shared/protocol.js';
import { contested, home, replayTime } from '../../shared/photo.js';
import { isGroup } from '../../shared/group.js';
import { Net } from '../net.js';
import { address } from '../group.js';
import { Watched } from '../sessions.js';
import { T, TEXT } from '../text.js';
import { BigScreen, runnersOf } from './tv.js';
import { RISE } from '../podium.js';
import { People } from '../career.js';
import { COUNTDOWN } from '../../shared/room.js';
import { Commentator } from './commentator.js';
import { remembered, remember, forget } from './recorded.js';

// The caller's recorded clips, if they are part of this build: any zip file in the folder pack/. A test can ask for a stand-in, or for none.
const PACK = Object.values(import.meta.glob('./pack/*.zip', { query: '?url', import: 'default', eager: true }))[0] ?? null;
const packFor = testing => testing && window.__pack !== undefined ? window.__pack : PACK;

const now = () => performance.now() / 1000, EN = TEXT.en, ZH = TEXT.zh;
const HOLD = { afterResult: 1.4, photo: 6.5, board: 8, table: 14, podium: 15, final: 12 }; // seconds each is on the screen before the next one
const REST = 30 * 60;                                                // with nobody riding for this long, close the line: an open one uses up the free allowance
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
export const fullScreen = root => { try { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.()?.catch(() => {}); } catch {} };

export class Watch {
  // how: { create } for a new room, { link } to come back to one. ready(): called once, when the room has let us in. exit(message): back to the front page.
  constructor({ root, code, how = {}, sound, testing = false, ready, exit }) {
    Object.assign(this, { root, code, how, sound, testing, ready, exit, at: 'joining', session: null, seq: null, cup: null, lobby: null, big: null, busy: now(), order: undefined, frames: 0 });
    this.caller = new Commentator({ sound, pack: packFor(testing), changed: () => { if (this.at === 'wait') this.wait(); this.buttons(); } }); this.caller.rivals = { en: EN.rivals, zh: ZH.rivals }; this.known = 0;
    remembered().then(async f => { if (f) { this.known = await this.caller.recorded.keep(f); this.buttons(); } }).catch(() => {});
    this.box = root.querySelector('.box'); this.note = root.querySelector('.note'); this.say(T.connecting);
    this.abort = new AbortController(); const on = (what, f, to = window) => to.addEventListener(what, f, { signal: this.abort.signal });
    on('keydown', e => this.key(e)); on('pointermove', () => this.stir()); on('pointerdown', () => { this.stir(); if (this.at === 'rest') this.wake(); });
    on('visibilitychange', () => this.seen(), document); on('fullscreenchange', () => this.buttons(), document);
    this.connect(how);
  }
  say(text) { this.note.textContent = text || ''; }

  // ---- the line to the room ----
  connect(how) {
    this.net = new Net(this.code, () => ({}), { ...how, as: 'watch' }, {
      message: m => this.received(m), lost: () => this.say(T.lost),
      unreachable: () => { if (!this.lobby) return this.exit(T.noServer); this.say(T.lost); this.again = setTimeout(() => this.connect({ link: true }), 3000); }, // the television stays on, and keeps trying
    });
  }
  received(m) {
    if (m.k === 'pong') return;
    if (m.k === 'full') return this.stop(T.screensFull);
    if (m.k === 'none') return this.stop(T.noRace);
    if (m.k === 'old') return this.stop(T.reload);
    if (m.k === 'taken') { this.net.close(); this.code = makeCode(); return this.connect({ create: true }); }
    if (!this.big) { if (m.k !== 'lobby') return; this.ready(); this.open(); if (!this.big) return; }
    if (m.k === 'lobby') return this.lobbyNews(m);
    if (m.k === 'start') return this.start(m);
    if (m.k === 'wait') { if (this.session) this.session.goAt = now() + m.wait / this.session.speed; return; }
    if (m.k === 's') return this.session?.snapshot(now(), m);
    if (m.k === 'result') { if (this.session) { this.session.result = this.big.official = m.order; this.session.resultAt = now(); } return; }
    if (m.k === 'cup') return this.cupNews(m);
    if (m.k === 'season') { this.season = m.season; return; }
    if (m.k === 'again') { this.session = this.seq = this.cup = null; this.caller.silence(); return this.wait(); }
  }
  open() {
    try { this.big = new BigScreen(this.box); } catch { return this.stop(`${T.no3d}. ${T.no3dHelp}`); }
    this.big.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 1500); }); // the graphics chip was taken away: start again, in the same room
    this.controls(); this.keepAwake(); this.stir(9);
    history.replaceState(null, '', address(this.code, { as: 'screen', testing: this.testing })); // a reload comes back to this room
    const url = this.url = location.origin + address(this.code, { testing: this.testing }), q = qrcode(0, 'M'); q.addData(url); q.make(); this.qr = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }
  lobbyNews(m) {
    this.lobby = m; People.meet(m.riders); this.say(''); if (m.riders.length) this.busy = now(); if (this.cup && !m.cup) this.cup = null;
    if (!m.riders.length || (!m.racing && this.session && !this.session.result)) this.session = this.seq = this.cup = null; // everyone has gone, or it ended while we were away
    if (!this.session && !m.cup && !(m.racing && this.at === 'joining')) this.wait();
  }
  cupNews(m) {
    this.cup = m; this.deadline = m.left === null ? 0 : now() + m.left; const k = Math.min(m.race, m.of - 1);
    if (!this.big.world) this.big.stage({ course: m.courses[k], time: cupTimes(m.courses)[k], final: k === m.of - 1 }); // came in between two races
    if (m.phase === 'pick') { this.ended = false; const fresh = this.at !== 'pick'; this.session = this.seq = null; this.at = 'pick'; if (fresh) { this.sound.quiet(); this.order = undefined; this.big.stage({ course: m.courses[k], time: cupTimes(m.courses)[k], final: k === m.of - 1 }); } this.big.picking(m); }
    else if (this.at === 'month' && (m.phase === 'table' || this.ended)) return; // the family's table stays until the riders go on
    else if (m.phase === 'table') { if (this.at === 'table') this.big.table(m, { fresh: false }); else if (!this.session) this.table(); } // after a race, the result comes first
    else if (m.phase === 'podium' && this.at !== 'podium' && this.at !== 'final') this.podium();
  }
  // The family's table for the month, if there is one: after the result of a single race, after the standings of a cup, and after its last table.
  month(hint = '') { if (!this.season?.rows.length) return false; this.at = 'month'; this.sound.quiet(); this.big.month(this.season, hint); this.buttons(); return true; }
  wait() {
    const m = this.lobby; if (!m || !this.big) return; if (this.at !== 'wait') { this.at = 'wait'; this.sound.quiet(); this.caller.silence(); this.buttons(); }
    // the host may tap through the courses: build the one they stop at
    clearTimeout(this.build); const build = () => this.at === 'wait' && this.big.stage({ course: this.lobby.course, time: this.lobby.time }); if (this.big.world) this.build = setTimeout(build, 500); else build();
    this.big.waiting({ code: isGroup(this.code) ? '' : this.code, address: location.host, qr: this.qr, lobby: m, edge: this.caller.lacks });
  }

  // ---- a race, and what follows it ----
  start(m) {
    clearTimeout(this.build); const s = this.session = new Watched(m, now()); s.cup = m.cup; s.time = m.time; s.course = COURSES[m.course]; this.seq = null; this.off = false; this.whips = 0; this.at = 'race'; this.order = undefined;
    this.gold = this.season?.champion ? m.roster.findIndex(e => e.gold) : -1; this.ended = false; const runners = runnersOf(m.roster), race = { no: (m.cup?.race ?? 0) + 1, of: m.cup?.of ?? 1 }, c = s.course;
    this.big.lang = this.caller.language; this.big.open({ course: m.course, time: m.time, final: m.final, runners, race });
    this.caller.open({ course: c, runners: runners.map((q, i) => ({ ...q, id: m.roster[i].id })), roster: m.roster, race: { ...race, place: c.place, night: m.time === 'night', len: c.len, straight: !c.bends.length, final: !!m.final } }); this.buttons();
  }
  race(t, dt) {
    const s = this.session, big = this.big; if (!s.ready) return; const speed = s.speed, wait = (s.goAt - t) * speed;
    if (this.seq?.phase === 'replay') { const q = this.seq, at = replayTime(q.shot, (t - q.start) * speed); if (at === null) return this.photo(t); const horses = s.tape.at(at, s.course.len, q.order); horses.forEach((h, i) => { h.i = i; }); this.sound.hear(0.45); return big.replay(horses, at, q.shot.first, dt * 0.25); }
    if (this.seq?.phase === 'photo') { this.caller.photo(this.seq.shot, (t - this.seq.start) * speed); if (t - this.seq.start > HOLD.photo / speed) { this.seq.phase = 'board'; this.seq.start = t; } return; } // it stands still
    const { race } = s.frame(t, dt);
    if (s.result && t - s.resultAt > HOLD.afterResult / speed && race.t > race.order[0].done + 1) big.dir.over = true;
    if (wait > COUNTDOWN && this.gold >= 0) { big.intro(t, dt, this.gold, this.season.champion); return this.caller.watch(race, wait); } // the room waits longer when there is somebody to introduce
    if (!this.seq && big.ended(race, wait)) this.after(race, t);
    if (this.seq && this.seq.phase !== 'board') return;
    big.frame(race, dt, wait); this.hear(race, wait); if (!this.seq?.shot) this.caller.watch(race, wait); // after a photo only the result is left to say
    if (this.seq && s.result) this.caller.result(s.result, (t - this.seq.start) * speed);
    if (this.seq && this.cup?.phase === 'table' && t - this.seq.start > HOLD.board / speed) this.table();
    else if (this.seq && !s.cup && s.result && t - Math.max(this.seq.start, s.resultAt) > HOLD.board / speed) { this.order = this.seq.order.map(o => o.i); this.month(); }
  }
  after(race, t) { // the horses are home. A close finish first goes to the replay and the photo
    const s = this.session, order = s.result ? s.result.map(o => ({ ...o, person: s.roster[o.i].human })) : home(race.horses), shot = order.length > 3 ? contested(order) : null;
    this.big.dir.over = true; this.seq = { phase: 'board', order, shot, race, start: t }; this.order = order.map(o => o.i); if (shot) this.caller.replay(shot, order);
    if (shot && s.tape.covers(shot)) this.seq.phase = 'replay'; else if (shot) this.photo(t);
  }
  photo(t) {
    const q = this.seq, s = this.session, c = s.course, d = new Date(), two = n => String(n).padStart(2, '0'); q.phase = 'photo'; q.start = t; this.sound.hear(0.6);
    const horses = s.roster.map((_, i) => { const h = q.race.horses[i], done = q.order.find(o => o.i === i)?.time; return done && s.tape.tape.length > 1 ? { ...s.tape.raw(done, i), i } : { ...h, i }; });
    this.big.photo({ order: q.order, photo: q.shot, horses, title: [`${EN.places2[c.place].toUpperCase()}  ${ZH.places2[c.place]}`, `${s.cup ? s.cup.race + 1 : 1}   ${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`] });
  }
  hear(race, wait) {
    if (!this.off) { if (wait > 0) return; this.off = true; this.whips = race.horses.reduce((a, h) => a + h.whips, 0); if (wait > -1.5) this.sound.gate(); }
    if (this.seq) { if (now() - this.seq.start < 5) this.sound.hear(0.6); else this.sound.quiet(); return; }
    const L = race.order[0], c = this.session.course, left = race.horses.reduce((a, h) => a + h.whips, 0); this.sound.race(race, L, c); if (left < this.whips && c.len - L.s < c.sprint) this.sound.whip(); this.whips = left;
  }
  table() { this.session = this.seq = null; this.at = 'table'; this.since = now(); this.sound.quiet(); this.big.table(this.cup); this.caller.table(this.cup); }
  podium() {
    const c = this.cup, key = c.courses.at(-1); this.session = this.seq = null; this.at = 'podium'; this.since = now(); this.cheered = false; this.sound.quiet();
    this.big.stage({ course: key, time: 'night', final: true }); this.big.podium(c.order.slice(0, 3).map(id => c.riders.find(r => r.id === id)));
  }
  // Called for every picture. t: seconds, dt: since the last one.
  frame(t, dt) {
    const big = this.big; if (!big) return; const d = Math.min(dt, 0.1); this.frames++;
    if (this.at === 'rest') return; this.caller.mind();
    if (this.at === 'race') { if (this.session) this.race(t, d); }
    else if (this.at === 'podium') {
      const e = t - this.since; big.podiumFrame(e); if (!this.cheered && e > RISE[0] + 1.8) { this.cheered = true; this.sound.gate(); this.caller.champion(this.cup); } this.sound.hear(this.cheered ? 0.7 : 0.15);
      if (e > HOLD.podium) { this.at = 'final'; this.ended = true; this.since = t; this.sound.quiet(); big.endPodium(); this.order = undefined; big.table(this.cup, { last: true }); }
    } else {
      if (!this.testing || this.moving) big.idle(t, d, this.order); else if (this.drawn !== this.at + big.c?.key + big.world?.time) { this.drawn = this.at + big.c?.key + big.world?.time; big.idle(1, 0.016, this.order); } // the tests keep this picture still
      if (this.at === 'table' && t - this.since > HOLD.table) this.month(this.cup.race >= this.cup.of ? 'hurryLast' : 'hurry'); else if (this.at === 'final' && t - this.since > HOLD.final) this.month();
      if (this.at === 'pick') big.seconds(Math.max(0, Math.ceil(this.deadline - t)));
      if (this.at === 'wait' && !this.lobby.riders.length && t - this.busy > REST) this.sleep();
    }
    const silent = this.sound.on && !this.sound.tapped; if (this.silent !== silent) { this.silent = silent; this.hint.textContent = silent ? `🔊 ${EN.tv.sound} ${ZH.tv.sound}` : ''; }
    if (this.awakeTill && t > this.awakeTill) { this.awakeTill = 0; this.root.classList.add('calm'); }
  }

  // ---- the computer's own keys and buttons. They change what this screen shows, never the race. ----
  controls() {
    const b = (id, f) => el('button', { type: 'button', id: `tv-${id}`, onclick: () => { f(); this.buttons(); this.stir(); } });
    this.bar = el('div', { className: 'keys' }, this.bTv = b('tv', () => this.view('tv')), this.bSplit = b('split', () => this.view('split')), this.bCaller = b('caller', () => this.callerNext()), this.bPace = b('pace', () => this.caller.hurry()), this.bNames = b('names', () => this.askNames()), this.bForget = b('forget', () => { this.caller.recorded.own = null; forget().then(gone => { if (gone) this.known = 0; this.buttons(); }); }), this.bSound = b('sound', () => this.sound.set(!this.sound.on)), this.bFull = b('full', () => fullScreen(this.root)), this.bLeave = b('leave', () => this.stop()));
    this.hint = el('p', { className: 'hint' }); this.root.append(this.bar, this.hint); this.buttons();
  }
  buttons() {
    if (!this.bar) return; const mode = this.big.mode, set = (e, text, on) => { e.textContent = text; if (on !== undefined) e.setAttribute('aria-pressed', String(on)); };
    set(this.bTv, T.tv.view, mode === 'tv'); set(this.bSplit, T.tv.split, mode === 'split'); set(this.bSound, this.sound.on ? T.soundOn : T.soundOff, this.sound.on); set(this.bCaller, `${T.tv.caller}: ${T.tv.voices[this.caller.choice]}`, this.caller.choice !== 'off'); set(this.bPace, `${T.tv.pace}: ${T.tv.paces[this.caller.pace]}`); this.bPace.hidden = this.caller.choice === 'off'; this.bNames.hidden = this.at !== 'wait' || this.caller.choice !== 'zh' || !this.caller.recorded.main; this.bForget.hidden = this.bNames.hidden || !this.known; set(this.bNames, this.known ? T.tv.namesKnown(this.known) : T.tv.names); set(this.bForget, T.tv.namesForget); set(this.bFull, T.tv.full, !!document.fullscreenElement); set(this.bLeave, T.tv.leave); this.bar.title = T.tv.keys;
  }
  // The names of the owner's own people, recorded on their own laptop. The file is chosen here once and stays in this browser: it is sent nowhere, and the names are shown nowhere.
  askNames() {
    const pick = el('input', { type: 'file', accept: '.zip', onchange: async () => { const f = pick.files[0]; if (!f) return; const said = t => { this.say(t); clearTimeout(this.unsay); this.unsay = setTimeout(() => this.say(''), 6000); };
      try { if (f.size > 40e6) throw new Error('too large'); const data = await f.arrayBuffer(); this.known = await this.caller.recorded.keep(data); try { await remember(data); } catch {} said(T.tv.namesKept(this.known)); } catch { said(T.tv.namesBad); } this.buttons(); } }); pick.id = 'tv-file'; pick.hidden = true; this.root.querySelector('#tv-file')?.remove(); this.root.append(pick); pick.click();
  }
  callerNext() { this.caller.choose(); if (this.at !== 'race') { this.big.lang = this.caller.language; if (this.at === 'wait') this.wait(); } }
  view(mode) { this.big.show(mode); this.buttons(); }
  key(e) {
    if (this.at === 'rest') return this.wake(); if (!this.big || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
    if (k === 'v') this.view(this.big.mode === 'tv' ? 'split' : 'tv'); else if (k === 'f') fullScreen(this.root); else if (k === 'm') { this.sound.set(!this.sound.on); this.caller.mind(); this.buttons(); } else if (k === 'c') { this.callerNext(); this.buttons(); this.stir(); } else if (k === 's') { this.caller.hurry(); this.buttons(); this.stir(); } else return;
    e.preventDefault();
  }
  stir(seconds = 3) { this.root.classList.remove('calm'); this.awakeTill = Math.max(this.awakeTill || 0, now() + seconds); } // the mouse has moved: show the buttons for a moment
  async keepAwake() { try { this.lock = await navigator.wakeLock?.request('screen'); } catch {} }
  seen() {
    if (document.hidden) { this.caller.hold(); return this.net?.send({ k: 'away' }); } // the phones make their own sound again
    this.keepAwake(); this.session?.resync(); if (this.net && !this.net.closed) { if (this.net.ws) this.net.ping(); else this.net.open(); }
  }
  sleep() { this.at = 'rest'; this.net.leave(); this.sound.quiet(); this.caller.silence(); try { this.lock?.release(); } catch {} this.say(`${EN.tv.resting} ${ZH.tv.resting}`); }
  wake() { this.at = 'joining'; this.busy = now(); this.say(T.connecting); this.keepAwake(); this.connect({ link: true }); }
  stop(message = '') { clearTimeout(this.again); clearTimeout(this.build); this.abort.abort(); this.net?.leave(); this.sound.quiet(); this.caller.silence(); try { this.lock?.release(); } catch {} this.exit(message); }
  state() { // for the browser tests
    const s = this.session, b = this.big; return { at: this.at, code: this.code, view: b?.mode, mode: this.box.dataset.mode, shot: b?.dir?.shot, seq: this.seq?.phase, photo: this.seq?.shot && { place: this.seq.shot.place, margin: this.seq.shot.margin }, raceT: s?.p.race.t, late: s?.late, course: b?.c?.key, time: b?.world?.time, final: !!b?.world?.final,
      horses: s?.p.race.horses.map(h => h.s), result: s?.result?.map(o => o.i), lobby: this.lobby, cup: this.cup, season: this.season, gold: this.gold, info: b?.info, programs: b?.r.info.programs.length, frames: this.frames, sound: this.sound.state(), caller: this.caller.state(), looks: b?.looks, runners: b?.runners?.map(q => ({ en: q.en, zh: q.zh, horse: q.horse.en, person: q.person })), riders: b?.riders };
  }
}
