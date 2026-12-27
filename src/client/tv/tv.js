// The big screen's picture: everything a computer shows when it only watches. watch.js decides what to show and when.
// In a race there are two views: the television broadcast, or every rider's own view side by side.
// Between races: the waiting room, the pick, the result, the standings and the podium. Everything is written in both languages at once.
import * as THREE from 'three';
import { COURSES } from '../../shared/race.js';
import { cupTimes } from '../../shared/cup.js';
import { contested, home } from '../../shared/photo.js';
import { World, at } from '../scene.js';
import { icon, wears, person, badge, field3d, usual } from '../jackets.js';
import { People, monthName } from '../career.js';
import { cleanJacket, readyJacket } from '../../shared/stable.js';
import { Podium, RISE } from '../podium.js';
import { mapPath } from '../maps.js';
import { TEXT } from '../text.js';
import { Gate } from './gate.js';
import { Director, GRAPHICS, CLEAN } from './director.js';

const EN = TEXT.en, ZH = TEXT.zh, PLACE = c => [EN.places2[c.place].toUpperCase(), ZH.places2[c.place]];
// How long the leader usually takes for each section, in seconds, from 150 simulated races. Sections end at 1200, 800 and 400 m to go, and at the line.
const PAR = { valley1200: [26.7, 25.85, 24.09], valley1650: [30.15, 25.64, 25.88, 24.17], shatin1600: [26.81, 25.72, 25.7, 23.59], shatin1000: [13.99, 25.65, 23.61] };
const FADE = 0.42, HERO = [4, 3, 2, 7, 0, 1, 8, 5, 6, 9]; // seconds; and which horses lead the moving picture behind the menus
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const both = f => `${esc(f(EN))} <span lang="zh-Hant">${esc(f(ZH))}</span>`; // the same words in English and Chinese
const clock = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };
// A size for a name that has `room` to fit in, both in hundredths of the screen's width. Chinese characters are as wide as they are tall.
const fit = (text, size, room, least = 0.9) => { const em = [...String(text)].reduce((a, c) => a + (c > '\u2e80' ? 1 : 0.62), 0); return `font-size:${Math.max(least, Math.min(size, room / Math.max(1, em))).toFixed(2)}cqw`; };
// The colours a person's bar, tile or name is drawn in.
const HAN = /[\u2e80-\uffef]/, han = name => HAN.test(name) ? ' class="han"' : ''; // a typed Chinese name is in the computer's own letters: the display font has only the game's own words
const paint = look => `--c:${look.main};--on:${look.ink}`;
// The same for a narrow place: a name too long for one line of readable letters takes two.
const tight = (text, size, room) => { const one = fit(text, size, room, 0), n = parseFloat(one.slice(10)); return n >= 0.95 ? one : `font-size:${Math.min(1.02, n * 1.85).toFixed(2)}cqw;white-space:normal;overflow-wrap:anywhere;line-height:1.05`; };
const tile = look => `<i class="jk">${icon(look)}</i>`;
// Everyone in a race, in gate order: what to call the jockey and the horse in each language, and what they wear. roster: from the room's start message.
export function runnersOf(roster) {
  const looks = field3d(roster), any = `${EN.defaultName} ${ZH.defaultName}`;
  return roster.map((e, index) => ({ index, person: e.human, seat: e.colour, look: looks[index], horse: { en: EN.horses[e.horse], zh: ZH.horses[e.horse] }, ...(e.human ? { en: e.name || any, zh: e.name || any, short: e.name || any } : { en: EN.rivals[e.jockey], zh: ZH.rivals[e.jockey], short: EN.shorts[e.jockey] }) }));
}
const riderName = r => r.person ? r.name || `${EN.defaultName} ${ZH.defaultName}` : null;

export class BigScreen {
  constructor(root) {
    this.root = root; root.classList.add('tv'); root.innerHTML = `<canvas class="pic"></canvas><canvas class="fade"></canvas>
      <div class="gfx"><div class="title"><b></b><i></i><span></span></div><div class="tag"></div><div class="clock"></div><div class="secs"></div>
      <div class="map"><svg viewBox="0 0 100 60"></svg><p><b></b> m</p><p><b></b> km/h</p></div><div class="strip"></div><div class="count"></div><div class="board"></div></div>
      <div class="cells"></div><div class="bar"></div><div class="side"></div>
      <div class="champ"></div><div class="season"></div><div class="flag"></div><div class="photo"><i></i><div class="seal"><canvas width="192" height="192"></canvas><b></b></div><p></p></div><div class="tags"></div>`;
    const $ = q => root.querySelector(q); this.$ = Object.fromEntries(['title', 'tag', 'clock', 'secs', 'map', 'strip', 'count', 'board', 'cells', 'bar', 'side', 'gfx', 'champ', 'season', 'flag', 'photo', 'tags'].map(k => [k, $('.' + k)])); this.cv = $('.pic'); this.fade = $('.fade');
    this.$.flag.innerHTML = both(t => t.replay);
    const r = this.r = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.ratio = 1; this.slow = 0.016; this.thin = false; this.odd = 0; this.mode = 'tv'; this.riders = []; this.cams = Array.from({ length: 5 }, () => new THREE.PerspectiveCamera(50, 1, 0.1, 2400)); this.info = {}; this.names = EN.rivals.concat(EN.defaultName); this.looks = usual(); this.lang = 'zh';
    this.watcher = new ResizeObserver(() => this.size()); this.watcher.observe(root); this.size();
  }
  size() { const b = this.root.getBoundingClientRect(); if (!b.width) return; this.w = b.width; this.h = b.height; this.best = Math.min(window.devicePixelRatio || 1, 1080 / b.height * (window.devicePixelRatio > 1 ? 1.2 : 1), 2); this.r.setPixelRatio(Math.max(0.5, this.best * this.ratio)); this.r.setSize(b.width, b.height, false); this.fade.width = this.cv.width; this.fade.height = this.cv.height; this.shot && this.photo(this.shot); }
  as(mode) { if (this.root.dataset.mode !== mode) this.root.dataset.mode = mode; }

