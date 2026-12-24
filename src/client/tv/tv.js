// The big screen: one more page in the room that only watches. Two views: the television broadcast, or every rider's own view side by side.
import * as THREE from 'three';
import { COURSES } from '../../shared/race.js';
import { rail } from '../../shared/track.js';
import { World, SILKS, STRIPES, at } from '../scene.js';
import { RIDER_COLOURS } from '../view.js';
import { mapPath } from '../maps.js';
import { TEXT } from '../text.js';
import { Gate } from './gate.js';
import { Director, GRAPHICS, CLEAN } from './director.js';

const EN = TEXT.en, ZH = TEXT.zh, ARCH = { valley: ['HAPPY VALLEY', '跑馬地'], shatin: ['SHA TIN', '沙田'] };
// How long the leader usually takes for each section, in seconds, from 150 simulated races. Sections end at 1200, 800 and 400 m to go, and at the line.
const PAR = { valley1200: [26.7, 25.85, 24.09], valley1650: [30.15, 25.64, 25.88, 24.17], shatin1600: [26.81, 25.72, 25.7, 23.59], shatin1000: [13.99, 25.65, 23.61] };
const CHINESE = ['', '一', '二', '三', '四', '五'], FADE = 0.42; // seconds
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clock = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };
// A jacket and cap in the horse's own colours and stripes.
export function silks(i) {
  const [a, b] = SILKS[i], S = STRIPES[i], hoops = S.filter(k => k < 4).map(k => `<rect x="9" y="${36 - k * 5}" width="22" height="3.6" fill="${b}"/>`).join(''), arms = S.filter(k => k > 9).map(k => { const y = 20 + (k - 10) * 5; return `<path d="M0 ${y + 3}l9-3v3.6l-9 3zM40 ${y + 3}l-9-3v3.6l9 3z" fill="${b}"/>`; }).join('');
  return `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M9 14C5 15 2 18 0 23V40h7V27l2-1V42H31V26l2 1V40h7V23C38 18 35 15 31 14L20 17Z" fill="${a}" stroke="#0b1524" stroke-width=".8"/>${hoops}${arms}<path d="M11 12C11 4 15 1 20 1s9 3 9 11q-9-3-18 0Z" fill="${b}" stroke="#0b1524" stroke-width=".8"/><path d="M27 10q6 0 8 3-6 0-8-1Z" fill="${b}" stroke="#0b1524" stroke-width=".6"/></svg>`;
}

