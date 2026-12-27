// One room: lobby, host, races, the cup, dropping and returning. No Cloudflare or browser code, so Node can test it,
// and Ride alone runs the same room on the phone.
// The caller passes the clock in (seconds). While `running` is true it calls tick() TICK times a second.
// Between races no fast timer runs: the caller calls tick() once at `wakeAt`.
import { makeRace, step, whip, finishers, timeLimit, COURSES } from './race.js';
import { makeCup, cupEntries, cupTimes, scoreRace, autoPick, standings, isOver } from './cup.js';
import { makeField, RIDERS_MAX, START_EFFORT } from './field.js';
import { drawHorses, drawJockeys, readyJacket } from './stable.js';
import { parse, VERSION } from './protocol.js';
import { isGroup } from './group.js';
import { factsOf } from './career.js';

export const TICK = 1 / 30, SNAP_EVERY = 2;       // simulate at 30 Hz, send at 15 Hz
export const COUNTDOWN = 7;                       // 4 s to read the entry list, then 3, 2, 1
export const INTRO = 4;                           // more, when last month's champion rides and a big screen is there to introduce them
export const CHOOSING = 20;                       // the longest countdown when a spectator is here: time to pick a runner
export const SILENT_RACE = 1.6, SILENT_LOBBY = 45; // seconds without a message before a phone counts as gone
export const EMPTY_GRACE = 10;                    // if every phone drops (rather than leaves), how long a single race is kept
export const CUP_GRACE = 60;                      // and how long a cup is kept
export const RATE = 30, BURST = 60;               // messages a second allowed from one phone
export const PICK_TIME = 30, OPENING_TIME = 12;    // the first pick also has the opening screen in front of it
export const SCREENS_MAX = 4;                     // big screens that may watch one room
export const TABLE_TIME = 35;                     // seconds after the result, which leaves time for a photo
export const FIELDS = ['s', 'x', 'v', 'vx', 'steer', 'effort', 'stamina', 'heart', 'whips', 'burst', 'ph', 'done', 'bump', 'kick'];
const r3 = n => Math.round(n * 1000) / 1000;

export class Room {
  // local: the room is on the rider's own phone (Ride alone). testing: a test server, which may run races faster.
  // looks: random numbers for horses and jockeys. Kept apart from rnd, so that who rides what never changes a race.
  // book, save, date: a group's careers (career.js), what to call when they have changed, and the time of day in milliseconds. Without a book, each phone counts its own.
  constructor({ send, rnd = Math.random, looks = Math.random, code = '', local = false, testing = false, book = null, save = () => {}, date = () => Date.now() }) {
    Object.assign(this, { send, rnd, looks, code, local, testing, book, save, date });
    this.group = isGroup(code); // a group's own race, where people have a number that stays the same
    this.members = []; // in join order: {id, token, person, name, style, role, jacket, ready, cid, away, seen, with, owed}. with: the jockey a spectator was with last. owed: news of their career that they have not had
    this.conns = new Map(); // cid -> {tokens, at}
    this.screens = new Map(); // big screens that only watch: cid -> {seen, away}. They take no riding place and never hold a room open
    this.settings = { game: 'single', course: 'valley1200', time: 'night', mode: 'normal', random: false };
    this.nextId = 1; this.now = 0; this.reset();
  }
  reset() {
    this.race = null; this.cup = null; this.phase = 'lobby'; this.hostId = null; this.n = 0; this.wait = 0; this.phaseEnd = null; this.emptyAt = null;
    this.fans = []; // the spectators of this race or cup: {id, name, points, gained, runner}
    this.dress = []; this.picks = {}; this.nexts = new Set(); this.prev = null; this.gained = null; this.test = { speed: 1, close: 0 }; this.took = new Set(); this.marks = []; this.count = COUNTDOWN;
  }
  get running() { return !!this.race; }
  get wakeAt() { const t = [this.phaseEnd, this.emptyAt].filter(v => v !== null); return this.race || !t.length ? null : Math.min(...t); }
  byCid(cid) { return this.members.find(m => m.cid === cid); }
  here(m) { return !!(m && m.cid && !m.away); }
  horseOf(member) { return this.race && this.race.horses.find(h => h.id === member.id); }
  riderOf(member) { return this.cup && this.cup.riders.find(r => r.id === member.id); }
  fanOf(member) { return this.phase !== 'lobby' && this.fans.find(f => f.id === member.id); }
  involved(member) { return !!(this.horseOf(member) || this.riderOf(member) || this.fanOf(member)); }
  get riding() { return this.members.filter(q => q.role === 'jockey'); }