  // ---- the course. Built, and drawn once in full, behind a menu, so that nothing has to be prepared during a race. ----
  stage({ course, time, final = false }) {
    const c = COURSES[course]; if (this.c === c && this.world?.time === time && !!this.world.final === final) return;
    this.endPodium(); const old = this.world; this.c = c; this.world = new World(this.r, c, { time, final, tv: true, words: { sprint: EN.signSprint } }); this.world.dress(this.looks); old?.dispose(); this.gate = new Gate(this.world, PLACE(c)); this.dir = null;
    this.r.toneMappingExposure = this.world.L.exposure * (time === 'night' ? 1.32 : 1); // television cameras open up at night
    this.warm(); this.slow = 0.016;
  }
  warm() {
    const w = this.world, r = this.r, cam = this.cams[0], race = { t: 60, horses: w.horses.map((_, i) => ({ i, s: this.c.len - 30 - i, x: 2 + i, v: 17, vx: 0, ph: 0, effort: 2, burst: 0, done: 0 })) }, was = []; race.order = race.horses; if (!this.w) return;
    w.scene.traverse(o => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    r.setScissorTest(true); r.setScissor(0, 0, 2, 2); r.setViewport(0, 0, this.w, this.h);
    w.update(race, 0.016, null); w.light(race.horses[0], true); w.aim(cam, race.horses[0], 0.016, true); r.render(w.scene, cam); w.drawScreen(race, this.names);
    for (const [o, visible, culled] of was) { o.visible = visible; o.frustumCulled = culled; }
    r.setViewport(0, 0, 8, 6); w.photo({ w: 8, h: 6 }, { order: race.horses.map(h => ({ i: h.i, time: 60 + h.i * 0.1 })), photo: { first: 0, second: 1, time: 60 }, horses: race.horses, title: ['', ''] });
    r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); this.cams.forEach(q => { q.userData = {}; });
  }

