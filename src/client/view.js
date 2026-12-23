// The 3D picture and everything drawn over it: course strip, place, radar, friends, name tags, horse's bubble, bars,
// the streaks of a burning Heart, the replay, the photo and the podium.
import * as THREE from 'three';
import { COURSES } from '../shared/race.js';
import { usualTime } from '../shared/cup.js';
import { World, Horse, SILKS, at } from './scene.js';
import { makeStrip } from './maps.js';
import { T } from './text.js';

export const RIDER_COLOURS = ['#e2483d', '#2f7fe0', '#1f9e78', '#c2458a'];
export const BOT_COLOURS = ['#6a4bd1', '#d9822b', '#5c6b73', '#8a5a3c', '#b9a21a', '#2b1f3f', '#0f8b9d', '#7a8f2a', '#9a3b6a'];
const BLOCK = [1.8, 1.2, 0.8], PLACE_S = [0, -2.4, 2.4], PX = 5; // on the course, in front of the hedge. PX: metres out from the rail // podium: heights of 1st, 2nd, 3rd, and where each stands
const LINGER = 90, HERO_FPS = 30; // the moving picture behind a menu stops after this many seconds, to spare the battery
export const RISE = [5.2, 2.8, 0.4], PODIUM_TIME = 12;
const SCREEN_FROM = 400, SCREEN_EVERY = 0.125; // the big screen is drawn over the last 400 m, about 8 times a second
const $ = id => document.getElementById(id), el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
export const burning = (course, h) => !h.done && course.len - h.s <= course.sprint && h.effort === 3 && h.heart > 0 ? h.kick : 0;

