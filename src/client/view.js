// The 3D picture and everything drawn over it: course strip, place, radar, friends, name tags, horse's bubble, bars,
// the streaks of a burning Heart, the photo finish and the podium.
import * as THREE from 'three';
import { COURSES } from '../shared/race.js';
import { World, Horse, SILKS, NOSE, at } from './scene.js';
import { makeStrip } from './maps.js';
import { T, mood } from './text.js';

export const RIDER_COLOURS = ['#e2483d', '#2f7fe0', '#1f9e78', '#c2458a'];
export const BOT_COLOURS = ['#6a4bd1', '#d9822b', '#5c6b73', '#8a5a3c', '#b9a21a', '#2b1f3f', '#0f8b9d', '#7a8f2a', '#9a3b6a'];
const BLOCK = [1.8, 1.2, 0.8], PLACE_S = [0, -2.4, 2.4]; // podium: heights of 1st, 2nd, 3rd, and where each stands
export const RISE = [5.2, 2.8, 0.4], PODIUM_TIME = 12;
const $ = id => document.getElementById(id), el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
export const burning = (course, h) => !h.done && course.len - h.s <= course.sprint && h.effort === 3 && h.heart > 0 ? h.kick : 0;

export class View {
  constructor(onBroken) { // onBroken(true) when 3D cannot be had, onBroken(false) if it comes back
    const cv = $('cv');
    this.ratio = Math.min(window.devicePixelRatio || 1, 2); this.slow = 0; this.info = { calls: 0, triangles: 0 }; this.snap = true; this.still = null; this.dead = false; this.signs = null;
    try {
      this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    } catch { this.dead = true; onBroken(true); return; }
    let lost = 0;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; lost = setTimeout(() => onBroken(true), 4000); });
    cv.addEventListener('webglcontextrestored', () => { clearTimeout(lost); this.dead = false; const key = this.key; this.world?.dispose(); this.world = null; this.key = null; this.setCourse(key || 'classic'); this.size(); onBroken(false); });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = false;
    this.cam = new THREE.PerspectiveCamera(52, 1, 0.1, 2200);
    this.dots = Array.from({ length: 10 }, () => $('radar').appendChild(el('i'))); this.tags = []; this.rows = []; this.riders = [];
    this.setCourse('classic');
    new ResizeObserver(() => this.size()).observe($('stage')); this.size();
  }
  setCourse(key) {
    if (this.dead || this.key === key) return;
    this.endPodium(); this.world?.dispose();
    this.key = key; this.course = COURSES[key]; this.world = new World(this.r, 'arcade', this.course);
    if (this.signs) this.world.setSigns(...this.signs);
  }
  relabel() { this.signs = [T.signSprint, T.signFinish]; $('cv').setAttribute('aria-label', T.canvas); this.world?.setSigns(...this.signs); }
  size() {
    if (this.dead) return;
    const b = $('stage').getBoundingClientRect(); this.w = b.width; this.h = b.height; if (!b.width || !b.height) return;
    this.r.setPixelRatio(this.ratio); this.r.setSize(b.width, b.height, false);
    if (this.still) this.drawStill(this.still.course, this.still.race, this.still.me);
  }
  // A new race: set colours and the friends strip. riders = [{index, name, colour}] for the other people.
  begin(course, riders, mine) {
    this.setCourse(course); this.snap = true; this.still = null; if (this.dead) return;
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
  paint(scene = this.world.scene) { this.r.info.reset(); this.r.render(scene, this.cam); this.info = { calls: this.r.info.render.calls, triangles: this.r.info.render.triangles }; }
  render(race, me, dt) {
    const w = this.world, c = this.cam, k = burning(this.course, me);
    c.aspect = this.w / this.h; w.finishArch.visible = true; w.update(race, dt, k ? { i: me.i, k } : null); w.light(me, false); w.aim(c, me, dt, this.snap, 11 * k); w.clear(c, race, me);
    this.paint(); this.snap = false;
  }
  drawStill(course, race, me) {
    this.setCourse(course); if (this.dead) return;
    this.endPodium(); this.still = { course, race, me }; this.snap = true; this.cam.userData = {}; this.world.horses.forEach(h => { h.root.visible = true; }); this.render(race, me, 0.016);
  }
  draw(race, me, dt) {
    if (this.dead) return;
    this.still = null; this.render(race, me, dt); this.hud(race, me); this.nameTags(race);
    // lower the picture quality if frames are slow, as the prototype does
    this.slow = this.slow * 0.95 + Math.min(dt, 0.1) * 0.05;
    if (this.slow > 0.03 && this.ratio > 0.8) { this.ratio = Math.max(0.75, this.ratio * 0.8); this.slow = 0.016; this.size(); }
    else if (this.slow > 0.045 && this.r.shadowMap.enabled && this.ratio <= 0.8) { this.world.sun.castShadow = false; this.r.shadowMap.enabled = false; this.world.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); this.slow = 0.016; }
  }
  hud(race, me) {
    const c = this.course, k = burning(c, me), hb = $('hb');
    $('rank').textContent = T.ord(me.rank); $('left').textContent = T.toGo(c.len - me.s); $('bubble').textContent = mood(me, c);
    $('sb').style.width = 100 * me.stamina / me.max + '%'; hb.style.width = Math.max(0, me.heart) + '%';
    const bar = $('heartbar'); bar.classList.toggle('happy', !!me.happy && !me.done); bar.classList.toggle('near', !!me.near && !me.happy && !me.done); bar.classList.toggle('burn', !!k);
    $('streaks').style.opacity = k ? Math.min(1, 0.25 + 0.75 * k) : 0;
    race.horses.forEach((h, i) => { this.dots[i].style.transform = `translate(${6 + h.x * 2.1}px,${66 - Math.max(-24, Math.min(24, h.s - me.s)) * 2.5}px)`; });
    this.riders.forEach((f, q) => { const h = race.horses[f.index]; this.rows[q].place.textContent = T.ord(h.rank); this.rows[q].bar.style.width = 100 * h.stamina / h.max + '%'; });
    this.strip.set([...this.riders.map(f => ({ s: race.horses[f.index].s, colour: RIDER_COLOURS[f.colour] })), { s: me.s, colour: RIDER_COLOURS[this.mine.colour], me: true }]);
  }
  project(p) { p.project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, ok: p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05 }; }
  nameTags(race) { // above each friend's horse, moved up so that no tag hides another or sits under the speech bubble
    const v = this.v ||= new THREE.Vector3(), b = $('bubble'), shown = [];
    const taken = [{ x: this.w / 2, w: b.offsetWidth, top: b.offsetTop, h: b.offsetHeight }];
    this.riders.forEach((f, k) => {
      const h = race.horses[f.index], tag = this.tags[k]; at(this.course, h.s, h.x, 2.9, v); const near = v.distanceTo(this.cam.position), p = this.project(v);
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

  // ---- photo finish: the line from the side. horses: [{x, s (of the point the rules measure), ph}] in gate order. ----
  photo(horses, near) { // near: how far out from the rail the two horses in question are
    if (this.dead) return;
    const w = this.world, c = this.cam, len = this.course.len, out = 3.4, depth = out + near; this.still = null;
    w.finishArch.visible = false; c.aspect = this.w / this.h; // 3.6 m to each side of the line, as far as a lens can give it
    c.fov = Math.max(16, Math.min(70, 2 * Math.atan(3.6 / depth / c.aspect) * 180 / Math.PI)); c.updateProjectionMatrix();
    at(this.course, len, -out, 2.9, c.position); c.lookAt(at(this.course, len, near, c.aspect > 1 ? 1.9 : 1.1)); // a wide screen leaves room for the words above the horses
    horses.forEach((h, i) => { const m = w.horses[i]; m.pose({ ...h, v: 17.5, vx: 0, effort: 3, done: 0, burst: 0 }, 0.3, this.course); m.root.visible = Math.abs(h.s - len) < 40; });
    w.focus(at(this.course, len - 2, near, 0), 24); w.cheer(performance.now() / 1000, 1); this.paint();
  }

  // ---- podium: three blocks beside the finish line. riders: [{colour}] for 1st, 2nd and 3rd. ----
  startPodium(riders) {
    if (this.dead) return;
    this.endPodium(); this.still = null;
    const w = this.world, c = this.course, s = c.len - 14, g = new THREE.Group(), angle = Math.atan2(at(c, s, 1).x - at(c, s, 0).x, at(c, s, 1).z - at(c, s, 0).z);
    w.horses.forEach(h => { h.root.visible = false; }); w.finishArch.visible = true;
    const mat = (colour, extra = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6, ...extra });
    const hm = mat('#ffffff', { vertexColors: true, roughness: 0.5 });
    const numeral = n => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#fff8ec'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#2b1f3f'; x.font = '400 96px "Titan One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 70); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return mat('#ffffff', { map: t }); };
    const horses = riders.map((r, k) => {
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, BLOCK[k], 3.4), mat(['#ffc93c', '#d5dbe3', '#d39a6a'][k])); block.position.copy(at(c, s + PLACE_S[k], -11, BLOCK[k] / 2)); block.rotation.y = angle; block.castShadow = block.receiveShadow = true; g.add(block);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), numeral(k + 1)); face.position.copy(at(c, s + PLACE_S[k], -11 + 1.72, BLOCK[k] / 2)); face.rotation.y = angle; g.add(face);
      const horse = new Horse('arcade', [1, 8, 4][k], hm, [r.colour, '#ffffff', r.colour]); g.add(horse.root); return horse;
    });
    const n = 220, confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.24), mat('#ffffff', { side: THREE.DoubleSide }), n), tints = ['#e2483d', '#2f7fe0', '#ffd23f', '#1f9e78', '#ef6fae', '#ff8a2a'];
    for (let i = 0; i < n; i++) confetti.setColorAt(i, new THREE.Color(tints[i % 6]));
    confetti.frustumCulled = false; confetti.visible = false; g.add(confetti); w.scene.add(g);
    this.pod = { g, horses, confetti, s, angle, t: 0, bits: Array.from({ length: n }, () => ({ ds: Math.random() * 9 - 4.5, x: -12.5 + Math.random() * 4, y: Math.random() * 9, v: 1 + Math.random() * 1.3 })) };
    this.drawPodium(0);
  }
  drawPodium(t) { // t: seconds since the podium began. Returns where to write each name.
    const p = this.pod; if (this.dead || !p) return null;
    const c = this.course, cam = this.cam, o = this.o ||= new THREE.Object3D(), dt = Math.max(0, t - p.t); p.t = t;
    cam.aspect = this.w / this.h; const tall = cam.aspect < 1; cam.fov = tall ? 62 : 42;
    const dist = Math.max(12.5, 4.6 / (Math.tan(cam.fov * Math.PI / 360) * cam.aspect));
    at(c, p.s, -11 + dist, tall ? 5 : 4.2, cam.position); cam.lookAt(at(c, p.s, -11, tall ? 0.4 : 1.3)); cam.updateProjectionMatrix();
    const spots = p.horses.map((h, k) => {
      const u = Math.max(0, Math.min(1, (t - RISE[k]) / 1.8)), walking = u > 0 && u < 1, y = BLOCK[k] * Math.min(1, u * 1.6);
      h.pose({ ph: walking ? t * 1.6 : 0.3, v: walking ? 6 : 0.6, vx: 0, effort: 0, done: 0, burst: 0 }, dt || 0.016, null);
      at(c, p.s + PLACE_S[k], -11 - 7 * (1 - u), y, h.root.position); h.root.rotation.set(0, p.angle + 0.5, 0); h.root.visible = u > 0;
      const q = this.project(at(c, p.s + PLACE_S[k], -11, BLOCK[k] + 2.75)); return { ...q, up: u };
    });
    p.confetti.visible = t > RISE[0] + 1.8;
    if (p.confetti.visible) { p.bits.forEach((b, i) => { const fall = (t - RISE[0] - 1.8) * b.v, y = ((b.y - fall) % 9 + 9) % 9; o.position.copy(at(c, p.s + b.ds + Math.sin(t * 2 + i) * 0.2, b.x, y)); o.rotation.set(t * 3 + i, t * 2 + i * 0.7, i); o.scale.setScalar(1); o.updateMatrix(); p.confetti.setMatrixAt(i, o.matrix); }); p.confetti.instanceMatrix.needsUpdate = true; }
    this.world.focus(at(c, p.s, -10, 0), 14); this.world.cheer(t, t > RISE[0] + 1.8 ? 1 : 0.3); this.paint();
    return spots;
  }
  endPodium() {
    const p = this.pod; if (!p) return; this.pod = null; this.world.scene.remove(p.g);
    p.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); }); p.confetti.dispose();
  }
}
export { NOSE };
