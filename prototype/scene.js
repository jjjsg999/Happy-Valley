// Everything you see: track, scenery, horses, lighting. Three looks share one race.
import * as THREE from 'three';
import { TRACK } from './race.js';
import { MESH, BONES, REGIONS } from './horses.js';

export const LOOKS = {
  toy: { mesh: 'toy', sky: ['#2f86e0', '#ffe2ac'], fog: ['#ffdfae', 160, 1100], sun: ['#ffc98a', 3.9, [-46, 34, 30]], hemi: ['#cfe4ff', '#c9b27a', 1.0],
    turf: ['#7fbf4a', '#74b441'], infield: '#8ccb55', out: '#94cf5e', dirt: '#e2bd84', rail: '#ffffff', hill: ['#6fb562', '#93c57a'], leaf: ['#4f9c4a', '#77b84c', '#e8974a'], trunk: '#8a5a3a',
    stand: '#f4efe6', roof: '#e2574c', seat: '#5b7fc7', cloud: '#fff3e2', env: 0.5, rough: 0.5, exposure: 1.0 },
  arcade: { mesh: 'arcade', sky: ['#1f66c9', '#a9d4f5'], fog: ['#b9d9ee', 200, 1250], sun: ['#fff4dc', 3.6, [-30, 62, 18]], hemi: ['#a9ccf5', '#4e6a2c', 0.9],
    turf: ['#6fa544', '#62983b'], infield: '#5c8d37', out: '#6a9640', dirt: '#b99a6b', rail: '#f7f7f2', hill: ['#4f7a4a', '#7c9d8a'], leaf: ['#3a7034', '#4a833c', '#588d42'], trunk: '#5b4632',
    stand: '#d9dbd9', roof: '#3f5f8f', seat: '#7d8a98', cloud: '#ffffff', env: 0.4, rough: 0.62, exposure: 1.12, grain: true },
  comic: { mesh: 'arcade', toon: true, sky: ['#28b5c9', '#fdf3c8'], fog: ['#f4efc4', 160, 1100], sun: ['#ffffff', 2.9, [-40, 46, 14]], hemi: ['#d8f1ff', '#a9b86a', 1.35],
    turf: ['#8fcf5a', '#7cc24c'], infield: '#a5d96a', out: '#b4df74', dirt: '#f0cf8e', rail: '#ffffff', hill: ['#58b08c', '#8fd0b0'], leaf: ['#2f9a6a', '#57b85c', '#f2b63c'], trunk: '#7a4b3a',
    stand: '#fff7e3', roof: '#f0573f', seat: '#3b6fb5', cloud: '#ffffff', env: 0, rough: 0.8, exposure: 1.0 },
};
export const SILKS = [ // jacket, cap, cloth
  ['#6a4bd1', '#ffb62e', '#ffffff'], ['#e2483d', '#ffffff', '#ffd23f'], ['#1f9e78', '#ffffff', '#1f4fa3'], ['#2f7fe0', '#ffd23f', '#e2483d'], ['#ff8a2a', '#26303f', '#26303f'],
  ['#ef6fae', '#ffffff', '#6a4bd1'], ['#ffd23f', '#e2483d', '#1f9e78'], ['#26303f', '#ff8a2a', '#ff8a2a'], ['#ffffff', '#2f7fe0', '#ef6fae'], ['#7fc93f', '#6a4bd1', '#2f7fe0']];
const COATS = [['#a2602f', '#3a2115', '#ffffff'], ['#5b3520', '#1d1412', '#5b3520'], ['#d9d4cc', '#a7a29b', '#d9d4cc'], ['#3a3233', '#171415', '#ffffff'], ['#c98746', '#f3dfb8', '#ffffff'],
  ['#7a4526', '#24150f', '#ffffff'], ['#8e8b8c', '#55525a', '#8e8b8c'], ['#6b3a22', '#2a1710', '#6b3a22'], ['#b8723a', '#5b3218', '#ffffff'], ['#2b2627', '#111013', '#2b2627']];