  // cid is the connection's id; raw is the text it sent.
  message(cid, raw, now) {
    this.now = now;
    let c = this.conns.get(cid); if (!c) this.conns.set(cid, c = { tokens: BURST, at: now });
    c.tokens = Math.min(BURST, c.tokens + Math.max(0, now - c.at) * RATE); c.at = now;
    if (c.tokens < 1) return; c.tokens--;
    const m = parse(raw); if (!m) return;
    const sender = this.byCid(cid), screen = this.screens.get(cid); if (sender && !sender.away) sender.seen = now; // never sweep the phone that is talking
    if (screen) screen.seen = now;
    this.sweep(now);
    if (m.k === 'ping') { this.send(cid, { k: 'pong', c: m.c }); }
    if (m.k === 'watch') return this.watch(cid, m, now);
    if (screen) return this.screenSays(cid, screen, m);
    if (m.k === 'join') return this.join(cid, m, now);
    const p = this.byCid(cid); if (!p) return;
    p.seen = now;
    if (m.k === 'away') return this.goAway(p);
    if (p.away) this.comeBack(p);
    if (m.k === 'leave') return this.leave(p);
    if (m.k === 'in') return this.input(p, m);
    if (m.k === 'test') { if (this.testing) this.test = { speed: m.speed, close: m.close }; return; }
    if (m.k === 'pick') return m.runner === undefined ? this.pick(p, m, now) : this.back(p, m.runner);
    if (m.k === 'next') { if (this.phase === 'table' && this.riderOf(p)) { this.nexts.add(p.id); if (!this.maybeAdvance(now)) this.cupState(); } return; }
    if (m.k === 'again') return this.again(now);
    if (m.k === 'lobby') { if (this.phase === 'podium' && this.involved(p)) this.endCup(); return; }
    if (m.k === 'jacket' && this.phase === 'podium') { p.jacket = m.jacket; return; } // for the next cup: this one is over
    if (this.phase !== 'lobby') return;
    if (m.k === 'ready') { p.ready = m.ready; this.lobby(); }
    else if (m.k === 'name') { p.name = m.name; this.lobby(); }
    else if (m.k === 'style') { p.style = m.style; this.lobby(); }
    else if (m.k === 'jacket') { p.jacket = m.jacket; this.lobby(); }
    else if (m.k === 'role') { p.role = m.role; p.ready = false; this.lobby(); }
    else if (m.k === 'setup') { if (p.id === this.hostId) { this.settings = { game: m.game, course: m.course, time: m.time, mode: m.mode, random: m.random }; this.lobby(); } }
    else if (m.k === 'start') this.start(p, now);
  }