export class View {
  constructor(onBroken) { // onBroken(true) when 3D cannot be had, onBroken(false) if it comes back
    const cv = $('cv');
    this.ratio = Math.min(window.devicePixelRatio || 1, 2); this.slow = 0; this.names = []; this.screenAt = 0; this.final = false; this.shot = null; this.info = { calls: 0, triangles: 0 }; this.peak = { calls: 0, triangles: 0 }; this.snap = true; this.still = null; this.dead = false; this.signs = null; this.past = null; this.heroT = 0; this.heavy = false;
    try {
      this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    } catch { this.dead = true; onBroken(true); return; }
    let lost = 0;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; lost = setTimeout(() => onBroken(true), 4000); });
    cv.addEventListener('webglcontextrestored', () => { clearTimeout(lost); this.dead = false; const { key, time, final, still } = this; this.world?.dispose(); this.world = null; this.key = null; this.r.reflections = null; this.setCourse(key || 'valley1200', { time, final }); this.still = still; this.size(); onBroken(false); this.prepare(); });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = false;
    this.cam = new THREE.PerspectiveCamera(52, 1, 0.1, 2200);
    this.dots = Array.from({ length: 10 }, () => $('radar').appendChild(el('i'))); this.tags = []; this.rows = []; this.riders = [];
    // lettering is drawn into the scene's textures, so the first course is built once the letters are here, or after two seconds without them. The menu itself does not wait.
    const letters = Promise.all(['40px "Titan One"', '800 40px Nunito'].map(f => document.fonts.load(f)).concat(document.fonts.load('40px "Happy Valley TC"', '跑馬地沙田盃決賽衝刺')));
    const ready = () => { if (this.lettered) return; this.lettered = true; if (this.wanted) this.hero(...this.wanted); }; setTimeout(ready, 2000); letters.then(() => { const late = this.lettered; ready(); if (late) this.rebuild(); }, ready);
    new ResizeObserver(() => this.size()).observe($('stage')); new ResizeObserver(() => { this.redraw(); }).observe($('panel')); this.size();
  }
  setCourse(key, { time = usualTime(key), final = false } = {}) { // one world at a time
    this.wanted = null;
    if (this.dead || (this.key === key && this.time === time && this.final === final)) return;
    this.endPodium(); this.past?.dispose(); this.past = this.world; this.still = null; // the old picture's course is gone: a resize must not bring it back
    this.key = key; this.time = time; this.final = final; this.course = COURSES[key]; this.world = new World(this.r, this.course, { time, final, words: { sprint: T.signSprint } }); // the old world is let go once the new one is ready: they share most of their shaders
  }
  // ---- nothing may be prepared for the first time in mid-race: on a phone that is a freeze of up to a second. ----
  // While a menu is up, compile every shader the race, the big screen, the replay and the photo will need, without blocking the page.
  async prepare() {
    const w = this.world, r = this.r; if (this.dead || !w || w.ready) return; w.ready = 'soon';
    try {
      const race = this.stage(w); w.aim(this.cam, race.horses[0], 0.016, true); if (!r.extensions.has('KHR_parallel_shader_compile')) throw 0; // this browser cannot compile in the background: warm() does it all at once, still behind the menu
      await r.compileAsync(w.scene, this.cam); if (this.world !== w || this.dead) return;
      r.setRenderTarget(w.rt); const forScreen = r.compileAsync(w.scene, this.cam); r.setRenderTarget(null); await forScreen; // drawn to a texture, the same material needs another shader
    } catch { await new Promise(done => setTimeout(done, 300)); }
    if (this.world === w && !this.dead) this.warm();
  }
  stage(w) { const horses = w.horses.map((_, i) => ({ i, s: this.course.len - 40 - i * 2, x: 2 + i, v: 17, vx: 0, ph: i * 0.1, effort: 3, burst: 0, done: 0 })); return { t: 60, horses, order: horses }; }
  // Then draw all of it once, into a corner a few dots wide, so that every texture and buffer is on the graphics chip as well. Called at the latest when the field is read out.
  warm() {
    const w = this.world, r = this.r; if (this.dead || !w || w.ready === 'yes') return; w.ready = 'yes';
    const race = this.stage(w), was = []; w.scene.traverse(o => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    r.setScissorTest(true); r.setScissor(0, 0, 2, 2);
    w.update(race, 0.016, { i: 0, k: 1 }); w.light(race.horses[0], true); w.aim(this.cam, race.horses[0], 0.016, true); r.render(w.scene, this.cam); w.drawScreen(race, this.names.length ? this.names : T.horses);
    for (const [o, visible, culled] of was) { o.visible = visible; o.frustumCulled = culled; }
    r.setViewport(0, 0, 8, 6); w.photo({ w: 8, h: 6 }, { order: race.horses.map(h => ({ i: h.i, time: 60 + h.i * 0.1 })), photo: { first: 0, second: 1, time: 60 }, horses: race.horses, title: ['', ''] });
    r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); this.past?.dispose(); this.past = null; this.snap = true; this.cam.userData = {}; this.redraw();
  }
  redraw() { if (this.still) this.drawHero(0); }
  rebuild() { if (this.dead || this.pod || !this.world) return; const { key, time, final, still } = this; this.key = null; this.setCourse(key, { time, final }); this.still = still; this.redraw(); this.prepare(); }
  relabel() { $('cv').setAttribute('aria-label', T.canvas); this.world?.setWords({ sprint: T.signSprint }); }
  size() {
    if (this.dead) return;
    const b = $('stage').getBoundingClientRect(); this.w = b.width; this.h = b.height; if (!b.width || !b.height) return;
    this.r.setPixelRatio(this.ratio); this.r.setSize(b.width, b.height, false);
    if (this.still) this.redraw();
    else if (this.shot) this.onShot?.();
  }
  // A new race: set colours and the friends strip. riders = [{index, name, colour}] for the other people.
  begin(course, riders, mine, { time, final = false, names = [] } = {}) {
    this.setCourse(course, { time, final }); this.snap = true; this.still = null; this.shot = null; this.names = names; if (this.dead) return;
    this.lighten(); this.warm();
    this.cam.userData = {}; this.riders = riders; this.mine = mine;
    this.world.horses.forEach(h => { h.root.visible = true; });
    this.dots.forEach((d, i) => { const f = riders.find(q => q.index === i), own = i === mine.index; d.className = own ? 'me' : f ? 'friend' : ''; d.style.background = own ? RIDER_COLOURS[mine.colour] : f ? RIDER_COLOURS[f.colour] : SILKS[i][0]; });
    $('tags').replaceChildren(); $('friends').replaceChildren(); this.strip = makeStrip($('strip'), this.course);
    this.tags = riders.map(f => { const b = $('tags').appendChild(el('b')); b.textContent = f.name; b.style.background = RIDER_COLOURS[f.colour]; return b; });
    this.rows = riders.map(f => {
      const li = $('friends').appendChild(el('li')), top = li.appendChild(el('div')), name = top.appendChild(el('span')), place = top.appendChild(el('span')), bar = li.appendChild(el('u')).appendChild(el('s'));
      li.style.borderLeftColor = RIDER_COLOURS[f.colour]; name.textContent = f.name; return { place, bar };
    });
  }
  paint(scene = this.world.scene, cam = this.cam) { this.r.render(scene, cam); this.count(); }
  // What the frame cost, every pass counted (shadows and the big screen too), and the dearest frame since the tests last asked.
  count() { const { calls, triangles } = this.r.info.render; this.info = { calls, triangles }; this.peak = { calls: Math.max(this.peak.calls, calls), triangles: Math.max(this.peak.triangles, triangles) }; }
  screen(race) { // the big screen shows this race; counted in the same frame as the picture
    const lead = race.order[0], now = performance.now() / 1000;
    if (this.course.len - lead.s > SCREEN_FROM || now - this.screenAt < SCREEN_EVERY) return;
    this.screenAt = now; this.world.drawScreen(race, this.names);
  }
  render(race, me, dt, live) {
    const w = this.world, c = this.cam, k = burning(this.course, me);
    this.r.info.reset(); c.aspect = this.w / this.h; w.update(race, dt, k ? { i: me.i, k } : null); w.light(me, false); w.aim(c, me, dt, this.snap, 11 * k); w.clear(c, race, me);
    if (live) this.screen(race);
    this.paint(); this.snap = false;
  }
  // ---- behind the menus: the field in slow motion, framed in the part of the screen that the panel leaves free. order: horse numbers, the leader first. ----
  hero(course, order, { time, final = false } = {}) {
    this.wanted = [course, order, { time, final }]; if (!this.lettered) return;
    this.setCourse(course, { time, final }); if (this.dead) return; this.endPodium(); this.shot = null; this.lighten();
    this.still = { course, time, order: [...order, ...[4, 3, 2, 7, 0, 1, 8, 5, 6, 9].filter(i => !order.includes(i))], final }; this.heroFor = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : LINGER; this.heroSlow = 0; this.drawHero(0); this.prepare();
  }
  moveHero(dt) { // called every frame while a menu is up
    if (this.dead || !this.still || this.heroFor <= 0) return;
    this.heroDue = (this.heroDue || 0) + dt; if (this.heroDue < 0.9 / HERO_FPS) return;
    const step = this.heroDue; this.heroDue = 0; this.heroFor -= step; if (this.world.ready === 'yes' && !this.heroAlways) { this.heroSlow = step > 0.1 ? this.heroSlow + 1 : Math.max(0, this.heroSlow - 0.3); if (this.heroSlow > 12) this.heroFor = 0; } // too much for this phone: keep the picture still
    this.drawHero(Math.min(step, 0.1));
  }
  drawHero(dt) {
    const q = this.still, p = $('panel'), r = this.r; if (this.dead || !q || !this.w) return;
    const above = p.offsetHeight && p.offsetWidth > this.w * 0.85 ? p.offsetTop : this.h, high = above < 90 ? this.h : Math.min(this.h, above + 26); // 26: under the panel's round corners
    r.info.reset(); this.heroT += dt; this.world.hero(this.cam, this.heroT, q.order, dt, this.w / high);
    r.setViewport(0, this.h - high, this.w, high); r.setScissor(0, this.h - high, this.w, high); r.setScissorTest(true); this.paint(); r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); this.snap = true; this.cam.userData = {};
  }
  // A phone that struggled in the last race does without shadows from now on. Changing that needs new shaders, so it never happens in mid-race.
  lighten() { if (!this.heavy || !this.r.shadowMap.enabled) return; this.world.sun.castShadow = false; this.r.shadowMap.enabled = false; this.world.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); this.world.ready = null; }
  draw(race, me, dt, photo) { // photo: the places of horses waiting for one, as { horse index: true }
    if (this.dead) return;
    this.still = null; this.shot = null; this.render(race, me, dt, true); this.hud(race, me, photo); this.nameTags(race);
    // lower the picture quality if frames are slow, as the prototype does
    this.slow = this.slow * 0.95 + Math.min(dt, 0.1) * 0.05;
    // (0.038: a phone in low power mode draws 30 frames a second on purpose, and that is not a struggle)
    if (this.slow > 0.038 && this.ratio > 0.8) { this.ratio = Math.max(0.75, this.ratio * 0.8); this.slow = 0.016; this.size(); }
    else if (this.slow > 0.045 && this.ratio <= 0.8) this.heavy = true;
  }
  hud(race, me, photo) {
    const c = this.course, k = burning(c, me), hb = $('hb'), place = h => photo?.[h.i] ? T.photo : T.ord(h.rank);
    $('rank').textContent = place(me); $('left').textContent = T.toGo(c.len - me.s);
    $('sb').style.width = 100 * me.stamina / me.max + '%'; hb.style.width = Math.max(0, me.heart) + '%';
    const bar = $('heartbar'); bar.classList.toggle('happy', !!me.happy && !me.done); bar.classList.toggle('near', !!me.near && !me.happy && !me.done); bar.classList.toggle('burn', !!k);
    $('streaks').style.opacity = k ? Math.min(1, 0.25 + 0.75 * k) : 0;
    // the rail is on the rider's right, so it is on the right of the radar too
    race.horses.forEach((h, i) => { this.dots[i].style.transform = `translate(${36 - h.x * 2.2}px,${66 - Math.max(-24, Math.min(24, h.s - me.s)) * 2.5}px)`; });
    this.riders.forEach((f, q) => { const h = race.horses[f.index]; this.rows[q].place.textContent = place(h); this.rows[q].bar.style.width = 100 * h.stamina / h.max + '%'; });
    this.strip.set([...this.riders.map(f => ({ s: race.horses[f.index].s, colour: RIDER_COLOURS[f.colour] })), { s: me.s, colour: RIDER_COLOURS[this.mine.colour], me: true }]);
  }
  // How many pixels the rail is to the right of a horse, for the tests.
  railGap(h) { return this.project(at(h.s + 3, 0, 1)).x - this.project(at(h.s + 3, h.x, 1)).x; }
  project(p) { p.project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, ok: p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05 }; }
  nameTags(race) { // above each friend's horse, moved up so that no tag hides another or sits under the speech bubble
    const v = this.v ||= new THREE.Vector3(), b = $('bubble'), shown = [];
    const taken = [{ x: this.w / 2, w: b.offsetWidth, top: b.offsetTop, h: b.offsetHeight }];
    this.riders.forEach((f, k) => {
      const h = race.horses[f.index], tag = this.tags[k]; at(h.s, h.x, 2.9, v); const near = v.distanceTo(this.cam.position), p = this.project(v);
      const show = p.ok && near > 4.3 && near < 140;
      tag.style.display = show ? '' : 'none';
      if (show) shown.push({ tag, x: p.x, y: Math.max(24, p.y) });
    });
    for (const t of shown.sort((p, q) => q.y - p.y)) { // lowest first
      const w = t.tag.offsetWidth, ht = t.tag.offsetHeight; let bottom = t.y, hit;
      const over = () => taken.find(r => Math.abs(r.x - t.x) < (r.w + w) / 2 + 2 && bottom > r.top - 1 && bottom - ht < r.top + r.h + 1);
      while ((hit = over())) bottom = hit.top - 2;
      if (bottom - ht < 0) { bottom = t.y; while ((hit = over())) bottom = hit.top + hit.h + ht + 2; } // no room above
      taken.push({ x: t.x, w, top: bottom - ht, h: ht });
      t.tag.style.left = t.x + 'px'; t.tag.style.top = bottom + 'px';
    }
  }

  // ---- the replay, from the stands. horses: every horse at this moment of the race, in gate order. ----
  replay(horses, t, first, dt) {
    if (this.dead) return;
    const w = this.world, c = this.cam, len = this.course.len, race = { t, horses, order: horses.slice().sort((a, b) => b.s - a.s) }, f = horses[first];
    this.still = null; this.r.info.reset(); c.aspect = this.w / this.h; w.update(race, dt, null); w.poseAt(horses, dt); w.light({ s: Math.min(len, f.s) - 4, x: 5 }, true); this.screen(race); w.beside(c, f.s); this.paint();
  }
  // ---- the photo, in a frame. Returns where it is on the stage and where the line stands, from 0 to 1 across it. ----
  photo(shot) {
    if (this.dead) return null;
    this.shot = shot; const r = this.r, w = this.w, h = this.h, fr = 14, tall = h > w;
    const box = tall ? { x: fr, y: Math.max(fr, Math.round((h - w * 0.86) / 2)), w: w - 2 * fr, h: Math.round(Math.min(h - 2 * fr, w * 0.86)) } : { x: fr, y: fr, w: w - 2 * fr, h: h - 2 * fr - 52 }; // the words go underneath, clear of the horses
    r.info.reset(); r.setClearColor('#3a5f9c'); r.setScissorTest(false); r.setViewport(0, 0, w, h); r.clear();
    r.setViewport(box.x, h - box.y - box.h, box.w, box.h); r.setScissor(box.x, h - box.y - box.h, box.w, box.h); r.setScissorTest(true);
    const out = this.world.photo(box, { ...shot, metres: tall ? 6.6 : 9.4 });
    this.count();
    r.setScissorTest(false); r.setViewport(0, 0, w, h); r.setClearColor('#000000');
    return { box, line: out.line, list: out.list };
  }

  crest(cv) { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); this.world.crest(x, cv.width / 2, cv.height / 2, cv.width * 0.46); }

  // ---- podium: three blocks beside the finish line. riders: [{colour}] for 1st, 2nd and 3rd. ----
  startPodium(riders) {
    if (this.dead) return;
    this.endPodium(); this.still = null; this.shot = null;
    const w = this.world, c = this.course, s = c.len - 14, g = new THREE.Group(), angle = Math.atan2(at(s, 1).x - at(s, 0).x, at(s, 1).z - at(s, 0).z);
    w.horses.forEach(h => { h.root.visible = false; }); w.screen.visible = false; // nothing is drawn on the big screen here
    const mat = (colour, extra = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6, ...extra });
    const hm = mat('#ffffff', { vertexColors: true, roughness: 0.5 });
    const numeral = n => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#fff8ec'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#2b1f3f'; x.font = '400 96px "Titan One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 70); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return mat('#ffffff', { map: t }); };
    const horses = riders.map((r, k) => {
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, BLOCK[k], 3.4), mat(['#ffc93c', '#d5dbe3', '#d39a6a'][k])); block.position.copy(at(s + PLACE_S[k], PX, BLOCK[k] / 2)); block.rotation.y = angle; block.castShadow = block.receiveShadow = true; g.add(block);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), numeral(k + 1)); face.position.copy(at(s + PLACE_S[k], PX + 1.72, BLOCK[k] / 2)); face.rotation.y = angle; g.add(face);
      const horse = new Horse('arcade', [1, 8, 4][k], hm, [r.colour, '#ffffff']); g.add(horse.root); return horse;
    });
    const n = 220, confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.24), mat('#ffffff', { side: THREE.DoubleSide }), n), tints = ['#e2483d', '#2f7fe0', '#ffd23f', '#1f9e78', '#ef6fae', '#ff8a2a'];
    for (let i = 0; i < n; i++) confetti.setColorAt(i, new THREE.Color(tints[i % 6]));
    confetti.frustumCulled = false; confetti.visible = false; g.add(confetti); w.scene.add(g);
    this.pod = { g, horses, confetti, s, angle, t: 0, bits: Array.from({ length: n }, () => ({ ds: Math.random() * 9 - 4.5, x: PX - 1.5 + Math.random() * 4, y: Math.random() * 9, v: 1 + Math.random() * 1.3 })) };
    this.drawPodium(0);
  }
  drawPodium(t) { // t: seconds since the podium began. Returns where to write each name.
    const p = this.pod; if (this.dead || !p) return null;
    const c = this.course, cam = this.cam, o = this.o ||= new THREE.Object3D(), dt = Math.max(0, t - p.t); p.t = t;
    this.r.info.reset(); cam.aspect = this.w / this.h; const tall = cam.aspect < 1; cam.fov = tall ? 62 : 42;
    const dist = Math.max(12.5, 4.6 / (Math.tan(cam.fov * Math.PI / 360) * cam.aspect));
    at(p.s, PX + dist, tall ? 5 : 4.2, cam.position); cam.lookAt(at(p.s, PX, tall ? 0.4 : 1.3)); cam.updateProjectionMatrix();
    const spots = p.horses.map((h, k) => {
      const u = Math.max(0, Math.min(1, (t - RISE[k]) / 1.8)), walking = u > 0 && u < 1, y = BLOCK[k] * Math.min(1, u * 1.6);
      // Each comes up from behind its own block, through nobody else.
      h.pose({ s: p.s, x: 0, ph: walking ? t * 1.6 : 0.3, v: walking ? 6 : 0.6, vx: 0, effort: 0, done: 0, burst: 0 }, dt || 0.016);
      at(p.s + PLACE_S[k], PX - 3.5 * (1 - u), y, h.root.position); h.root.rotation.set(0, p.angle + 0.5, 0); h.root.visible = u > 0;
      const q = this.project(at(p.s + PLACE_S[k], PX, BLOCK[k] + 2.75)); return { ...q, up: u };
    });
    p.confetti.visible = t > RISE[0] + 1.8;
    if (p.confetti.visible) { p.bits.forEach((b, i) => { const fall = (t - RISE[0] - 1.8) * b.v, y = ((b.y - fall) % 9 + 9) % 9; o.position.copy(at(p.s + b.ds + Math.sin(t * 2 + i) * 0.2, b.x, y)); o.rotation.set(t * 3 + i, t * 2 + i * 0.7, i); o.scale.setScalar(1); o.updateMatrix(); p.confetti.setMatrixAt(i, o.matrix); }); p.confetti.instanceMatrix.needsUpdate = true; }
    this.world.focus(at(p.s, PX + 1, 0), 14); this.world.cheer(t, t > RISE[0] + 1.8 ? 1 : 0.3); this.paint();
    return spots;
  }
  endPodium() {
    const p = this.pod; if (!p) return; this.pod = null; this.world.scene.remove(p.g); this.world.screen.visible = true;
    p.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); }); p.confetti.dispose();
  }
}