const START = -70, END = TRACK.len + 90;
export function rail(s) { // where the inside rail is, and which way it points
  const B = TRACK.bendFrom, L = TRACK.bendLen, r = TRACK.radius;
  if (s <= B) return { X: 0, Z: s, a: 0 };
  const a = Math.min(1, (s - B) / L) * Math.PI, X = r * (1 - Math.cos(a)), Z = B + r * Math.sin(a), rest = Math.max(0, s - B - L);
  return { X: X + Math.sin(a) * rest, Z: Z + Math.cos(a) * rest, a };
}
export function at(s, x, y = 0, out = new THREE.Vector3()) { const p = rail(s); return out.set(p.X - Math.cos(p.a) * x, y, p.Z + Math.sin(p.a) * x); }

const b64 = (t, C) => { const r = atob(t), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return new C(u.buffer); };
const cache = {};
function base(kind) {
  if (cache[kind]) return cache[kind];
  const m = MESH[kind], g = new THREE.BufferGeometry(), p = b64(m.pos, Int16Array), pos = new Float32Array(p.length); for (let i = 0; i < p.length; i++) pos[i] = p[i] / 1000;
  const n8 = b64(m.nor, Int8Array), nor = new Float32Array(n8.length); for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 120;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(b64(m.bi, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(b64(m.bw, Uint8Array), 4, true));
  g.setIndex(new THREE.BufferAttribute(b64(m.idx, Uint16Array), 1));
  return cache[kind] = { g, reg: b64(m.reg, Uint8Array), piv: m.piv, pos };
}
const PARENT = { hips: 'body', neck: 'body', head: 'neck', tail: 'hips', lHu: 'hips', lHl: 'lHu', rHu: 'hips', rHl: 'rHu', lFu: 'body', lFl: 'lFu', rFu: 'body', rFl: 'rFu', jBody: 'body', jHead: 'jBody', jArms: 'jBody' };

export class Horse {
  constructor(kind, i, mat, ink) {
    const b = base(kind), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, b.g.getAttribute(k)); g.setIndex(b.g.index);
    const co = COATS[i % 10], si = SILKS[i % 10], pal = { coat: co[0], mane: co[1], sock: co[2], hoof: '#2b2422', eye: '#141014', cloth: si[2], silk: si[0], pants: '#f6f3ee', helmet: si[1], skin: ['#f1c39b', '#c98d62', '#8a5a3c'][i % 3], glove: '#2a2a30', boot: '#1f1c20' };
    const cs = REGIONS.map(r => new THREE.Color(pal[r])), c = new Float32Array(b.reg.length * 3), dark = new THREE.Color(co[1]), t = new THREE.Color();
    for (let k = 0; k < b.reg.length; k++) { t.copy(cs[b.reg[k]]); const y = b.pos[k * 3 + 1];
      if (b.reg[k] === 0) { if (y < 0.72) t.lerp(dark, Math.min(0.75, (0.72 - y) * 1.6)); t.offsetHSL(0, 0, (y - 1.1) * 0.035); }
      c[k * 3] = t.r; c[k * 3 + 1] = t.g; c[k * 3 + 2] = t.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.kind = kind; this.toy = kind === 'toy'; this.b = {}; this.rest = {}; const bones = BONES.map(n => { const q = new THREE.Bone(); q.name = n; this.b[n] = q; return q; });
    for (const n of BONES) { const p = b.piv[n], par = PARENT[n], o = par ? b.piv[par] : [0, 0, 0]; this.b[n].position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); this.rest[n] = this.b[n].position.clone(); if (par) this.b[par].add(this.b[n]); }
    this.root = new THREE.Group(); this.mesh = new THREE.SkinnedMesh(g, mat); this.mesh.add(this.b.body); this.root.add(this.mesh); this.root.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(bones)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    if (ink) { const o = new THREE.SkinnedMesh(g, ink); o.bind(this.mesh.skeleton, this.mesh.bindMatrix); o.frustumCulled = false; this.root.add(o); }
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.75, 6), new THREE.MeshStandardMaterial({ color: '#1a1a1e' })); w.position.set(this.toy ? -0.26 : -0.12, -0.16, 0.36); w.rotation.x = 0.7; this.whip = w; this.b.jArms.add(w);
    this.lean = 0; this.drive = 0;
  }
  pose(h, dt) { // gallop: hind pair, then front pair, then all four off the ground
    const T = Math.PI * 2, f = h.ph, b = this.b, k = Math.min(1, h.v / 17), toy = this.toy;
    const leg = (u, l, off, A, F, bias) => { const q = T * (f - off); b[u].rotation.x = -(Math.cos(q) * A + bias) * k; b[l].rotation.x = Math.pow(Math.max(0, -Math.sin(q - 0.25)), 0.85) * F * k; };
    leg('lHu', 'lHl', 0.0, toy ? 0.72 : 0.62, 0.95, 0.02); leg('rHu', 'rHl', 0.11, toy ? 0.72 : 0.62, 0.95, 0.02);
    leg('lFu', 'lFl', 0.42, toy ? 0.75 : 0.66, 1.35, 0.1); leg('rFu', 'rFl', 0.55, toy ? 0.75 : 0.66, 1.35, 0.1);
    const w = Math.sin(T * (f - 0.18)), up = Math.cos(T * (f - 0.80));
    b.body.position.y = this.rest.body.y + (up * 0.055 + 0.03) * k * (toy ? 1.35 : 1); b.body.rotation.x = w * 0.055 * k; b.hips.rotation.x = -Math.cos(T * f) * 0.09 * k;
    b.neck.rotation.x = (toy ? 0.10 : 0.16) + (-w * 0.11) * k; b.head.rotation.x = -w * 0.05; b.tail.rotation.x = (toy ? 0.42 : 0.5) * k + Math.sin(T * f * 1 + 1) * 0.13; b.tail.rotation.z = Math.sin(T * f * 0.5) * 0.14;
    const e = h.done ? 0 : h.effort, m = Math.min(1, dt * 5); this.lean += ((e === 0 ? -0.42 : e === 1 ? -0.10 : e === 2 ? 0.05 : 0.16) - this.lean) * m; this.drive += ((e === 3 ? 1 : e === 2 ? 0.45 : 0.12) - this.drive) * m;
    b.jBody.rotation.x = this.lean - w * 0.05; b.jBody.position.y = this.rest.jBody.y - up * 0.03 * k; b.jArms.position.z = this.rest.jArms.z + (0.10 * w) * this.drive; b.jArms.rotation.x = -0.12 * this.drive * w; b.jHead.rotation.x = -this.lean * 0.8;
    this.whip.rotation.x = h.burst > 0 ? 0.7 - Math.abs(Math.sin(h.burst * 9)) * 2.4 : 0.7;
    const p = at(h.s, h.x, 0, this.root.position), a = rail(h.s).a; this.root.rotation.set(0, a - h.vx * 0.045, 0); this.root.rotation.z = -h.vx * 0.02; return p;
  }
}