  join(cid, m, now) {
    if (this.byCid(cid)) return;
    if (m.v < VERSION) return this.tooOld(cid, m);
    let p = this.members.find(q => q.token === m.token); const person = this.group ? m.person : null;
    if (!p && person && (p = this.members.find(q => q.person === person))) { // the same person, on another phone or in another tab
      if (m.back && p.cid) return this.send(cid, { k: 'moved' }); // a phone that lost its line does not take the horse back from the one they use now
      p.token = m.token;
    }
    if (p) { // the same phone coming back
      const old = p.cid; p.cid = cid; p.seen = now; if (old && old !== cid) { if (this.group) this.send(old, { k: 'moved' }); this.conns.delete(old); }
      if (this.phase === 'lobby') { p.name = m.name || p.name; p.away = false; p.role = m.role; p.jacket = m.jacket || p.jacket; }
      else this.comeBack(p, false);
    } else {
      if (!this.members.length && !this.screens.size && !m.create) return this.send(cid, { k: 'none' });
      if (this.members.length && m.create) return this.send(cid, { k: 'taken' });
      if (this.members.length >= RIDERS_MAX) return this.send(cid, { k: 'full' });
      const colour = [0, 1, 2, 3].find(k => !this.members.some(q => q.colour === k));
      p = { id: this.nextId++, colour, token: m.token, person, name: m.name, style: m.style, role: m.role, jacket: m.jacket || readyJacket(colour), ready: false, cid, away: false, seen: now, with: null };
      this.members.push(p);
    }
    this.emptyAt = null;
    if (!this.members.some(q => q.id === this.hostId)) this.hostId = p.id;
    this.lobby(); this.pay(p);
    if (this.race && this.involved(p)) this.send(cid, this.startMessage(p)); else this.cupState();
  }
  // For J Games Library: who is here, and who has a horse in the race that is running. It only looks. m: their number in the group
  peek(now) {
    const here = q => this.here(q) && now - q.seen <= SILENT_LOBBY;
    return { phase: this.phase === 'lobby' ? 'lobby' : 'play', people: this.members.filter(here).map(q => ({ m: q.person, name: q.name })), seated: this.members.filter(q => q.person && this.involved(q)).map(q => q.person) };
  }
  // ---- a big screen, watching ----
  // create: open an empty room, which the first phone to join then hosts.
  watch(cid, m, now) {
    if (this.byCid(cid) || this.screens.has(cid)) return;
    if (m.v < VERSION) return this.send(cid, { k: 'old' });
    const empty = !this.members.length && !this.screens.size;
    if (empty && !m.create) return this.send(cid, { k: 'none' });
    if (!empty && m.create) return this.send(cid, { k: 'taken' });
    if (this.screens.size >= SCREENS_MAX) return this.send(cid, { k: 'full' });
    this.screens.set(cid, { seen: now, away: false });
    this.lobby(); if (this.book) this.send(cid, { k: 'season', season: this.book.season(this.date()) });
    if (this.race) this.send(cid, this.startMessage(null)); else this.cupState();
  }
  screenSays(cid, screen, m) {
    if (m.k === 'leave') return this.closeScreen(cid);
    const away = m.k === 'away'; if (screen.away !== away) { screen.away = away; this.lobby(); } // hidden behind another window: the phones make their own sound again
  }
  closeScreen(cid) { this.screens.delete(cid); this.conns.delete(cid); this.lobby(); }
  toScreens(msg) { for (const cid of this.screens.keys()) this.send(cid, msg); }

  // Version 1's page cannot be told to reload in so many words, but it shows names as text. So it is shown a lobby that says it.
  tooOld(cid, m) {
    if (m.v > 1) return this.send(cid, { k: 'old' });
    const riders = ['Reload the page', '請重新整理頁面'].map((name, k) => ({ id: k + 1, colour: k, name, style: 'stalker', ready: false, host: false, away: false, racing: true }));
    this.send(cid, { k: 'lobby', code: this.code, you: 1, racing: true, riders });
  }