export class BigScreen {
  constructor(root) {
    this.root = root; root.classList.add('tv'); root.innerHTML = `<canvas class="pic"></canvas><canvas class="fade"></canvas>
      <div class="gfx"><div class="title"><b></b><i></i><span></span></div><div class="tag"></div><div class="clock"></div><div class="secs"></div>
      <div class="map"><svg viewBox="0 0 100 60"></svg><p><b></b> m</p><p><b></b> km/h</p></div><div class="strip"></div><div class="count"></div><div class="board"></div></div>
      <div class="cells"></div><div class="bar"></div><div class="wait"></div>`;
    const $ = q => root.querySelector(q); this.$ = Object.fromEntries(['title', 'tag', 'clock', 'secs', 'map', 'strip', 'count', 'board', 'cells', 'bar', 'wait', 'gfx'].map(k => [k, $('.' + k)])); this.cv = $('.pic'); this.fade = $('.fade');
    const r = this.r = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.ratio = 1; this.slow = 0.016; this.mode = 'tv'; this.cams = Array.from({ length: 5 }, () => new THREE.PerspectiveCamera(50, 1, 0.1, 2400)); this.info = {};
    new ResizeObserver(() => this.size()).observe(root); this.size();
  }
  size() { const b = this.root.getBoundingClientRect(); if (!b.width) return; this.w = b.width; this.h = b.height; this.best = Math.min(window.devicePixelRatio || 1, 1080 / b.height * (window.devicePixelRatio > 1 ? 1.2 : 1), 2); this.r.setPixelRatio(Math.max(0.5, this.best * this.ratio)); this.r.setSize(b.width, b.height, false); this.fade.width = this.cv.width; this.fade.height = this.cv.height; this.root.classList.toggle('small', b.width < 700); }
  // riders: [{ index, name, colour }] in the order they joined. race: { no, of, game }.
  open({ course, time, final = false, riders, race }) {
    const c = this.c = COURSES[course]; this.riders = riders; this.race = race; this.old = this.world; this.world = new World(this.r, c, { time, final, tv: true, words: { sprint: EN.signSprint } }); this.old?.dispose(); this.gate = new Gate(this.world, ARCH[c.place]); this.r.toneMappingExposure = this.world.L.exposure * (time === 'night' ? 1.32 : 1); // television cameras open up at night
    this.dir = new Director(c); this.names = EN.horses.map((n, i) => riders.find(q => q.index === i)?.name || n); this.marks = [1200, 800, 400, 0].filter(m => m < c.len); this.passed = 0; this.was = 0; this.result = null; this.shown = ''; this.boardAt = null; this.screenAt = -9; this.fadeAt = -9; this.cams.forEach(q => { q.userData = {}; }); this.waiting = false; this.$.wait.classList.remove('on');
    const G = this.$, who = i => riders.find(q => q.index === i), p = ARCH[c.place];
    G.title.querySelector('b').textContent = `${p[0]} ${p[1]}`; G.title.querySelector('i').textContent = `${race.of > 1 ? `Race ${race.no} of ${race.of} 第${CHINESE[race.no]}場` : 'Race 第一場'}`; G.title.querySelector('span').textContent = `${c.len} m · ${time === 'night' ? 'Night 夜間' : 'Day 日間'}`;
    G.tag.innerHTML = `Race ${race.no} 第${CHINESE[race.no]}場`; G.secs.innerHTML = ''; G.board.innerHTML = '';
    // the map: the whole course, and in red what is still to run
    const m = mapPath(c), pts = m.d.slice(1).split('L').map(q => q.split(' ').map(Number)); this.pts = pts; G.map.querySelector('svg').innerHTML = `<path d="${m.d}" fill="none" stroke="#0b1524" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="${m.d}" fill="none" stroke="#bfe3cf" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path class="left" fill="none" stroke="#e02d2d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g class="post"><circle cx="${m.end[0]}" cy="${m.end[1]}" r="4.6" fill="#ffcf1f" stroke="#0b1524"/></g><circle class="lead" r="4.4" fill="#fff" stroke="#0b1524" stroke-width="1.4"/>`;
    [this.out, this.speed] = G.map.querySelectorAll('p b');
    G.strip.innerHTML = EN.horses.map((n, i) => { const q = who(i); return `<div class="tile${q ? ' rider' : ''}" style="${q ? `--c:${RIDER_COLOURS[q.colour]}` : ''}"><div class="top"><b>${i + 1}</b>${silks(i)}</div><div class="names"><strong>${esc(q ? q.name : ZH.horses[i])}</strong><small>${esc(n)}</small></div></div>`; }).join(''); this.tiles = [...G.strip.children];
    // the split screen: one cell for each rider, and the broadcast in the space that is left
    const n = riders.length; this.rects = n === 1 ? [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] : n === 2 ? [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] : [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
    G.cells.innerHTML = this.rects.map(([x, y, w, h], k) => { const q = riders[k], pos = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%`; return q ? `<div class="cell${x ? ' right' : ''}" style="${pos};--c:${RIDER_COLOURS[q.colour]}"><div class="who"><b>${esc(q.name)}</b><span>${q.index + 1}</span></div><div class="rank"></div><div class="meters"><label>Stamina<i><u class="sta"></u></i></label><label>Heart<i><u class="hea"></u></i></label></div></div>` : `<div class="cell plain" style="${pos}"><div class="who"><b>TV view</b></div></div>`; }).join('');
    this.cells = [...G.cells.children].map(e => ({ rank: e.querySelector('.rank'), sta: e.querySelector('.sta'), hea: e.querySelector('.hea'), e }));
    this.show(this.mode); this.warm();
  }
  show(mode) { this.mode = mode; this.root.dataset.mode = mode; if (this.dir) { this.dir.shot = null; this.cams.forEach(q => { q.userData = {}; }); } }
  // Draw everything once before the race, so that nothing has to be prepared during it.
  warm() { const w = this.world, r = this.r, race = { t: 0, horses: w.horses.map((_, i) => ({ i, s: this.c.len - 30 - i, x: 2 + i, v: 17, vx: 0, ph: 0, effort: 2, burst: 0, done: 0 })) }; race.order = race.horses; w.update(race, 0.016, null); w.light(race.horses[0], true); w.drawScreen(race, this.names); }
  // Called for every picture. wait: seconds until the off, 0 or below once they are running.
  frame(race, dt, wait = 0) {
    const w = this.world; if (!w || !this.w) return; const r = this.r; r.info.reset(); this.slow = this.slow * 0.96 + Math.min(dt, 0.2) * 0.04;
    if (this.auto !== false && this.slow > 0.042 && this.ratio > 0.55) { this.ratio *= 0.85; this.slow = 0.02; this.size(); } // a laptop that struggles gets a coarser picture, not a slower race
    w.update(race, dt, null); this.gate.update(wait > 0 ? -wait : race.t, race.order[0].s); if (wait > 0) this.fidget(race, wait);
    if (this.mode === 'split' && !this.dir.over) { const mine = this.riders.map(q => race.horses[q.index].done); if (mine.every(Boolean) && race.t > Math.max(...mine) + 2.5) this.dir.over = true; } // the riders have seen their finish: show the result to everybody
    const view = this.mode === 'tv' || this.dir.over ? 'tv' : 'split'; if (this.root.dataset.mode !== view) this.root.dataset.mode = view;
    if (view === 'tv') this.tv(race, dt, wait); else this.split(race, dt, wait);
    this.graphics(race, wait); this.info = { calls: r.info.render.calls, triangles: r.info.render.triangles, ratio: this.ratio };
  }
  fidget(race, wait) { race.horses.forEach((h, i) => { const b = this.world.horses[i].b, q = Math.sin(wait * 1.7 + i * 2.1); b.neck.rotation.x = 0.1 + 0.09 * q; b.head.rotation.x = 0.07 * Math.sin(wait * 2.3 + i); b.tail.rotation.z = 0.25 * Math.sin(wait * 2.9 + i * 1.3); }); }
  tv(race, dt, wait) {
    const w = this.world, r = this.r, cam = this.cams[0], next = this.dir.pick(race, wait), cut = next !== this.dir.shot, soft = this.blend !== false && cut && this.dir.shot && !['off', 'jump'].includes(next); // hard cuts at the off, a short blend everywhere else
    if (soft) { const x = this.fade.getContext('2d'); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.shadowMap.autoUpdate = false; r.render(w.scene, cam); r.shadowMap.autoUpdate = true; x.drawImage(this.cv, 0, 0); this.fade.style.transition = 'none'; this.fade.style.opacity = 1; void this.fade.offsetWidth; this.fade.style.transition = `opacity ${FADE}s linear`; this.fade.style.opacity = 0; }
    w.sprintPost.visible = false; this.dir.aim(cam, race, dt, wait, this.w / this.h); if (this.dir.shot === 'after') { cam.near = 0.1; w.hero(cam, this.dir.age, race.horses.map((h, i) => ({ h, i })).sort((a, b) => (a.h.done || 999) - (b.h.done || 999)).map(q => q.i), dt, this.w / this.h); } else w.focus(at(this.dir.focus, 6, 0), this.dir.span); // after the race: the field in slow motion, with the winner in front
    if (['runin', 'after'].includes(this.dir.shot) && race.t - this.screenAt > 0.25) { this.screenAt = race.t; w.drawScreen(race, this.names); }
    r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.render(w.scene, cam);
  }
  split(race, dt, wait) {
    const w = this.world, r = this.r, W = this.w, H = this.h, mine = this.riders.map(q => race.horses[q.index]), mid = mine.reduce((a, h) => a + h.s, 0) / mine.length, far = Math.max(...mine.map(h => Math.abs(h.s - mid)));
    w.focus(at(mid + 4, 6, 0), Math.min(60, 24 + far)); r.setScissorTest(true); const light = this.rects.length > 2; w.crowd.forEach((g, k) => g.forEach((m, i) => { m.visible = !light || k < 2 && i !== 4; })); // four pictures at once: a thinner crowd
    this.rects.forEach(([x, y, cw, ch], k) => { const cam = this.cams[k + 1], vw = W * cw, vh = H * ch, h = mine[k]; cam.aspect = vw / vh;
      if (h) { w.aim(cam, h, dt, cam.userData.x === undefined); w.clear(cam, race, h); } else { this.dir.aim(cam, race, dt, wait, cam.aspect); race.horses.forEach((_, i) => { w.horses[i].root.visible = true; }); }
      w.sprintPost.visible = !!h; r.shadowMap.autoUpdate = k === 0; r.setViewport(x * W, H - (y + ch) * H, vw, vh); r.setScissor(x * W, H - (y + ch) * H, vw, vh); r.render(w.scene, cam); });
    r.shadowMap.autoUpdate = true; r.setScissorTest(false); w.crowd.flat().forEach(m => { m.visible = true; }); race.horses.forEach((_, i) => { w.horses[i].root.visible = true; });
  }
  // The leader's section times. Call it at least once for every step of the race.
  time(race) {
    const c = this.c, L = race.order[0], left = Math.max(0, c.len - L.s);
    while (this.passed < this.marks.length && left <= this.marks[this.passed]) { const k = this.passed++, last = k === this.marks.length - 1; if (last) return; const now = race.t - this.was, d = now - PAR[c.key][k]; this.was = race.t;
      this.$.secs.insertAdjacentHTML('beforeend', `<p><small>${k ? this.marks[k - 1] + ' m' : 'Start'} to ${this.marks[k]} m</small><b>${now.toFixed(2)}</b><i class="${d > 0 ? 'late' : 'early'}">${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}</i></p>`); }
  }
  graphics(race, wait) {
    const G = this.$, c = this.c, L = race.order[0], left = Math.max(0, c.len - L.s), tv = this.root.dataset.mode === 'tv', set = this.boardAt ? 'result' : tv ? this.dir.shot === 'runin' && left < CLEAN ? '' : GRAPHICS[this.dir.shot] ?? '' : '', on = set.split(' ');
    this.time(race);
    if (this.shown !== set + tv) { this.shown = set + tv; for (const k of ['title', 'tag', 'clock', 'secs', 'map', 'strip', 'board']) G[k].classList.toggle('on', on.includes(k === 'secs' ? 'clock' : k === 'board' ? 'result' : k)); G.tag.classList.toggle('on', on.includes('tag') || on.includes('clock')); }
    const text = clock(race.t); if (this.text !== text) { this.text = text; G.clock.innerHTML = [...text].map(q => `<s class="${/\d/.test(q) ? '' : 'dot'}">${q}</s>`).join(''); }
    G.count.textContent = wait > 0 && wait <= 3 ? Math.ceil(wait) : wait <= 0 && race.t < 1.1 ? 'Off!' : '';
    // the order, or before the start the gates
    const started = wait <= 0 && race.t > 0.5, order = started ? race.order : race.horses; order.forEach((h, k) => { const e = this.tiles[h.i ?? race.horses.indexOf(h)], v = started ? Math.min(k, 4) : 4; e.style.transform = `translateX(${k * 100}%)`; if (e.dataset.k !== String(v)) e.dataset.k = v; });
    const to = Math.round(left / 10) * 10; this.out.textContent = to; this.speed.textContent = (L.v * 3.6).toFixed(1);
    const a = Math.min(this.pts.length - 1, Math.max(0, L.s / 10)), i = Math.floor(a), p = this.pts[i], q = this.pts[Math.min(i + 1, this.pts.length - 1)], x = p[0] + (q[0] - p[0]) * (a - i), y = p[1] + (q[1] - p[1]) * (a - i), svg = G.map.querySelector('svg'); svg.querySelector('.left').setAttribute('d', `M${x} ${y}` + this.pts.slice(i + 1).map(z => `L${z[0]} ${z[1]}`).join('')); svg.querySelector('.lead').setAttribute('cx', x); svg.querySelector('.lead').setAttribute('cy', y);
    if (!tv) { G.bar.innerHTML = `<b>${text}</b><span>${to} m to go</span>`; this.riders.forEach((q, k) => { const h = race.horses[q.index], e = this.cells[k], rank = started ? EN.ord(race.order.indexOf(h) + 1) : ''; if (e.rank.textContent !== rank) e.rank.textContent = rank; e.sta.style.width = 100 * h.stamina / h.max + '%'; e.hea.style.width = Math.max(0, h.heart) + '%'; e.e.classList.toggle('happy', !!h.happy && !h.done); }); }
    if (this.dir.pick(race, wait) === 'after') this.finish(race);
  }
  finish(race) { // the result, as the server sends it
    const home = race.horses.filter(h => h.done).sort((a, b) => a.done - b.done), key = home.length; if (this.boardAt === key) return; this.boardAt = key; const G = this.$, first = home[0].done;
    G.board.innerHTML = `<h2>Result 賽果</h2>` + home.slice(0, 10).map((h, k) => { const i = race.horses.indexOf(h), q = this.riders.find(z => z.index === i); return `<div class="${q ? 'rider' : ''}" data-k="${Math.min(k, 4)}" style="${q ? `--c:${RIDER_COLOURS[q.colour]}` : ''}"><b>${k + 1}</b>${silks(i)}<strong>${esc(q ? q.name : EN.horses[i])}</strong><small>${ZH.horses[i]}</small><span>${k ? '+' + (h.done - first).toFixed(2) : clock(first)}</span></div>`; }).join('');
  }
  // The waiting room: the code, large enough to scan from the sofa, and who has joined. qr: an SVG of the address.
  wait({ course, time, code, address, qr, people, host }) {
    const c = COURSES[course]; if (this.c !== c || this.world?.time !== time || !this.dir) this.open({ course, time, riders: [], race: { no: 1, of: 1 } }); this.waiting = true; this.root.dataset.mode = 'wait'; this.shown = '';
    this.$.wait.classList.add('on'); this.$.wait.innerHTML = `<div class="join"><h1>Join the race</h1><p class="zh">掃描加入賽事</p><div class="qr">${qr}</div><p>Scan with your phone, or open</p><p class="address">${esc(address)}</p><p class="code">${esc(code)}</p></div>
      <div class="field"><h2>${ARCH[c.place][0]} ${ARCH[c.place][1]}</h2><p>${c.len} m · ${time === 'night' ? 'Night 夜間' : 'Day 日間'}</p><ul>${Array.from({ length: 4 }, (_, k) => people[k] ? `<li style="--c:${RIDER_COLOURS[people[k].colour]}">${esc(people[k].name)}<span>${people[k].ready ? 'Ready 準備好' : 'Getting ready'}</span></li>` : '<li class="open">Room for one more</li>').join('')}</ul><p class="soft">${esc(host)} starts the race.</p></div>`;
  }
  idle(t, dt) { const w = this.world, r = this.r, cam = this.cams[0]; if (!w || !this.w) return; this.gate.root.visible = false; cam.near = 0.1; w.hero(cam, t, [4, 3, 2, 7, 0, 1, 8, 5, 6, 9], dt, this.w / this.h); r.info.reset(); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.render(w.scene, cam); }
}
