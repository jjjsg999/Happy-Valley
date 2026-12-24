// What only the big screen shows around the race: the starting gate with its people, and the ambulance and van that follow the field on the inside road.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rail, at, ground } from '../scene.js';
const PITCH = 1.35, FIRST = 1.2, N = 10, GREEN = '#1c5c43', WHITE = '#f1f3f2', CREAM = '#efe6cf'; // PITCH and FIRST: where the rules line the horses up, in metres from the rail

// Coloured blocks and rounded shapes, all in one mesh.
class Kit {
  constructor() { this.list = []; this.c = new THREE.Color(); }
  put(g, c, x, y, z, rx = 0, rz = 0) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); const C = this.c.set(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.list.push(g); return this; }
  box(w, h, d, c, x, y, z, rx, rz) { return this.put(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, rz); }
  wheel(x, y, z, r = 0.42, w = 0.34) { const g = new THREE.CylinderGeometry(r, r, w, 14); g.rotateZ(Math.PI / 2); return this.put(g, '#1d2025', x, y, z).put(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.04, 8).rotateZ(Math.PI / 2), '#c9ced2', x, y, z); }
  person(x, z, shirt, trousers, cap, y = 0) { for (const k of [-0.11, 0.11]) this.box(0.17, 0.82, 0.2, trousers, x + k, y + 0.42, z); return this.put(new THREE.CapsuleGeometry(0.23, 0.36, 3, 8), shirt, x, y + 1.15, z).put(new THREE.SphereGeometry(0.15, 10, 8), '#d9a27c', x, y + 1.62, z).put(new THREE.SphereGeometry(0.175, 10, 6, 0, 7, 0, 1.6), cap, x, y + 1.65, z); }
  geometry() { return mergeGeometries(this.list); }
}
const paint = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
function plate(draw, w, h, W, H, glow) { const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow })); }