  // The connection closed without the rider saying goodbye.
  close(cid, now = this.now) {
    this.now = now; this.conns.delete(cid);
    if (this.screens.has(cid)) return this.closeScreen(cid);
    const p = this.byCid(cid); if (!p) return;
    p.cid = null;
    if (this.involved(p)) this.goAway(p); else this.remove(p);
  }
  goAway(p) {
    if (this.phase === 'lobby') return;
    p.away = true;
    const h = this.horseOf(p); if (h && !h.done) { h.human = false; h.think = 0; } // the AI rides until the phone returns
    this.lobby(); this.hurry(); this.watchEmpty();
    if (!this.maybeRace(this.now) && !this.maybeAdvance(this.now)) this.cupState();
  }
  comeBack(p, tell = true) {
    p.away = false; this.emptyAt = null;
    const h = this.horseOf(p); if (h && !h.done) { h.human = true; h.steer = 0; if (!this.wait) this.took.add(p.id); }
    if (tell) { this.lobby(); this.pay(p); this.cupState(); }
  }
  leave(p) {
    const cid = p.cid, h = this.horseOf(p); if (h) { h.human = false; h.think = 0; }
    const r = this.riderOf(p); if (r) r.gone = true; // the AI rides on for them, under the same name
    this.fans = this.fans.filter(f => f.id !== p.id); this.remove(p); if (cid) this.conns.delete(cid);
    if (this.phase !== 'lobby' && !this.members.some(q => q.cid) && (!this.cup || !this.members.some(q => this.riderOf(q)))) return this.forget();
    if (this.cup && this.phase !== 'podium' && !this.members.some(q => this.riderOf(q))) { this.race = null; return this.endCup(); } // only spectators are left: back to the waiting room
    this.hurry(); this.watchEmpty();
    if (!this.maybeRace(this.now) && !this.maybeAdvance(this.now)) this.cupState();
  }
  remove(p) {
    this.members.splice(this.members.indexOf(p), 1);
    if (p.id === this.hostId) this.passHost();
    this.lobby();
  }
  // The host keeps the role while their phone is only away. It passes on when they leave, or are still gone when the lobby or a pick opens.
  passHost() {
    if (this.here(this.members.find(q => q.id === this.hostId))) return;
    const next = this.members.find(q => this.here(q));
    if (next) this.hostId = next.id; else if (!this.members.some(q => q.id === this.hostId)) this.hostId = this.members[0]?.id ?? null;
  }
  sweep(now) { // phones that have gone quiet without closing: locked, asleep or out of signal
    if (this.local) return; this.sweepScreens(now);
    for (const p of this.members.slice()) {
      const racing = !!this.horseOf(p);
      if (!p.cid || p.away || now - p.seen <= (racing ? SILENT_RACE : SILENT_LOBBY)) continue;
      if (this.involved(p)) this.goAway(p);
      else { this.send(p.cid, { k: 'dropped' }); this.conns.delete(p.cid); this.remove(p); } // it may still be listening: tell it to join again
    }
  }
  // (a big screen that is hidden stays quiet on purpose: it goes when its connection closes)
  sweepScreens(now) { for (const [cid, q] of this.screens) if (!q.away && now - q.seen > SILENT_LOBBY) { this.send(cid, { k: 'dropped' }); this.closeScreen(cid); } }
  watchEmpty() { // a cup with nobody there is forgotten after a minute
    if (!this.cup || this.members.some(q => q.cid)) this.emptyAt = null;
    else this.emptyAt ??= this.now + CUP_GRACE;
  }

  lobby() {
    const champion = this.champion, riders = this.members.map(q => ({ id: q.id, colour: q.colour, name: q.name, style: q.style, role: q.role, jacket: q.jacket, ready: q.ready, host: q.id === this.hostId, away: q.away || !q.cid, racing: this.involved(q), gold: !!champion && q.person === champion }));
    const known = riders.map((r, k) => ({ ...r, m: this.members[k].person })); // m: their number in the group, so that its own phones and screens can put a name to it later. A guest is not told
    const cup = this.cup ? { race: Math.min(this.cup.next + 1, this.cup.races), of: this.cup.races } : null;
    const news = { k: 'lobby', code: this.code, you: null, racing: this.phase !== 'lobby', riders, ...this.settings, cup, screens: [...this.screens.values()].filter(q => !q.away).length };
    for (const q of this.members) if (q.cid) this.send(q.cid, { ...news, riders: q.person ? known : riders, you: q.id });
    this.toScreens(this.group ? { ...news, riders: known } : news);
  }

  start(by, now) {
    const riding = this.riding; if (by.id !== this.hostId || !riding.length || !riding.every(q => q.ready && q.cid)) return; // spectators never hold up the start
    for (const q of this.members) { q.ready = false; q.seen = now; }
    if (this.settings.game !== 'single') return this.newCup(now);
    this.fans = [];
    const field = makeField(riding.map(q => ({ id: q.id, colour: q.colour, name: q.name, style: q.style })), this.rnd);
    this.beginRace(makeRace(field, this.rnd, COURSES[this.settings.course], this.settings.mode), now);
  }
  again(now) {
    if (this.phase === 'podium') return this.newCup(now); // another cup, with everyone who is here
    if (this.phase !== 'lobby') return;
    for (const q of this.members) if (q.cid) this.send(q.cid, { k: 'again' });
    this.toScreens({ k: 'again' }); this.lobby();
  }

