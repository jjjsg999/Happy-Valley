// The podium after a cup: three blocks beside the finish line, a horse on each, and confetti. For phones and the big screen.
import * as THREE from 'three';
import { Horse, at } from './scene.js';
const BLOCK = [1.8, 1.2, 0.8], PLACE_S = [0, -2.4, 2.4], PX = 5; // heights of 1st, 2nd and 3rd, and where each stands. PX: metres out from the rail, on the course, in front of the hedge
export const RISE = [5.2, 2.8, 0.4], PODIUM_TIME = 12; // when each comes up, in seconds, and how long it all takes

export class Podium {
  constructor(world, course, riders) { // riders: [{colour}] for 1st, 2nd and 3rd
    const w = this.world = world, s = course.len - 14, g = new THREE.Group(), angle = Math.atan2(at(s, 1).x - at(s, 0).x, at(s, 1).z - at(s, 0).z);
    w.horses.forEach(h => { h.root.visible = false; }); w.screen.visible = false; // nothing is drawn on the course's own big screen here
    const mat = (colour, extra = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6, ...extra });
    const hm = mat('#ffffff', { vertexColors: true, roughness: 0.5 });
    const numeral = n => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#fff8ec'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#2b1f3f'; x.font = '400 96px "Titan One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 70); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return mat('#ffffff', { map: t }); };
    this.horses = riders.map((r, k) => {
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, BLOCK[k], 3.4), mat(['#ffc93c', '#d5dbe3', '#d39a6a'][k])); block.position.copy(at(s + PLACE_S[k], PX, BLOCK[k] / 2)); block.rotation.y = angle; block.castShadow = block.receiveShadow = true; g.add(block);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), numeral(k + 1)); face.position.copy(at(s + PLACE_S[k], PX + 1.72, BLOCK[k] / 2)); face.rotation.y = angle; g.add(face);
      const horse = new Horse('arcade', [1, 8, 4][k], hm, [r.colour, '#ffffff']); g.add(horse.root); return horse;
    });
    const n = 220, confetti = this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.24), mat('#ffffff', { side: THREE.DoubleSide }), n), tints = ['#e2483d', '#2f7fe0', '#ffd23f', '#1f9e78', '#ef6fae', '#ff8a2a'];
    for (let i = 0; i < n; i++) confetti.setColorAt(i, new THREE.Color(tints[i % 6]));
    confetti.frustumCulled = false; confetti.visible = false; g.add(confetti); w.scene.add(g);
    Object.assign(this, { g, s, angle, t: 0, o: new THREE.Object3D(), v: new THREE.Vector3(), bits: Array.from({ length: n }, () => ({ ds: Math.random() * 9 - 4.5, x: PX - 1.5 + Math.random() * 4, y: Math.random() * 9, v: 1 + Math.random() * 1.3 })) });
  }
  // Poses everything and points the camera; the caller then draws the scene. t: seconds since the podium began. Returns where to write each name, in a picture w by h.
  draw(cam, w, h, t, up = 0) { // up: metres to look higher, for more room above the champion
    const o = this.o, dt = Math.max(0, t - this.t); this.t = t; cam.aspect = w / h; const tall = cam.aspect < 1; cam.fov = tall ? 62 : 42;
    const dist = Math.max(12.5, 4.6 / (Math.tan(cam.fov * Math.PI / 360) * cam.aspect));
    at(this.s, PX + dist, tall ? 5 : 4.2, cam.position); cam.lookAt(at(this.s, PX, (tall ? 0.4 : 1.3) + up)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const spots = this.horses.map((horse, k) => {
      const u = Math.max(0, Math.min(1, (t - RISE[k]) / 1.8)), walking = u > 0 && u < 1, y = BLOCK[k] * Math.min(1, u * 1.6);
      // Each comes up from behind its own block, through nobody else.
      horse.pose({ s: this.s, x: 0, ph: walking ? t * 1.6 : 0.3, v: walking ? 6 : 0.6, vx: 0, effort: 0, done: 0, burst: 0 }, dt || 0.016);
      at(this.s + PLACE_S[k], PX - 3.5 * (1 - u), y, horse.root.position); horse.root.rotation.set(0, this.angle + 0.5, 0); horse.root.visible = u > 0;
      const p = at(this.s + PLACE_S[k], PX, BLOCK[k] + 2.75, this.v).project(cam); return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, up: u };
    });
    const fall0 = t - RISE[0] - 1.8; this.confetti.visible = fall0 > 0;
    if (fall0 > 0) { this.bits.forEach((b, i) => { const y = ((b.y - fall0 * b.v) % 9 + 9) % 9; o.position.copy(at(this.s + b.ds + Math.sin(t * 2 + i) * 0.2, b.x, y)); o.rotation.set(t * 3 + i, t * 2 + i * 0.7, i); o.scale.setScalar(1); o.updateMatrix(); this.confetti.setMatrixAt(i, o.matrix); }); this.confetti.instanceMatrix.needsUpdate = true; }
    this.world.focus(at(this.s, PX + 1, 0), 14); this.world.cheer(t, fall0 > 0 ? 1 : 0.3);
    return spots;
  }
  dispose() {
    this.world.scene.remove(this.g); this.world.screen.visible = true;
    this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); }); this.confetti.dispose();
  }
}
