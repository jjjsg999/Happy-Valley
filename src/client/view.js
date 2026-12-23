// The 3D picture and everything drawn over it: place, radar, friends strip, name tags, horse's bubble, bars.
import * as THREE from 'three';
import { TRACK } from '../shared/race.js';
import { World, SILKS, at } from './scene.js';
import { T, mood } from './text.js';

export const RIDER_COLOURS = ['#e2483d', '#2f7fe0', '#1f9e78', '#c2458a'];
const $ = id => document.getElementById(id), el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };

export class View {
  constructor() {
    const cv = $('cv');
    this.ratio = Math.min(window.devicePixelRatio || 1, 2); this.slow = 0; this.info = { calls: 0, triangles: 0 }; this.snap = true; this.still = null;
    this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = false;
    this.cam = new THREE.PerspectiveCamera(52, 1, 0.1, 2200); this.world = new World(this.r, 'arcade');
    this.dots = Array.from({ length: 10 }, () => $('radar').appendChild(el('i'))); this.tags = []; this.rows = [];
    new ResizeObserver(() => this.size()).observe($('stage')); this.size();
  }
  relabel() { $('cv').setAttribute('aria-label', T.canvas); this.world.setSigns(T.signSprint, T.signFinish); }
  size() {
    const b = $('stage').getBoundingClientRect(); this.w = b.width; this.h = b.height; if (!b.width || !b.height) return;
    this.r.setPixelRatio(this.ratio); this.r.setSize(b.width, b.height, false);
    if (this.still) this.drawStill(this.still.race, this.still.me);
  }
  // A new race: set colours and the friends strip. riders = [{index, name, colour}] for the other people.
  begin(riders, mine) {
    this.snap = true; this.still = null; this.cam.userData = {}; this.riders = riders; this.mine = mine;
    this.world.horses.forEach(h => { h.root.visible = true; });
    this.dots.forEach((d, i) => { const f = riders.find(q => q.index === i), own = i === mine.index; d.className = own ? 'me' : f ? 'friend' : ''; d.style.background = own ? RIDER_COLOURS[mine.colour] : f ? RIDER_COLOURS[f.colour] : SILKS[i][0]; });
    $('tags').replaceChildren(); $('friends').replaceChildren();
    this.tags = riders.map(f => { const b = $('tags').appendChild(el('b')); b.textContent = f.name; b.style.background = RIDER_COLOURS[f.colour]; return b; });
    this.rows = riders.map(f => {
      const li = $('friends').appendChild(el('li')), top = li.appendChild(el('div')), name = top.appendChild(el('span')), place = top.appendChild(el('span')), bar = li.appendChild(el('u')).appendChild(el('s'));
      li.style.borderLeftColor = RIDER_COLOURS[f.colour]; name.textContent = f.name; return { place, bar };
    });
  }
  render(race, me, dt) {
    const w = this.world, c = this.cam; this.r.info.reset();
    c.aspect = this.w / this.h; w.update(race, dt); w.light(me, false); w.aim(c, me, dt, this.snap); w.clear(c, race, me);
    this.r.render(w.scene, c); this.snap = false;
    this.info = { calls: this.r.info.render.calls, triangles: this.r.info.render.triangles };
  }
  drawStill(race, me) { this.still = { race, me }; this.snap = true; this.cam.userData = {}; this.render(race, me, 0.016); }
  draw(race, me, dt) {
    this.still = null; this.render(race, me, dt); this.hud(race, me); this.nameTags(race);
    // lower the picture quality if frames are slow, as the prototype does
    this.slow = this.slow * 0.95 + Math.min(dt, 0.1) * 0.05;
    if (this.slow > 0.03 && this.ratio > 0.8) { this.ratio = Math.max(0.75, this.ratio * 0.8); this.slow = 0.016; this.size(); }
    else if (this.slow > 0.045 && this.r.shadowMap.enabled && this.ratio <= 0.8) { this.world.sun.castShadow = false; this.r.shadowMap.enabled = false; this.world.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); this.slow = 0.016; }
  }
  hud(race, me) {
    $('rank').textContent = T.ord(me.rank); $('left').textContent = T.toGo(me.s); $('bubble').textContent = mood(me);
    $('sb').style.width = 100 * me.stamina / me.max + '%'; $('hb').style.width = Math.max(0, me.heart) + '%';
    race.horses.forEach((h, i) => { this.dots[i].style.transform = `translate(${6 + h.x * 2.1}px,${66 - Math.max(-24, Math.min(24, h.s - me.s)) * 2.5}px)`; });
    this.riders.forEach((f, k) => { const h = race.horses[f.index]; this.rows[k].place.textContent = T.ord(h.rank); this.rows[k].bar.style.width = 100 * h.stamina / h.max + '%'; });
  }
  nameTags(race) { // above each friend's horse, moved up so that no tag hides another or sits under the speech bubble
    const v = this.v ||= new THREE.Vector3(), b = $('bubble'), shown = [];
    const taken = [{ x: this.w / 2, w: b.offsetWidth, top: b.offsetTop, h: b.offsetHeight }];
    this.riders.forEach((f, k) => {
      const h = race.horses[f.index], tag = this.tags[k]; at(h.s, h.x, 2.9, v); const near = v.distanceTo(this.cam.position); v.project(this.cam);
      const show = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && near > 4.3 && near < 140;
      tag.style.display = show ? '' : 'none';
      if (show) shown.push({ tag, x: (v.x + 1) / 2 * this.w, y: Math.max(24, (1 - v.y) / 2 * this.h) });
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
}