  // ---- the cup ----
  newCup(now) {
    for (const q of this.members.slice()) if (!q.cid) this.members.splice(this.members.indexOf(q), 1);
    if (!this.riding.length) return this.endCup();
    this.fans = []; this.cup = makeCup(this.riding.map(q => ({ id: q.id, name: q.name, colour: q.colour, jacket: q.jacket })), this.settings.game, this.rnd, this.settings.mode, this.settings.random);
    this.welcomeFans(); this.prev = null; this.gained = null; this.openPick(now);
  }
  openPick(now) {
    this.phase = 'pick'; this.picks = {}; this.phaseEnd = now + PICK_TIME + (this.cup.next ? 0 : OPENING_TIME);
    this.passHost(); this.lobby(); this.cupState();
  }
  pick(p, m, now) {
    const r = this.phase === 'pick' && this.riderOf(p); if (!r) return;
    this.picks[p.id] = { style: m.style, gate: m.gate };
    if (!this.maybeRace(now)) this.cupState();
  }
  maybeRace(now) { // everyone who is here has picked
    if (this.phase !== 'pick') return false;
    const here = this.members.filter(q => this.here(q) && this.riderOf(q));
    if (!here.length || !here.every(q => this.picks[q.id])) return false;
    this.raceCup(now); return true;
  }
  raceCup(now) {
    const cup = this.cup, course = COURSES[cup.courses[cup.next]];
    for (const r of cup.riders) if (r.person && !this.picks[r.id]) this.picks[r.id] = { style: autoPick(cup, r) };
    this.entries = cupEntries(cup, this.picks, this.rnd);
    const field = this.entries.map(e => { const r = cup.riders.find(q => q.id === e.id); return { ...e, name: r.name ?? '', colour: r.colour ?? null, human: e.person && this.here(this.members.find(q => q.id === e.id)) }; });
    this.beginRace(makeRace(field, this.rnd, course, cup.mode), now);
  }
  maybeAdvance(now) { // everyone who is here has tapped Next race
    if (this.phase !== 'table') return false;
    const here = this.members.filter(q => this.here(q) && this.riderOf(q));
    if (!here.length || !here.every(q => this.nexts.has(q.id))) return false;
    this.advance(now); return true;
  }
  advance(now) {
    if (!isOver(this.cup)) return this.openPick(now);
    this.phase = 'podium'; this.phaseEnd = null; this.lobby(); this.cupState();
  }
  endCup() {
    this.cup = null; this.phase = 'lobby'; this.phaseEnd = null; this.fans = [];
    for (const q of this.members.slice()) if (!q.cid) this.members.splice(this.members.indexOf(q), 1); else q.ready = false;
    this.passHost();
    for (const q of this.members) this.send(q.cid, { k: 'again' });
    this.toScreens({ k: 'again' }); this.lobby();
  }
  // What one phone may know about the cup. Other people's picks are never in it: only that they have picked.
  cupState() {
    if (!this.cup || this.phase === 'race') return;
    const cup = this.cup;
    const riders = cup.riders.map(r => { const q = r.person && this.members.find(m => m.id === r.id);
      return { id: r.id, gold: !!q && this.isChampion(q), bot: r.person ? null : +r.id.slice(2), name: r.name ?? '', colour: r.colour ?? null, jacket: r.jacket ?? null, horse: r.horse ?? null, person: r.person, gone: !!r.gone, away: r.person && !this.here(q), points: r.points, wins: r.wins, ran: r.ran, places: r.places }; });
    const shared = { k: 'cup', phase: this.phase, race: cup.next, of: cup.races, mode: cup.mode, courses: cup.courses, left: this.phaseEnd === null ? null : r3(Math.max(0, this.phaseEnd - this.now)),
      riders, picked: this.phase === 'pick' ? Object.keys(this.picks).map(Number) : [], order: standings(cup).map(r => r.id), prev: this.prev, gained: this.gained, tapped: [...this.nexts], fans: this.fans.map(f => ({ id: f.id, name: f.name, points: f.points, gained: f.gained, rider: f.rider ?? null })) };
    for (const q of this.members) if (q.cid && this.involved(q)) this.send(q.cid, { ...shared, you: q.id, mine: this.phase === 'pick' ? this.picks[q.id] ?? null : null });
    this.toScreens({ ...shared, you: null, mine: null });
  }