export class Gate {
  constructor(world, words) { // words: the name of the course, in English and Chinese
    const night = world.time === 'night', glow = night ? 0.32 : 0.06, K = new Kit(), x0 = FIRST - PITCH / 2, x1 = x0 + PITCH * N, mid = (x0 + x1) / 2, wide = x1 - x0, FRONT = 1.62, BACK = -1.8;
    // here x is metres from the rail and z is metres along the course; the horses stand from -1.3 to 1.4
    for (let i = 0; i <= N; i++) { const x = x0 + i * PITCH; K.box(0.15, 1.35, 3.3, GREEN, x, 1.02, -0.1).box(0.17, 0.12, 3.3, '#2f7a5a', x, 1.74, -0.1); for (const z of [BACK, FRONT]) K.box(0.14, 2.95, 0.12, GREEN, x, 1.48, z); }
    for (const z of [BACK, FRONT]) for (const y of [2.62, 3.4]) K.box(wide + 1.1, 0.11, 0.11, WHITE, mid, y, z); K.box(wide + 1.5, 0.72, 0.12, '#152a86', mid, 3.82, FRONT + 0.02);
    for (let i = 0; i < N; i++) { const x = x0 + (i + 0.5) * PITCH; K.box(0.07, 0.98, 0.07, WHITE, x, 3.0, BACK, 0, i % 2 ? 0.86 : -0.86).box(0.08, 0.08, 3.4, WHITE, x, 3.4, -0.1).box(PITCH - 0.18, 1.2, 0.09, GREEN, x, 1.0, BACK - 0.05); }
    for (const x of [x0 - 0.62, x1 + 0.62]) { for (const z of [BACK, FRONT]) K.box(0.12, 3.6, 0.12, WHITE, x, 2.0, z); for (const y of [0.6, 1.9, 2.75, 3.6]) K.box(0.1, 0.1, 3.4, WHITE, x, y, -0.1); for (const k of [-1, 1]) K.box(0.07, 0.07, 3.5, WHITE, x, 1.25, -0.1, k * 0.36); K.wheel(x, 0.42, -1.15).wheel(x, 0.42, 0.95); }
    K.put(new THREE.SphereGeometry(0.13, 8, 6), '#ff3322', x0 - 0.62, 4.32, FRONT);
    // handlers in blue and yellow, starters in red, and the starter in a dark suit on his steps inside the rail
    for (const [x, z, red] of [[2.6, -3, 0], [5.3, -2.7, 0], [7.9, -3.1, 0], [10.7, -2.8, 0], [15.7, -0.9, 0], [16.6, 0.9, 1], [17.4, -1.6, 0], [-1.5, 0.9, 0], [-1.9, 3.1, 1], [-3.6, 6.3, 1]]) K.person(x, z, red ? '#d8232a' : '#3567c9', red ? '#f3f3ee' : '#f2d445', red ? '#1c1d22' : '#f2c51f');
    { const X = -2.6, Z = 7; for (const a of [-0.55, 0.55]) for (const b of [-0.7, 0.7]) K.box(0.09, 2.7, 0.09, '#2d6b4d', X + a, 1.35, Z + b); K.box(1.3, 0.1, 1.6, '#2d6b4d', X, 1.75, Z); for (const y of [0.45, 0.88, 1.3]) K.box(1.1, 0.08, 0.32, '#2d6b4d', X, y, Z + 0.95 - y * 0.18); for (const b of [-0.7, 0.7]) K.box(1.2, 0.07, 0.07, '#2d6b4d', X, 2.68, Z + b); K.person(X, Z, '#22252e', '#22252e', '#8d8a86', 1.8); }
    const G = this.root = new THREE.Group(), p = at(0, 0); G.position.copy(p); G.rotation.y = rail(0).a; const frame = new THREE.Mesh(K.geometry(), paint()); frame.castShadow = frame.receiveShadow = true; G.add(frame);
    // the front doors, two for each stall: a green panel below, cream bars above
    const half = PITCH / 2 - 0.1, D = new Kit().box(half, 0.62, 0.06, GREEN, half / 2, -0.3, 0).box(half, 0.05, 0.07, CREAM, half / 2, 0.05, 0).box(half, 0.05, 0.07, CREAM, half / 2, 0.52, 0); for (let i = 0; i < 6; i++) D.box(0.035, 0.46, 0.04, CREAM, 0.03 + i * (half - 0.06) / 5, 0.28, 0);
    this.doors = new THREE.InstancedMesh(D.geometry(), paint(), N * 2); this.doors.castShadow = true; this.doors.frustumCulled = false; G.add(this.doors); this.open(0);
    // the banner, the stall numbers and the sign at each end. From in front, stall 1 is on the left, beside the rail.
    const big = plate((x, W, H) => { x.fillStyle = '#152a86'; x.fillRect(0, 0, W, H); world.crest(x, W * 0.3, H / 2, H * 0.42); x.fillStyle = '#ffffff'; x.textBaseline = 'middle'; x.font = `700 ${H * 0.62}px "Happy Valley TC", "PingFang TC", "Noto Sans TC", sans-serif`; x.fillText(words[1], W * 0.36, H * 0.53); const w = x.measureText(words[1]).width; x.font = `400 ${H * 0.56}px "Titan One", sans-serif`; x.fillText(words[0], W * 0.38 + w, H * 0.54); }, wide + 1.5, 0.72, 2048, 98, glow); big.position.set(mid, 3.82, FRONT + 0.09); G.add(big);
    const nums = plate((x, W, H) => { x.fillStyle = '#123c2d'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 104px Nunito, sans-serif'; for (let i = 0; i < N; i++) { x.fillStyle = '#ffffff'; x.fillRect((i + 0.06) * W / N, 4, W / N * 0.88, H - 8); x.fillStyle = '#124a35'; x.fillText(i + 1, (i + 0.5) * W / N, H / 2 + 7); } }, wide, 0.68, 1800, 122, glow); nums.position.set(mid, 3.05, FRONT + 0.09); G.add(nums);
    for (const [x, ry] of [[x0 - 0.7, -Math.PI / 2], [x1 + 0.7, Math.PI / 2]]) { const s = plate((q, W, H) => { q.fillStyle = '#1d3fa5'; q.fillRect(0, 0, W, H); q.strokeStyle = '#ffffff'; q.lineWidth = 8; q.strokeRect(8, 8, W - 16, H - 16); q.fillStyle = '#ffd84a'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '400 78px "Titan One", sans-serif'; q.fillText(words[0], W / 2, 66); q.font = '700 64px "Happy Valley TC", "PingFang TC", "Noto Sans TC", sans-serif'; q.fillText(words[1], W / 2, 142); }, 3.1, 0.64, 960, 198, glow); s.position.set(x, 3.18, -0.1); s.rotation.y = ry; G.add(s); }
    world.scene.add(G);
    // the ambulance and a van, on the road inside the track
    this.cars = [true, false].map(amb => { const V = new Kit(), z = 0; V.box(2.05, 1.75, 3.7, '#f7f8f8', 0, 1.65, z - 0.75).box(2.0, 1.05, 1.5, '#f7f8f8', 0, 1.05, z + 1.75).box(1.9, 0.72, 0.9, '#1b2430', 0, 1.85, z + 1.42, -0.42).box(1.7, 0.4, 0.06, '#1b2430', 0, 0.85, z + 2.52).box(2.07, 0.2, 5.0, '#3a4048', 0, 0.5, z); for (const x of [-0.75, 0.75]) V.box(0.36, 0.2, 0.06, '#fff6cf', x, 1.12, z + 2.52); for (const x of [-0.95, 0.95]) V.wheel(x, 0.36, z - 1.5, 0.36, 0.26).wheel(x, 0.36, z + 1.55, 0.36, 0.26);
      if (amb) { for (let i = 0; i < 9; i++) for (const y of [0, 1]) for (const x of [-1.035, 1.035]) V.box(0.03, 0.26, 0.4, (i + y) % 2 ? '#d9f03a' : '#1f8a4c', x, 1.12 + y * 0.26, z - 2.4 + i * 0.4); V.box(1.9, 0.26, 0.05, '#d9f03a', 0, 1.36, z + 2.53).box(1.5, 0.2, 0.4, '#2f6fe8', 0, 2.62, z + 0.5); } else for (const x of [-1.035, 1.035]) V.box(0.03, 0.6, 2.6, '#1b2430', x, 2.0, z - 0.9);
      const m = new THREE.Mesh(V.geometry(), paint()); m.rotation.order = 'YXZ'; m.castShadow = true; world.scene.add(m); return m; }); this.road = world.course.place === 'valley' ? -12.4 : -20;
  }
  open(k) { const o = new THREE.Object3D(), x0 = FIRST - PITCH / 2; for (let i = 0; i < N; i++) for (const s of [0, 1]) { o.position.set(x0 + i * PITCH + (s ? PITCH - 0.08 : 0.08), 1.08, 1.7); o.rotation.set(0, s ? Math.PI + k * 1.75 : -k * 1.75, 0); o.updateMatrix(); this.doors.setMatrixAt(i * 2 + s, o.matrix); } this.doors.instanceMatrix.needsUpdate = true; }
  update(t, lead = 0) { // t: seconds since the off, below 0 before it. The course may come past the gate again, so it is towed away
    this.root.visible = t < 14; this.open(Math.max(0, Math.min(1, t / 0.28))); this.at = Math.max(-26, lead - 26 - 14 * Math.exp(-Math.max(0, t) / 9)); this.cars.forEach((m, i) => { m.visible = t > 1; this.stand(m, this.at - 9 * i); });
  }
  // Each stands on its own wheels: the front and the back axle rest on the ground where they are, so it climbs, dips and turns with the road.
  stand(m, s) { const [f, b] = [1.55, -1.5].map(z => { const p = at(s + z, this.road); p.y = ground(s + z, this.road); return p; }), d = f.clone().sub(b); m.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0); m.position.copy(b).addScaledVector(d, 1.5 / 3.05); }
}