function grainTex(c1, c2) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { const v = 90 + R() * 90 | 0; x.fillStyle = `rgba(${v},${v},${v},.55)`; x.fillRect(R() * 256, R() * 256, 1 + R() * 1.4, 2 + R() * 5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function sign(txt, bg, fg) { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 128); x.fillStyle = fg; x.font = '800 92px "Titan One", "Arial Rounded MT Bold", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const p of [0.2, 0.5, 0.8]) x.fillText(txt, 1024 * p, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export class World {
  constructor(renderer, look) {
    this.r = renderer; this.look = look; const L = this.L = LOOKS[look], S = this.scene = new THREE.Scene();
    let seed = 11; const R = this.R = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    S.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]); renderer.toneMapping = L.toon ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = L.exposure;
    this.hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]); S.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(L.sun[0], L.sun[1]); sun.castShadow = true; const q = this.shadow = 2048; sun.shadow.mapSize.set(q, q); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 10, far: 170 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.09; sun.shadow.radius = L.toon ? 1 : 4; S.add(sun, sun.target);
    const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1); ramp.needsUpdate = true;
    this.mat = ({ roughness, flatShading, ...o }) => L.toon ? new THREE.MeshToonMaterial({ gradientMap: ramp, ...o }) : new THREE.MeshStandardMaterial({ roughness: roughness ?? L.rough, flatShading: !!flatShading, metalness: 0, ...o });
    // sky
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(L.sky[0]) }, b: { value: new THREE.Color(L.sky[1]) }, d: { value: new THREE.Vector3(...L.sun[2]).normalize() }, g: { value: L.toon ? 0 : 1 } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 v;uniform vec3 a,b,d;uniform float g;void main(){float h=pow(clamp(1.-v.y,0.,1.),3.2);if(g<.5)h=floor(h*7.)/6.;vec3 c=mix(a,b,clamp(h,0.,1.));float s=max(dot(normalize(v),d),0.);c+=g*(vec3(1.,.8,.5)*(pow(s,220.)*.9+pow(s,14.)*.18));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); S.add(sky);
    if (L.env) { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(sky.clone()); const fl = new THREE.Mesh(new THREE.CircleGeometry(900, 24), new THREE.MeshBasicMaterial({ color: L.infield })); fl.rotation.x = -Math.PI / 2; fl.position.y = -4; es.add(fl); S.environment = pm.fromScene(es, 0.02, 0.1, 2000).texture; S.environmentIntensity = L.env; }
    this.build(R);
    const hm = this.mat({ vertexColors: true, roughness: look === 'toy' ? 0.42 : 0.5 }); let ink = null;
    if (L.toon) { ink = new THREE.MeshBasicMaterial({ color: '#1d1a2b', side: THREE.BackSide }); ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normal*.02;'); }; }
    this.horses = Array.from({ length: 10 }, (_, i) => { const h = new Horse(L.mesh, i, hm, ink); S.add(h.root); return h; });
    // flying turf
    this.clods = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), this.mat({ color: L.turf[1] }), 160); this.clods.castShadow = false; this.clods.frustumCulled = false; this.cl = Array.from({ length: 160 }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), l: 0 })); this.ci = 0; S.add(this.clods);
    this.last = {};
  }
  strip(x0, x1, y, col, { s0 = START, s1 = END, step = 5, bands = null, grain = 0, shadow = true } = {}) {
    const P = [], C = [], U = [], I = [], c1 = new THREE.Color(col), c2 = new THREE.Color(bands || col); let n = 0; const v = new THREE.Vector3();
    for (let s = s0; s < s1; s += step) { const c = bands && Math.floor((s + 700) / 20) % 2 ? c2 : c1; for (const [a, b] of [[s, x0], [s, x1], [s + step, x0], [s + step, x1]]) { at(a, b, y, v); P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); U.push(b / 5, a / 5); } I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const o = { vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 }; if (this.L.grain && grain) { o.map = this.gt = this.gt || grainTex(); o.color = new THREE.Color(2.1, 2.1, 2.1); }
    const m = new THREE.Mesh(g, this.mat(o)); m.receiveShadow = shadow; this.scene.add(m); return m;
  }
  inst(geo, mat, list, cast = true) { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((q, i) => { o.position.copy(q.p); o.rotation.set(q.rx || 0, q.ry || 0, 0); const k = q.k || 1; Array.isArray(k) ? o.scale.set(...k) : o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (q.c) m.setColorAt(i, new THREE.Color(q.c)); }); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); return m; }
  build(R) {
    const L = this.L, S = this.scene, W = TRACK.width, V = (s, x, y) => at(s, x, y), a = s => rail(s).a;
    const gm = this.mat({ color: L.out, roughness: 1 }), gd = new THREE.Mesh(new THREE.CircleGeometry(1300, 48), gm); gd.rotation.x = -Math.PI / 2; gd.position.y = -0.06; gd.receiveShadow = true; S.add(gd);
    this.strip(-0.6, W + 1, 0, L.turf[0], { bands: L.turf[1], grain: 1 }); this.strip(-9, -0.6, -0.02, L.infield, { grain: 1 }); this.strip(-16, -9, 0.0, L.dirt); this.strip(W + 1, W + 9, -0.02, L.infield, { grain: 1 }); this.strip(W + 9, W + 15, -0.01, L.dirt, { s0: 560 });
    // running rails
    const post = [], cap = []; for (let s = START; s < END; s += 2.5) { post.push({ p: V(s, -0.2, 0.5), ry: a(s) }); post.push({ p: V(s, W + 0.6, 0.5), ry: a(s) }); }
    const rm = this.mat({ color: L.rail, roughness: 0.35 }); this.inst(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 6), rm, post);
    for (const x of [-0.2, W + 0.6]) { const pts = []; for (let s = START; s <= END; s += 5) pts.push(V(s, x, 1.05)); const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, this.look === 'toy' ? 0.085 : 0.06, 7), rm); t.castShadow = true; S.add(t); }
    // distance poles
    const pole = [], ball = []; for (let s = TRACK.len - 800; s < TRACK.len; s += 200) for (let k = 0; k < 6; k++) pole.push({ p: V(s, -1.1, 0.35 + k * 0.5), c: k % 2 ? '#ffffff' : '#e2483d' }); this.inst(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 10), this.mat({ color: '#ffffff' }), pole);
    for (let s = TRACK.len - 800; s < TRACK.len; s += 200) ball.push({ p: V(s, -1.1, 3.3), c: '#ffd23f' }); this.inst(new THREE.SphereGeometry(0.22, 14, 10), this.mat({ color: '#ffffff' }), ball);
    // arches
    for (const [s, t, bg, fg] of [[TRACK.len - TRACK.sprint, 'SPRINT', '#ff8a2a', '#ffffff'], [TRACK.len, 'FINISH', '#e2483d', '#ffffff']]) { const g = new THREE.Group(), w = W + 3; const b = new THREE.Mesh(new THREE.BoxGeometry(w, 1.7, 0.35), [bg, bg, bg, bg].map(c => this.mat({ color: c })).concat([this.mat({ map: sign(t, bg, fg) }), this.mat({ map: sign(t, bg, fg) })])); b.position.set(-(W / 2 + 0.2), 6.4, 0); b.castShadow = true; g.add(b);
      for (const x of [0.9, -(W + 1.3)]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 7.2, 12), this.mat({ color: '#ffffff' })); p.position.set(x, 3.6, 0); p.castShadow = true; g.add(p); } const p = V(s, 0, 0); g.position.copy(p); g.rotation.y = a(s); S.add(g); }
    // finish line squares
    const sq = []; for (let i = 0; i < 30; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) sq.push({ p: V(TRACK.len + j * 0.5, 0.05 + i * 0.5, 0.012), ry: a(TRACK.len) }); const pg = new THREE.PlaneGeometry(0.5, 0.5); pg.rotateX(-Math.PI / 2); this.inst(pg, this.mat({ color: '#ffffff' }), sq, false);
    // grandstand along the home straight, with a crowd
    const body = [], head = [], cols = ['#e2483d', '#2f7fe0', '#ffd23f', '#1f9e78', '#ef6fae', '#ffffff', '#ff8a2a', '#6a4bd1', '#26303f'], skin = ['#f1c39b', '#c98d62', '#8a5a3c', '#f6d2b0'];
    for (const [s0, len] of [[700, 90], [800, 120], [930, 90]]) { const mid = s0 + len / 2, G = new THREE.Group(), add = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.mat({ color: c })); m.position.set(-x, y, z); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
      for (let k = 0; k < 7; k++) add(1.7, 1.2 + k * 1.05, len, 34 + k * 1.7, (1.2 + k * 1.05) / 2, 0, k % 2 ? L.seat : L.stand); add(2, 15.5, len, 47.4, 7.7, 0, L.stand); const rf = add(17, 0.5, len + 3, 40.5, 15.3, 0, L.roof); rf.rotation.z = -0.06; add(0.5, 1.2, len + 3, 32.2, 15.4, 0, L.stand);
      for (let z = -len / 2 + 4; z < len / 2; z += 14) add(0.4, 14, 0.4, 45.6, 7.5, z, '#ffffff'); G.position.copy(V(mid, 0, 0)); G.rotation.y = a(mid); S.add(G);
      for (let k = 0; k < 7; k++) for (let z = -len / 2 + 1; z < len / 2; z += 1.15) if (R() < 0.8) { const y = 1.2 + k * 1.05, c = cols[R() * 9 | 0], zz = mid + z + R() * 0.4, xx = 34 + k * 1.7; body.push({ p: V(zz, xx, y + 0.45), c }); head.push({ p: V(zz, xx, y + 1.08), c: skin[R() * 4 | 0] }); } }
    for (let s = 660; s < 1040; s += 0.9) for (let k = 0; k < 3; k++) if (R() < 0.62) { const x = W + 10 + k * 1.3 + R(), c = cols[R() * 9 | 0]; body.push({ p: V(s, x, 0.55), c }); head.push({ p: V(s, x, 1.22), c: skin[R() * 4 | 0] }); }
    const third = (l, k) => l.filter((_, i) => i % 3 === k); this.crowd = [0, 1, 2].map(k => [this.inst(new THREE.CapsuleGeometry(0.27, 0.45, 2, 7), this.mat({ color: '#ffffff' }), third(body, k), false), this.inst(new THREE.SphereGeometry(0.22, 8, 6), this.mat({ color: '#ffffff' }), third(head, k), false)]);
    // trees, hedges, hills
    const blob = [], tr = [], put = (s, x, k) => { const p = V(s, x, 0), c = L.leaf[R() < 0.12 ? 2 : R() * 2 | 0]; tr.push({ p: p.clone().setY(1.3 * k), k }); for (const [dx, dy, dz, q] of [[0, 3.9, 0, 1.75], [0.9, 3.0, 0.5, 1.2], [-0.9, 3.1, -0.4, 1.25], [0.1, 4.9, 0.2, 1.1]]) blob.push({ p: p.clone().add(new THREE.Vector3(dx * k, dy * k, dz * k)), k: q * k, c, ry: R() * 6 }); };
    for (let s = -90; s < 640; s += 9) { put(s + R() * 5, W + 13 + R() * 10, 0.9 + R() * 0.7); if (R() < 0.7) put(s + R() * 6, W + 30 + R() * 24, 1.3 + R() * 0.9); } for (let s = -60; s < 1000; s += 24) { const x = -26 - R() * 26; put(s, x, 0.7 + R() * 0.6); } for (let s = 1080; s < 1200; s += 7) for (let k = 0; k < 4; k++) put(s, -40 + k * 28 + R() * 10, 1.2 + R());
    this.inst(new THREE.IcosahedronGeometry(1, this.look === 'arcade' ? 1 : 2), this.mat({ color: '#ffffff', flatShading: this.look === 'arcade', roughness: 0.9 }), blob); this.inst(new THREE.CylinderGeometry(0.2, 0.3, 2.8, 8), this.mat({ color: L.trunk }), tr);
    const hd = []; for (let s = -60; s < 1060; s += 6.2) hd.push({ p: V(s, -18.2, 0.45), ry: a(s), k: [1.5, 1, 6.1] }); this.inst(new THREE.BoxGeometry(1, 1, 1), this.mat({ color: L.leaf[0], roughness: 1 }), hd);
    const fl = []; for (let s = 560; s < 1060; s += 0.42) fl.push({ p: V(s + R() * 0.4, -4 - R() * 1.8, 0.07), k: 0.35 + R() * 0.4, c: ['#ff6f8f', '#ffd23f', '#ffffff', '#ff8a2a'][Math.floor((s - 560) / 18) % 4] }); this.inst(new THREE.IcosahedronGeometry(0.22, 1), this.mat({ color: '#ffffff' }), fl, false);
    const hill = []; for (let i = 0; i < 34; i++) { const an = i / 34 * 6.283, d = 860 + R() * 220; hill.push({ p: new THREE.Vector3(TRACK.radius + Math.cos(an) * d, -40, 260 + Math.sin(an) * d), k: [150 + R() * 120, 75 + R() * 80, 150 + R() * 120], c: L.hill[i % 2] }); } this.inst(new THREE.SphereGeometry(1, 24, 14), this.mat({ color: '#ffffff', roughness: 1 }), hill, false);
    // clouds and balloons
    const cl = []; for (let i = 0; i < 22; i++) { const an = R() * 6.283, d = 420 + R() * 420, p = new THREE.Vector3(95 + Math.cos(an) * d, 120 + R() * 130, 260 + Math.sin(an) * d); for (let k = 0; k < 6; k++) { const q = 16 + R() * 18; cl.push({ p: p.clone().add(new THREE.Vector3((k - 2.5) * 19, R() * 10, R() * 18)), k: [q * 1.3, q * 0.62, q] }); } }
    const cm = L.toon ? new THREE.MeshBasicMaterial({ color: L.cloud, fog: false }) : new THREE.MeshStandardMaterial({ color: L.cloud, roughness: 1, fog: false, emissive: L.cloud, emissiveIntensity: 0.55 }); this.inst(new THREE.SphereGeometry(1, 16, 10), cm, cl, false);
    if (this.look !== 'arcade') { const ba = [], bk = [], bc = ['#e2483d', '#ffd23f', '#6a4bd1', '#2f7fe0', '#ff8a2a']; for (let i = 0; i < 9; i++) { const an = -0.6 + i * 0.75, d = 210 + R() * 130, p = new THREE.Vector3(95 + Math.cos(an) * d, 62 + R() * 55, 260 + Math.sin(an) * d); ba.push({ p, k: [9, 11, 9], c: bc[i % 5] }); bk.push({ p: p.clone().add(new THREE.Vector3(0, -15, 0)), k: 2.6 }); } this.inst(new THREE.SphereGeometry(1, 24, 18), this.mat({ color: '#ffffff' }), ba, false); this.inst(new THREE.BoxGeometry(1, 1, 1), this.mat({ color: '#a9713f' }), bk, false); }
  }
  update(race, dt, me) {
    const t = race.t, o = this.o = this.o || new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
    race.horses.forEach((h, i) => { const m = this.horses[i], p = m.pose(h, dt), k = Math.floor(h.ph * 2); if (this.last[i] !== k && h.v > 10) { this.last[i] = k; const a = rail(h.s).a; for (let n = 0; n < 3; n++) { const c = this.cl[this.ci = (this.ci + 1) % 160]; c.l = 0.8; c.p.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.1, 0)); const sp = h.v * 0.35; c.v.set(Math.sin(a) * sp + (Math.random() - 0.5) * 2, 2.4 + Math.random() * 2.2, Math.cos(a) * sp + (Math.random() - 0.5) * 2); } } });
    this.cl.forEach((c, i) => { if (c.l > 0) { c.l -= dt; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); } o.position.copy(c.l > 0 ? c.p : up.clone().multiplyScalar(-9)); o.rotation.set(c.l * 9, c.l * 7, 0); o.scale.setScalar(0.6 + (i % 5) * 0.22); o.updateMatrix(); this.clods.setMatrixAt(i, o.matrix); }); this.clods.instanceMatrix.needsUpdate = true;
    const near = Math.max(0.15, Math.min(1, (race.order[0].s - 520) / 250)); this.crowd.forEach((g, k) => g.forEach(m => { m.position.y = Math.abs(Math.sin(t * 5.2 + k * 1.1)) * 0.28 * near; }));
  }
  light(h, wide) { const p = at(h.s + (wide ? 4 : 9), h.x, 0), d = this.L.sun[2], q = wide ? 32 : 22, sc = this.sun.shadow.camera; if (sc.right !== q) { Object.assign(sc, { left: -q, right: q, top: q, bottom: -q }); sc.updateProjectionMatrix(); } this.sun.target.position.copy(p); this.sun.position.set(p.x + d[0], d[1], p.z + d[2]); if (d[1] < 40) this.sun.position.y = d[1] + 6; this.sky.position.set(p.x, 0, p.z); }
  clear(cam, race, me) { race.horses.forEach((h, i) => { const r = this.horses[i].root; r.visible = h === me || r.position.distanceTo(cam.position) > 4.3; }); }
  dispose() { this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  aim(cam, h, dt, snap) { // right behind the horse, a little above the rider's cap
    const k = snap ? 1 : Math.min(1, dt * 7), back = 5.6, hi = this.L.mesh === 'toy' ? 3.25 : 3.2, x = h.x * 0.94 + 0.35, T = at(h.s + 7, h.x * 0.97 + 0.15, 1.25);
    cam.userData.x = snap || cam.userData.x === undefined ? x : cam.userData.x + (x - cam.userData.x) * k; at(h.s - back, cam.userData.x, hi, cam.position); cam.lookAt(T);
    const f = 50 + Math.max(0, h.v - 15) * 2.6 + (cam.aspect < 1.1 ? 9 : 0); cam.fov += (f - cam.fov) * (snap ? 1 : Math.min(1, dt * 2)); cam.updateProjectionMatrix();
  }
}