  // ---- careers (career.js). Nothing here changes a race ----
  get champion() { return this.book?.champion(this.date())?.m ?? null; } // the number of last month's champion
  isChampion(q) { return !!q?.person && q.person === this.champion; }
  careers(order, winner) { // once a race is over: what it was for everyone who rode in it. winner: who won the cup, if it was the last race of one
    const R = this.race, members = this.members.filter(q => this.took.has(q.id) && this.horseOf(q)), id = `${Math.floor(this.date()).toString(36)}r${this.n.toString(36)}`; // no two races share it: the moment it ended, and how many steps it took
    const facts = this.took.size > 1 && members.length ? factsOf({ race: R, order, marks: this.marks, riders: [...this.took].map(k => ({ id: k, person: members.find(q => q.id === k)?.person ?? null })), cup: winner ? { winner, races: this.cup.races } : null, id }) : null; if (!facts) return;
    const list = members.map(q => ({ q, person: q.person, jacket: q.jacket, fact: facts[[...this.took].indexOf(q.id)] })), ours = this.book ? list.filter(o => o.person) : [], now = this.date();
    if (ours.length) { this.book.race(ours, now); this.save(); this.toScreens({ k: 'season', season: this.book.season(now) }); }
    for (const { q, fact } of list) { (q.owed ||= []).push({ k: 'career', fact }); this.pay(q); }
  }
  pay(q) { // tell a phone what its races were worth. One that is away hears when it is back
    if (!q.cid || !q.owed?.length) return; const view = this.book && q.person ? this.book.view(q.person, this.date()) : null;
    for (const m of q.owed.splice(0)) this.send(q.cid, view ? { ...m, view: { ...view, own: undefined } } : m);
  }
  // ---- a race ----
  beginRace(race, now) {
    this.race = race; this.phase = 'race'; this.phaseEnd = null; this.emptyFor = 0; this.n = 0; this.took = new Set(); this.marks = race.horses.map(() => null);
    const champion = race.horses.find(h => h.person && this.isChampion(this.members.find(m => m.id === h.id)));
    this.count = COUNTDOWN + (champion && [...this.screens.values()].some(q => !q.away) ? INTRO : 0); this.wait = Math.round(this.count / TICK);
    // a horse for every runner, and a jockey for those the computer rides
    const horses = drawHorses(race.horses.map(h => h.style), this.looks), jockeys = this.cup ? null : drawJockeys(race.horses.filter(h => !h.person).length, this.looks); let bot = 0;
    this.dress = race.horses.map((h, i) => { const r = this.cup && this.cup.riders.find(q => q.id === h.id), q = h.person && this.members.find(m => m.id === h.id); if (r) r.horse = horses[i];
      return { horse: horses[i], jockey: h.person ? null : jockeys ? jockeys[bot++] : +h.id.slice(2), jacket: h.person ? (r ? r.jacket : q.jacket) : null, gold: h === champion }; });
    this.seatFans();
    this.sprintHeart = race.horses.map(() => null);
    for (const h of race.horses) if (h.person) h.effort = START_EFFORT[h.style];
    for (const q of this.members) q.seen = now;
    this.lobby();
    for (const q of this.members) if (q.cid && this.involved(q)) this.send(q.cid, this.startMessage(q));
    this.toScreens(this.startMessage(null));
  }
  startMessage(p) { // p: whose phone, or null for a big screen
    const R = this.race, cup = this.cup;
    const fan = p && this.fanOf(p);
    return { k: 'start', you: p?.id ?? null, fan: fan ? { runner: fan.runner, sure: fan.sure } : null, wait: r3(this.wait * TICK), t: r3(R.t), course: R.course.key, time: cup ? cupTimes(cup.courses)[cup.next] : this.settings.time, mode: R.mode, speed: this.test.speed,
      final: !!cup && cup.next === cup.races - 1,
      roster: R.horses.map(h => ({ id: h.id, name: h.name, style: h.style, human: h.person, colour: h.colour, ability: h.ability, form: h.form, effort: h.effort, ...this.dress[h.i] })),
      cup: cup ? { race: cup.next, of: cup.races, points: Object.fromEntries(cup.riders.map(r => [r.id, r.points])) } : null };
  }
  // ---- spectators: each is with one runner, and earns the cup points it earns ----
  welcomeFans() { for (const q of this.members) if (q.role === 'spectator' && !this.fans.some(f => f.id === q.id)) this.fans.push({ id: q.id, name: q.name, points: 0, gained: null }); }
  seatFans() { // everyone who is here to watch. They have time to choose, and are given a runner until they do: the jockey they had last time, or the first person
    const R = this.race; this.welcomeFans();
    for (const f of this.fans) {
      const q = this.members.find(m => m.id === f.id), same = q?.with ?? f.with, had = same ? R.horses.findIndex((h, i) => this.nameOf(i) === same) : -1;
      Object.assign(f, { sure: false, gained: null, runner: had >= 0 ? had : R.horses.findIndex(h => h.person) });
    }
    if (this.fans.some(f => this.here(this.members.find(m => m.id === f.id)))) this.wait = Math.round(CHOOSING / TICK);
  }
  nameOf(i) { const h = this.race.horses[i]; return h.person ? `p${h.id}` : `j${this.dress[i].jockey}`; } // who is riding, whatever the gate
  back(p, runner) { // a spectator picks a runner. They may change their mind until the off
    const f = this.race && this.wait > 0 && this.fanOf(p); if (!f) return;
    Object.assign(f, { runner, sure: true }); this.send(p.cid, { k: 'with', runner, sure: true }); this.hurry();
  }
  hurry() { // every spectator who is here has picked: go on with the usual countdown
    if (!this.race || this.wait * TICK <= this.count || this.fans.some(f => !f.sure && this.here(this.members.find(m => m.id === f.id)))) return;
    this.wait = Math.round(this.count / TICK); this.broadcast({ k: 'wait', wait: this.count });
  }
  keepFans() { for (const f of this.fans) { f.with = this.nameOf(f.runner); const q = this.members.find(m => m.id === f.id), h = this.race.horses[f.runner]; if (q) q.with = f.with; f.rider = h.person ? { id: h.id } : { bot: this.dress[f.runner].jockey }; } } // at the off
  input(p, m) { // only ever intentions, never positions
    const h = this.horseOf(p); if (!h || h.done) return;
    if (m.steer !== undefined) h.steer = m.steer;
    if (m.effort !== undefined) h.effort = m.effort;
    if (m.whip && !this.wait) whip(this.race, h);
  }