  // ---- a new race. runners: from runnersOf(), in gate order. race: { no, of }. ----
  open({ course, time, final = false, runners, race }) {
    this.looks = runners.map(q => q.look); this.stage({ course, time, final }); this.world.dress(this.looks); const c = this.c, G = this.$, riders = this.riders = runners.filter(q => q.person).sort((a, b) => a.seat - b.seat);
    this.race = race; this.runners = runners; this.names = runners.map(q => q.en);
    this.dir = new Director(c); this.marks = [1200, 800, 400, 0].filter(m => m < c.len); this.passed = 0; this.was = 0; this.mark = null; this.official = null; this.shown = null; this.boardAt = null; this.shot = null; this.screenAt = -9; this.cams.forEach(q => { q.userData = {}; });
    this.gate.root.visible = true; this.world.horses.forEach(h => { h.root.visible = true; }); G.side.innerHTML = ''; G.board.classList.remove('on');
    G.title.querySelector('b').textContent = PLACE(c).join(' '); G.title.querySelector('i').innerHTML = race.of > 1 ? both(t => t.raceOf(race.no, race.of)) : both(t => t.games.single); G.title.querySelector(':scope > span').innerHTML = `${c.len} m · ${both(t => t.times[time])}`;
    G.tag.innerHTML = race.of > 1 ? final ? both(t => t.cupFinal) : both(t => t.raceOf(race.no, race.of)) : PLACE(c).join(' '); G.secs.innerHTML = ''; G.board.innerHTML = '';
    // the map: the whole course, and in red what is still to run
    const m = mapPath(c), pts = m.d.slice(1).split('L').map(q => q.split(' ').map(Number)); this.pts = pts; G.map.querySelector('svg').innerHTML = `<path d="${m.d}" fill="none" stroke="#0b1524" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="${m.d}" fill="none" stroke="#bfe3cf" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path class="left" fill="none" stroke="#e02d2d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g class="post"><circle cx="${m.end[0]}" cy="${m.end[1]}" r="4.6" fill="#ffcf1f" stroke="#0b1524"/></g><circle class="lead" r="4.4" fill="#fff" stroke="#0b1524" stroke-width="1.4"/>`;
    this.left = G.map.querySelector('.left'); this.lead = G.map.querySelector('.lead'); [this.out, this.speed] = G.map.querySelectorAll('p b');
    G.strip.innerHTML = runners.map((q, i) => `<div class="tile${q.person ? ' rider' : ''}" style="${q.person ? paint(q.look) : ''}"><div class="top"><b>${i + 1}</b>${icon(q.look)}</div><div class="names"></div></div>`).join(''); this.tiles = [...G.strip.children]; this.call(this.lang);
    // the split screen: one cell for each rider, and the broadcast in the space that is left
    const n = riders.length; this.rects = n < 3 ? [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] : [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
    G.cells.innerHTML = this.rects.map(([x, y, w, h], k) => { const q = riders[k], pos = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%`; return q ? `<div class="cell${x ? ' right' : ''}" style="${pos};${paint(q.look)}"><div class="who">${icon(q.look)}<b${han(q.en)}>${esc(q.en)}</b><span>${q.index + 1}</span></div><div class="rank"></div><div class="meters"><label><span>${both(t => t.stamina)}</span><i><u class="sta"></u></i></label><label><span>${both(t => t.heart)}</span><i><u class="hea"></u></i></label></div></div>` : `<div class="cell plain" style="${pos}"><div class="who"><b>${both(t => t.tv.view)}</b></div></div>`; }).join('');
    this.cells = [...G.cells.children].map(e => ({ rank: e.querySelector('.rank'), sta: e.querySelector('.sta'), hea: e.querySelector('.hea'), e }));
    this.show(this.mode);
  }
  // The strip has no room for two languages: it is in the one the caller speaks.
  call(lang) {
    this.lang = lang; const zh = lang === 'zh';
    this.tiles?.forEach((e, i) => { const q = this.runners[i], big = q.person ? q.en : zh ? q.zh : q.short, small = zh ? q.horse.zh : q.horse.en; e.lastChild.innerHTML = `<strong${q.person ? han(big) : ''} style="${tight(big, q.person ? 2.1 : zh ? 1.5 : 1.35, 6.9)}">${esc(big)}</strong><small style="${fit(small, 1.02, 6.7, 0.7)}">${esc(small)}</small>`; });
  }
  show(mode) { this.mode = mode; if (this.dir) { this.dir.shot = null; this.cams.forEach(q => { q.userData = {}; }); } }
  // Has this race been shown to the end? On television, once every horse has run past the fixed camera. In the split screen, once every rider has seen their own finish.
  ended(race, wait) {
    if (this.dir.over) return true; if (wait > 0) return false;
    if (this.mode === 'tv' || !this.riders.length) return this.dir.pick(race, wait) === 'after';
    const mine = this.riders.map(q => race.horses[q.index].done); return mine.every(Boolean) && race.finished >= 4 && race.t > Math.max(...mine) + 2.5;
  }
  // Called for every picture of a race, and for the result after it. wait: seconds until the off, 0 or below once they are running.
  frame(race, dt, wait = 0) {
    const w = this.world; if (!w || !this.w) return; const r = this.r; r.info.reset(); this.slow = this.slow * 0.96 + Math.min(dt, 0.2) * 0.04; this.shot = null;
    // a laptop that struggles gets a coarser picture, then a thinner crowd and shadows every other time. Never a slower race
    if (this.auto !== false && this.slow > 0.042) { if (this.ratio > 0.55) { this.ratio *= 0.85; this.slow = 0.02; this.size(); } else this.thin = true; }
    w.update(race, dt, null); this.gate.update(wait > 0 ? -wait : race.t, race.order[0].s); if (wait > 0) this.fidget(race, wait);
    if (this.ended(race, wait)) this.dir.over = true;
    const view = this.mode === 'tv' || this.dir.over || !this.riders.length ? 'tv' : 'split'; this.as(view);
    if (view === 'tv') this.tv(race, dt, wait); else this.split(race, dt, wait);
    this.graphics(race, wait); this.count();
  }
  count() { const { calls, triangles } = this.r.info.render; this.info = { calls, triangles, ratio: this.ratio, thin: this.thin }; }
  fidget(race, wait) { race.horses.forEach((h, i) => { const b = this.world.horses[i].b, q = Math.sin(wait * 1.7 + i * 2.1); b.neck.rotation.x = 0.1 + 0.09 * q; b.head.rotation.x = 0.07 * Math.sin(wait * 2.3 + i); b.tail.rotation.z = 0.25 * Math.sin(wait * 2.9 + i * 1.3); }); }
  crowd(light) { this.world.crowd.forEach((g, k) => g.forEach((m, i) => { m.visible = !light || k < 2 && i !== 4; })); }
  tv(race, dt, wait) {
    const w = this.world, r = this.r, cam = this.cams[0], next = this.dir.pick(race, wait), cut = next !== this.dir.shot, soft = this.blend !== false && dt < 0.09 && cut && this.dir.shot && !['off', 'jump'].includes(next); // hard cuts at the off, and after a stumble; a short blend everywhere else
    if (soft) { const x = this.fade.getContext('2d'); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.shadowMap.autoUpdate = false; r.render(w.scene, cam); r.shadowMap.autoUpdate = true; x.drawImage(this.cv, 0, 0); this.fade.style.transition = 'none'; this.fade.style.opacity = 1; void this.fade.offsetWidth; this.fade.style.transition = `opacity ${FADE}s linear`; this.fade.style.opacity = 0; }
    w.sprintPost.visible = false; this.crowd(this.thin); this.dir.aim(cam, race, dt, wait, this.w / this.h); this.clearView(this.dir.shot);
    if (this.dir.shot === 'after') { cam.near = 0.1; this.gate.root.visible = false; w.hero(cam, this.dir.age, race.horses.map((h, i) => ({ h, i })).sort((a, b) => (a.h.done || 999) - (b.h.done || 999)).map(q => q.i), dt, this.w / this.h); } // after the race: the field in slow motion, with the winner in front
    else w.focus(at(this.dir.focus, 6, 0), this.dir.span);
    if (['runin', 'after'].includes(this.dir.shot) && race.t - this.screenAt > 0.25) { this.screenAt = race.t; w.drawScreen(race, this.names); }
    r.shadowMap.autoUpdate = !this.thin || cut || !(this.odd = 1 - this.odd); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.render(w.scene, cam); r.shadowMap.autoUpdate = true;
  }
  clearView(shot) { const w = this.world, far = shot === 'wide'; w.screen.visible = !far; if (w.inner) w.inner.visible = !far; } // the camera far inside the track looks past the poles and the back of the course's own screen
  split(race, dt, wait) {
    const w = this.world, r = this.r, W = this.w, H = this.h, mine = this.riders.map(q => race.horses[q.index]), mid = mine.reduce((a, h) => a + h.s, 0) / mine.length, far = Math.max(...mine.map(h => Math.abs(h.s - mid)));
    w.focus(at(mid + 4, 6, 0), Math.min(60, 24 + far)); r.setScissorTest(true); this.crowd(this.thin || this.rects.length > 2); // four pictures at once: a thinner crowd
    this.odd = 1 - this.odd;
    this.rects.forEach(([x, y, cw, ch], k) => { const cam = this.cams[k + 1], vw = W * cw, vh = H * ch, h = mine[k]; cam.aspect = vw / vh;
      if (h) { w.aim(cam, h, dt, cam.userData.x === undefined); w.clear(cam, race, h); } else { this.dir.aim(cam, race, dt, wait, cam.aspect); this.clearView(this.dir.shot); race.horses.forEach((_, i) => { w.horses[i].root.visible = true; }); }
      if (h) this.clearView(); w.sprintPost.visible = !!h; r.shadowMap.autoUpdate = k === 0 && (!this.thin || !!this.odd); r.setViewport(x * W, H - (y + ch) * H, vw, vh); r.setScissor(x * W, H - (y + ch) * H, vw, vh); r.render(w.scene, cam); });
    r.shadowMap.autoUpdate = true; r.setScissorTest(false); this.crowd(false); this.clearView(); race.horses.forEach((_, i) => { w.horses[i].root.visible = true; });
  }
  // The leader's section times. The moment at each mark is worked out between two looks at the race, so it does not depend on how often this is called.
  time(race) {
    const c = this.c, left = Math.max(0, c.len - race.order[0].s), b = this.mark, M = this.marks; this.mark = { left, t: race.t };
    if (!b) { while (this.passed < M.length && left <= M[this.passed]) { this.passed++; this.was = null; } return; } // came in after the start: wait for the next full section
    while (this.passed < M.length && left <= M[this.passed]) {
      const k = this.passed++, m = M[k]; if (k === M.length - 1) return;
      const t = b.left > left ? b.t + (race.t - b.t) * (b.left - m) / (b.left - left) : race.t, now = t - this.was, d = now - PAR[c.key][k];
      if (this.was !== null) this.$.secs.insertAdjacentHTML('beforeend', `<p><small>${k ? M[k - 1] : c.len} – ${m} m</small><b>${now.toFixed(2)}</b><i class="${d > 0 ? 'late' : 'early'}">${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}</i></p>`);
      this.was = t;
    }
  }
  graphics(race, wait) {
    const G = this.$, c = this.c, L = race.order[0], left = Math.max(0, c.len - L.s), tv = this.root.dataset.mode === 'tv', set = this.dir.over ? 'result' : tv ? this.dir.shot === 'runin' && left < CLEAN ? '' : GRAPHICS[this.dir.shot] ?? '' : '', on = set.split(' ');
    this.time(race);
    if (this.shown !== set + tv) { this.shown = set + tv; for (const k of ['title', 'tag', 'clock', 'secs', 'map', 'strip', 'board']) G[k].classList.toggle('on', on.includes(k === 'secs' ? 'clock' : k === 'board' ? 'result' : k)); G.tag.classList.toggle('on', on.includes('tag') || on.includes('clock')); }
    const text = clock(race.t); if (this.text !== text) { this.text = text; G.clock.innerHTML = [...text].map(q => `<s class="${/\d/.test(q) ? '' : 'dot'}">${q}</s>`).join(''); }
    const count = wait > 0 && wait <= 3 ? String(Math.ceil(wait)) : wait <= 0 && race.t < 1.1 && !this.dir.over ? 'off' : ''; if (this.counted !== count) { this.counted = count; G.count.innerHTML = count === 'off' ? both(t => t.tv.off) : count; }
    // the order, or before the start the gates
    const started = wait <= 0 && race.t > 0.5, order = started ? race.order : race.horses; order.forEach((h, k) => { const e = this.tiles[h.i ?? race.horses.indexOf(h)], v = started ? Math.min(k, 4) : 4; if (e.at !== k) { e.at = k; e.style.transform = `translateX(${k * 100}%)`; } if (e.dataset.k !== String(v)) e.dataset.k = v; });
    const to = Math.round(left / 10) * 10; this.out.textContent = to; this.speed.textContent = (L.v * 3.6).toFixed(1);
    const a = Math.min(this.pts.length - 1, Math.max(0, L.s / 10)), i = Math.floor(a), p = this.pts[i], q = this.pts[Math.min(i + 1, this.pts.length - 1)], x = p[0] + (q[0] - p[0]) * (a - i), y = p[1] + (q[1] - p[1]) * (a - i); this.left.setAttribute('d', `M${x} ${y}` + this.pts.slice(i + 1).map(z => `L${z[0]} ${z[1]}`).join('')); this.lead.setAttribute('cx', x); this.lead.setAttribute('cy', y);
    if (!tv) {
      const photo = race.finished >= 4 && contested(home(race.horses)), held = photo ? [photo.first, photo.second] : []; // these two wait for the photo
      G.bar.innerHTML = `<b>${text}</b><span>${both(t => t.toGo(to))}</span>`;
      this.riders.forEach((q, k) => { const h = race.horses[q.index], e = this.cells[k], rank = !started ? '' : held.includes(q.index) ? `${EN.photo} ${ZH.photo}` : EN.ord(race.order.indexOf(h) + 1); if (e.rank.textContent !== rank) e.rank.textContent = rank; e.sta.style.width = 100 * h.stamina / h.max + '%'; e.hea.style.width = Math.max(0, h.heart) + '%'; e.e.classList.toggle('happy', !!h.happy && !h.done); });
    }
    if (this.dir.over) this.board(race);
  }
  board(race) { // the result: the server's own order and times as soon as they are here, and until then the horses that are home
    const list = this.official ? this.official.map(o => ({ i: o.i, done: o.time, points: o.points })) : race.horses.filter(h => h.done).sort((a, b) => a.done - b.done).map(h => ({ i: h.i ?? race.horses.indexOf(h), done: h.done })), key = JSON.stringify(list); if (this.boardAt === key || !list.length) return; this.boardAt = key; const G = this.$, first = list[0].done, cup = list[0].points !== undefined; G.board.classList.toggle('cup', cup);
    G.board.innerHTML = `<h2>${both(t => t.result)}</h2>` + list.map((o, k) => { const q = this.runners[o.i], p = q.person, two = (en, zh_) => `${esc(en)}<span lang="zh-Hant">${esc(zh_)}</span>`; return `<div class="${p ? 'rider' : ''}" data-k="${Math.min(k, 4)}" data-i="${o.i}" style="${p ? paint(q.look) : ''}"><b>${k + 1}</b>${icon(q.look)}${p ? `<strong${han(q.en)} style="${fit(q.en, 2.5, 13)}">${esc(q.en)}</strong>` : `<strong>${two(q.en, q.zh)}</strong>`}<small>${two(q.horse.en, q.horse.zh)}</small><span>${!o.done ? '' : k ? '+' + (o.done - first).toFixed(2) : clock(first)}</span>${cup ? `<em>${EN.gained(o.points)}</em>` : ''}</div>`; }).join('');
  }

  // ---- last month's champion, before a race they ride in: their horse leads the slow-motion picture, in its gold cloth. i: their gate. champion: from Book.champion ----
  intro(t, dt, i, champion) {
    const q = this.runners[i], G = this.$.champ, seen = `${i} ${champion.month}`; this.as('champ'); this.shot = null;
    if (this.champ !== seen || !G.firstChild) { this.champ = seen; G.innerHTML = `<div class="pic2">${icon(q.look)}</div><div><p>${both(t => t.career.championWord)}</p><h1${han(q.en)} style="${fit(q.en, 4.85, 26)}">${esc(q.en)}</h1></div><dl><div><dd>${champion.p}</dd><dt>${both(t => t.career.pointsWord)}</dt></div><div><dd>${champion.w}</dd><dt>${both(t => t.career.wins)}</dt></div><div class="two">${both(t => monthName(champion.month, t))}</div></dl>`; }
    this.idle(t, dt, [i, ...this.runners.map(r => r.index).filter(k => k !== i)]); this.gate.root.visible = true;
  }
  // ---- between races: the family's table for the month. hint: what to do on the phones, a key of text.js ----
  month(season, hint = '') {
    this.as('season'); this.shot = null; const rows = season.rows.slice(0, 8), any = m => `${EN.defaultName} ${ZH.defaultName} ${m}`, champ = season.champion; this.champ = null;
    this.$.season.innerHTML = `<header><h1>${esc(EN.career.season(monthName(season.month, EN)))}<span lang="zh-Hant">${esc(ZH.career.season(monthName(season.month, ZH)))}</span></h1><p class="two">${both(t => t.career.left(season.left))}</p></header>
      <ol class="${rows.length > 4 ? 'many' : ''}">${rows.map((r, k) => { const look = person(cleanJacket(r.j) ?? readyJacket(r.m - 1)), name = People.name(r.m) || any(r.m); return `<li data-k="${Math.min(k, 4)}" data-m="${r.m}" style="${paint(look)}"><b>${k + 1}</b>${tile(look)}<strong${han(name)} style="${fit(name, rows.length > 4 ? 2.5 : 3.4, champ?.m === r.m ? 20 : 24)}">${esc(name)}</strong>${champ?.m === r.m ? badge() : ''}<u>${r.p}</u></li>`; }).join('')}</ol>
      ${champ ? `<p class="last">${badge()}<span>${both(t => t.career.champion(monthName(champ.month, t)))}</span></p>` : ''}${hint ? `<p class="soft">${both(t => t.tv[hint])}</p>` : ''}`;
  }

  // ---- after a close finish: the replay in slow motion, from the stands, then the photo ----
  replay(horses, t, first, dt) { // horses: every horse at this moment of the race, in gate order
    const w = this.world, r = this.r, cam = this.cams[0], len = this.c.len, race = { t, horses, order: horses.slice().sort((a, b) => b.s - a.s) }, f = horses[first]; if (!this.w) return;
    this.as('replay'); this.clearView(); r.info.reset(); cam.near = 0.1; cam.aspect = this.w / this.h; this.gate.root.visible = false; w.sprintPost.visible = false; w.update(race, dt, null); w.poseAt(horses, dt); w.light({ s: Math.min(len, f.s) - 4, x: 5 }, true); w.beside(cam, f.s);
    r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.render(w.scene, cam); this.count();
  }
  photo(shot) { // shot: { order, photo, horses, title }, as for World.photo. Drawn once, and again only if the window changes
    this.shot = shot; if (!this.w || !this.world) return; this.as('photo'); const r = this.r, W = this.w, H = this.h, fr = W * 0.014, box = { x: fr, y: fr, w: W - 2 * fr, h: H - 2 * fr - W * 0.058 }, G = this.$.photo, line = G.querySelector('i'), seal = G.querySelector('.seal'), cv = seal.querySelector('canvas'), x = cv.getContext('2d');
    r.info.reset(); r.setClearColor('#3a5f9c'); r.setScissorTest(false); r.setViewport(0, 0, W, H); r.clear(); r.setViewport(box.x, H - box.y - box.h, box.w, box.h); r.setScissor(box.x, H - box.y - box.h, box.w, box.h); r.setScissorTest(true);
    const out = this.world.photo(box, { ...shot, metres: 9.4 }); r.setScissorTest(false); r.setViewport(0, 0, W, H); r.setClearColor('#000000'); this.count(); this.world.photoScene = null;
    line.style.cssText = `left:${box.x + out.line * box.w}px;top:${box.y}px;height:${box.h}px`; line.classList.remove('in'); void line.offsetWidth; line.classList.add('in');
    x.clearRect(0, 0, 192, 192); this.world.crest(x, 96, 96, 88); seal.querySelector('b').innerHTML = both(t => t.photoFor[shot.photo.place - 1]); const low = out.list.some(o => o.d < -0.5); seal.style.cssText = low ? `left:${box.x + W * 0.012}px;bottom:${H - box.y - box.h + W * 0.012}px` : `left:${box.x + W * 0.012}px;top:${box.y + box.h * 0.17}px`; // clear of the horses
    const q = this.runners[shot.photo.first]; G.querySelector('p').innerHTML = `${esc(EN.by(q.en, EN.margins[shot.photo.margin]))}　<span lang="zh-Hant">${esc(ZH.by(q.zh, ZH.margins[shot.photo.margin]))}</span>`;
  }

  // ---- between races. A blue panel on the left, a list on the right, and the horses galloping behind them. ----
  side(left, right, kind) { this.as('side'); this.shot = null; const e = this.$.side; e.dataset.kind = kind; e.innerHTML = `<div class="join">${left}</div><div class="field">${right}</div>`; }
  idle(t, dt, order = HERO) { const w = this.world, r = this.r, cam = this.cams[0]; if (!w || !this.w) return; this.clearView(); this.gate.root.visible = false; w.sprintPost.visible = true; cam.near = 0.1; w.hero(cam, t, [...order, ...HERO.filter(i => !order.includes(i))], dt, this.w / this.h); r.info.reset(); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.render(w.scene, cam); this.count(); }
  // The waiting room: the code, large enough to scan from the sofa, and who has joined. qr: an SVG of the address. lobby: what the room says. A group's own race has no code.
  waiting({ code, address, qr, lobby, edge = false }) { // edge: this browser has no voice for the race caller
    const c = COURSES[lobby.course], cup = lobby.game !== 'single', host = lobby.riders.find(r => r.host), name = r => r.name || `${EN.defaultName} ${ZH.defaultName}`;
    this.side(`<h1>${esc(EN.tv.join)}</h1><p class="zh" lang="zh-Hant">${esc(ZH.tv.join)}</p><div class="qr">${qr}</div>${code ? `<p class="two">${both(t => t.tv.scan)}</p><p class="address">${esc(address)}</p><p class="codeword two">${both(t => t.tv.code)}</p><p class="code">${esc(code)}</p>` : `<p class="two">${both(t => t.tv.ours)}</p>`}`,
      `<h2>${cup ? both(t => t.games[lobby.game]) : PLACE(c).join(' ')}</h2><p>${cup ? '' : `${c.len} m · ${both(t => t.times[lobby.time])} · `}${both(t => t.modes[lobby.mode][0])}${cup ? ` · ${both(t => t.orders[lobby.random ? 'random' : 'fixed'])}` : ''}</p>
      <ul>${Array.from({ length: 4 }, (_, k) => { const r = lobby.riders[k]; return r && r.role === 'spectator' ? `<li class="fan"><b${han(name(r))} style="${fit(name(r), 2, 19)}">${esc(name(r))}</b><span>${both(t => t.watching)}</span></li>` : r ? `<li class="rider" style="${paint(wears(r))}">${tile(wears(r))}<b${han(name(r))} style="${fit(name(r), 2, r.gold ? 12 : 14.4)}">${esc(name(r))}</b>${r.gold ? badge() : ''}<span>${r.ready ? `✓ ${both(t => t.tv.ready)}` : both(t => t.tv.preparing)}</span></li>` : `<li class="open">${both(t => t.tv.room)}</li>`; }).join('')}</ul><p class="soft two">${host ? both(t => t.tv.starts(host.name || t.defaultName)) : both(t => t.tv.first)}</p>${edge ? `<p class="edge two">${both(t => t.tv.edge)}</p>` : ''}`, 'wait');
  }
  // The programme of a cup, with the race that comes next picked out.
  programme(cup) { return `<ol class="programme">${cup.courses.map((k, i) => { const c = COURSES[k]; return `<li class="${i === cup.race ? 'now' : i < cup.race ? 'run' : ''}"><b>${i + 1}</b><span>${esc(EN.places2[c.place])} <br><span lang="zh-Hant">${ZH.places2[c.place]}</span> ${c.len} m</span></li>`; }).join('')}</ol>`; }
  // While the riders pick, in secret: the course that comes next, who has picked, and the time left.
  picking(cup) {
    const key = cup.courses[cup.race], c = COURSES[key], final = cup.race === cup.of - 1, m = mapPath(c), people = cup.riders.filter(r => r.person);
    this.side(`<h1>${esc(EN.raceOf(cup.race + 1, cup.of))}</h1><p class="zh" lang="zh-Hant">${esc(ZH.raceOf(cup.race + 1, cup.of))}</p><svg class="plan" viewBox="0 0 100 60"><path d="${m.d}" fill="none" stroke="#bfe3cf" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${m.d}" fill="none" stroke="#138a43" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${m.start[0]}" cy="${m.start[1]}" r="3.6" fill="#fff" stroke="#0b1524"/><circle cx="${m.end[0]}" cy="${m.end[1]}" r="4.6" fill="#ffcf1f" stroke="#0b1524"/></svg>
      <p class="where">${PLACE(c)[0]}<br>${PLACE(c)[1]}</p><p>${c.len} m · ${both(t => t.times[cupTimes(cup.courses)[cup.race]])}</p><p>${both(t => t.courses[key][1])}</p>${final ? `<p class="double">${both(t => t.finalDouble)}</p>` : ''}<p class="codeword two">${both(t => t.tv.clock)}</p><p class="code secs"></p>`,
      `<h2>${both(t => t.tv.picking)}</h2><ul>${people.map(r => `<li class="rider" style="${paint(wears(r))}">${tile(wears(r))}<b${han(riderName(r))} style="${fit(riderName(r), 2, 12)}">${esc(riderName(r))}</b><span>${EN.points(r.points)}</span><span>${r.gone ? both(t => t.gone) : r.away ? both(t => t.isAway) : cup.picked.includes(r.id) ? `✓ ${both(t => t.hasPicked)}` : both(t => t.choosingNow)}</span></li>`).join('')}</ul>${this.programme(cup)}<p class="soft two">${both(t => t.secret)}</p>`, 'pick');
    this.secs = this.$.side.querySelector('.code');
  }
  seconds(n) { if (this.secs && this.secs.textContent !== String(n)) this.secs.textContent = n; }
  // The standings after a race, moving from the old order to the new one, or the last ones of the cup.
  table(cup, { last = false, fresh = true } = {}) {
    const rows = cup.order.map(id => cup.riders.find(r => r.id === id)), called = f => { const r = f.rider && cup.riders.find(q => f.rider.id !== undefined ? q.id === f.rider.id : q.bot === f.rider.bot); return r ? `${tile(wears(r))}${r.person ? esc(riderName(r)) : both(t => t.rivals[r.bot])}` : ''; };
    this.side(`<h1>${esc(last ? EN.finalTable : EN.standings)}</h1><p class="zh" lang="zh-Hant">${esc(last ? ZH.finalTable : ZH.standings)}</p><p class="where two">${both(t => t.cupTitle)}</p>${last ? '' : `<p>${both(t => t.raceOf(cup.race, cup.of))}</p>`}${this.programme(cup)}${last ? '' : `<p class="soft next two">${both(t => t.tv[cup.race >= cup.of ? 'hurryLast' : 'hurry'])}</p>`}`,
      `<ol class="table${cup.fans.length ? ' short' : ''}">${rows.map((r, k) => `<li class="${r.person ? 'rider' : ''}" data-id="${esc(r.id)}" data-k="${Math.min(k, 4)}" style="${r.person ? paint(wears(r)) : ''}"><b>${k + 1}</b>${tile(wears(r))}<strong${r.person ? han(riderName(r)) : ''}>${r.person ? esc(riderName(r)) : both(t => t.rivals[r.bot])}</strong><span>${!last && r.person && cup.tapped.includes(r.id) ? '✓' : ''}</span><em>${last || !cup.gained ? '' : EN.gained(cup.gained[r.id] ?? 0)}</em><u>${r.points}</u></li>`).join('')}</ol>${cup.fans.length ? `<ul class="fans">${cup.fans.map(f => `<li><small>${both(t => t.spectator)}</small><strong${han(f.name)}>${esc(f.name || `${EN.defaultName} ${ZH.defaultName}`)}</strong><span>${called(f)}</span><u>${f.points}</u></li>`).join('')}</ul>` : ''}`, 'table');
    if (last || !fresh || !cup.prev) return; const list = [...this.$.side.querySelectorAll('.table li')], tall = list[1].offsetTop - list[0].offsetTop, was = cup.prev.map(String);
    list.forEach((li, k) => { li.style.transform = `translateY(${(was.indexOf(li.dataset.id) - k) * tall}px)`; }); void list[0].offsetHeight; setTimeout(() => list.forEach(li => { li.style.transition = 'transform 1.4s cubic-bezier(.3,.7,.3,1)'; li.style.transform = ''; }), 900);
  }

  // ---- the podium ----
  podium(top) { // the first three riders of the cup
    this.endPodium(); this.as('podium'); this.gate.root.visible = false; this.world.sprintPost.visible = false; this.shot = null; this.pod = new Podium(this.world, this.c, field3d(top)); this.top = top;
    this.$.tags.innerHTML = top.map((r, k) => `<div style="${paint(wears(r))}"><small>${both(t => t.places[k])}</small><b class="two${r.person && HAN.test(riderName(r)) ? ' han' : ''}">${r.person ? esc(riderName(r)) : both(t => t.rivals[r.bot])}</b><span></span></div>`).join('');
  }
  podiumFrame(t) {
    if (!this.pod || !this.w) return; const r = this.r, cam = this.cams[0]; cam.near = 0.1; r.info.reset(); const spots = this.pod.draw(cam, this.w, this.h, t, 0.9); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.render(this.world.scene, cam); this.count();
    // Second and third grow outwards from their horses, and the champion's name moves up if one of them would cover it.
    const tags = [...this.$.tags.children], in_ = this.w * 0.045, box = tags.map((e, k) => ({ e, w: e.offsetWidth, h: e.offsetHeight, x: k === 1 ? Math.max(spots[k].x, spots[k].x - in_ + e.offsetWidth / 2) : k === 2 ? Math.min(spots[k].x, spots[k].x + in_ - e.offsetWidth / 2) : spots[k].x, y: spots[k].y, up: spots[k].up >= 0.6 }));
    for (const o of box.slice(1)) if (o.up && Math.abs(o.x - box[0].x) < (o.w + box[0].w) / 2 + 6) box[0].y = Math.min(box[0].y, o.y - o.h - 6);
    box.forEach((q, k) => { const u = Math.max(0, Math.min(1, (t - RISE[k] - 1.2) / 1.2)); q.e.style.visibility = q.up ? '' : 'hidden'; q.e.style.left = q.x + 'px'; q.e.style.top = Math.max(q.h + 6, q.y) + 'px'; q.e.lastChild.textContent = EN.points(Math.round(this.top[k].points * u)); });
  }
  endPodium() { this.pod?.dispose(); this.pod = null; }
}