  tick(now) {
    this.now = now;
    if (!this.race) { this.idle(now); return false; }
    this.sweep(now);
    if (!this.members.some(q => q.cid)) { this.emptyFor += TICK; if (this.emptyFor >= (this.cup ? CUP_GRACE : EMPTY_GRACE)) { this.forget(); return false; } }
    else this.emptyFor = 0;
    const R = this.race, speed = this.test.speed; // speed is 1 except on a test server
    for (let k = 0; k < speed; k++) {
      if (this.wait > 0) { if (!--this.wait) { this.keepFans(); for (const h of R.horses) if (h.person && this.here(this.members.find(q => q.id === h.id))) this.took.add(h.id); } continue; }
      if (this.test.close) closeFinish(R, this.test.close);
      step(R, TICK); this.n++;
      for (const h of R.horses) if (this.sprintHeart[h.i] === null && R.course.len - h.s <= R.course.sprint) { this.sprintHeart[h.i] = Math.round(h.heart); const ahead = R.horses.filter(o => o !== h && (o.done || o.s > h.s)); this.marks[h.i] = { at: ahead.length + 1, gap: Math.max(0, ...ahead.map(o => o.s - h.s)) }; }
      const over = R.finished === 10 || R.t > timeLimit(R.course);
      if (this.n % (SNAP_EVERY * speed) === 0 || over) this.broadcast(this.snapshot());
      if (over) { this.finish(now); return false; }
    }
    return true;
  }
  idle(now) { // between races: one deadline
    if (this.emptyAt !== null && now >= this.emptyAt) return this.forget();
    if (this.phaseEnd === null || now < this.phaseEnd - 0.001) return;
    this.sweep(now);
    if (this.phase === 'pick') this.raceCup(now); else if (this.phase === 'table') this.advance(now);
  }
  broadcast(msg) { for (const q of this.members) if (q.cid && (this.horseOf(q) || this.fanOf(q))) this.send(q.cid, msg); this.toScreens(msg); }
  snapshot() { return { k: 's', t: r3(this.race.t), h: this.race.horses.map(h => FIELDS.map(f => r3(h[f]))) }; }
  finish(now) {
    const order = finishers(this.race).map(h => ({ i: h.i, id: h.id, time: r3(h.done), heart: this.sprintHeart[h.i] }));
    if (this.cup) {
      const cup = this.cup, before = Object.fromEntries(cup.riders.map(r => [r.id, r.points]));
      this.prev = standings(cup).map(r => r.id);
      scoreRace(cup, this.entries, order.map(o => o.id));
      this.gained = Object.fromEntries(cup.riders.map(r => [r.id, r.points - before[r.id]]));
      for (const o of order) { o.points = this.gained[o.id]; o.total = before[o.id] + o.points; }
      for (const f of this.fans) { f.gained = order.find(o => o.i === f.runner)?.points ?? 0; f.points += f.gained; }
    }
    this.broadcast({ k: 'result', order });
    this.careers(order, this.cup && isOver(this.cup) ? standings(this.cup)[0].id : null);
    this.race = null;
    if (this.cup) {
      this.phase = 'table'; this.nexts = new Set(); this.phaseEnd = now + TABLE_TIME;
      this.lobby(); this.watchEmpty(); this.cupState(); return;
    }
    this.phase = 'lobby'; this.fans = [];
    for (const q of this.members.slice()) if (!q.cid) this.members.splice(this.members.indexOf(q), 1); else { q.away = false; q.ready = false; }
    this.passHost(); this.lobby();
  }
  forget() { this.members = []; this.conns.clear(); this.reset(); if (this.screens.size) this.lobby(); } // a big screen stays, and shows its waiting room
}

// Test server only: over the last 30 m, hold the field so that there is a photo for this place (1, 2 or 3). The horses
// ahead of the pair are spread out, the pair (people first) runs a few centimetres apart, and the rest are well behind.
function closeFinish(R, place) {
  const len = R.course.len;
  if (!R.held) {
    if (!R.horses.some(h => h.s >= len - 30)) return;
    const byPlace = R.horses.slice().sort((a, b) => b.s - a.s), pair = [...byPlace.filter(h => h.person), ...byPlace.filter(h => !h.person)].slice(0, 2);
    const ahead = byPlace.filter(h => !pair.includes(h)).slice(0, place - 1);
    R.held = [...ahead, ...pair, ...byPlace.filter(h => !pair.includes(h) && !ahead.includes(h))];
  }
  const behind = k => k < place - 1 ? k * 2.5 : (place - 1) * 2.5 + (k === place - 1 ? 0 : k === place ? 0.2 : 4 + (k - place)); // metres behind the first of them
  const [ref] = R.held; ref.x = 1.2;
  R.held.forEach((h, k) => { if (h.done || !k) return; h.s = ref.s - behind(k); h.v = ref.v; h.x = 1.2 + (k % 8) * 1.5; h.vx = 0; h.steer = 0; });
}
