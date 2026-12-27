// Everything in 3D: both racecourses, the finish, horses with numbers, the replay camera and the photo. Copied from next/scene.js.
import * as THREE from 'three';
import * as TK from '../shared/track.js';
import { strip } from '../shared/photo.js';
import { MESH, BONES, REGIONS } from './horses.js';
import { dress } from './tack.js';
import { surround } from './surround.js';
import { usual } from './jackets.js';

const BASE = { mesh: 'arcade', turf: ['#6fa544', '#62983b'], infield: '#5c8d37', dirt: '#b99a6b', rail: '#f7f7f2', trunk: '#5b4632', stand: '#d9dbd9', roof: '#3f5f8f', seat: '#7d8a98', rough: 0.62, exposure: 1.12, grain: true };
// Both courses race by day and under floodlights. dusk: the last of the sunset, low over the skyline. park: lawns inside the track.
const DARK = { sky: ['#0a1c56', '#5a7fc4'], dusk: ['#c8607a', 0.55], fog: ['#3d5796', 230, 1700], sun: ['#eef3ff', 3.3, [-24, 64, 14]], hemi: ['#8fa4e8', '#28401f', 0.8], leaf: ['#1f4a33', '#275a3b', '#2e6a40'], cloud: null, env: 0.22, glow: 0.62 };
const LIGHT = { dusk: ['#000000', 0], leaf: ['#3a7034', '#4a833c', '#588d42'], cloud: '#ffffff', env: 0.4, glow: 0.16 };
export const LOOKS = {
  valley: { day: { ...BASE, ...LIGHT, sky: ['#2c7bd6', '#cfe6f7'], fog: ['#cfe1ec', 360, 2300], sun: ['#fff1d6', 3.6, [-30, 58, 20]], hemi: ['#d9e4ee', '#7d8060', 1.05], hill: ['#2f6b38', '#5f9450'], out: '#7c8b6a' },
    night: { ...BASE, ...DARK, hill: ['#14233f', '#1d3050'], out: '#2c4a2c' } },
  shatin: { day: { ...BASE, ...LIGHT, sky: ['#1f66c9', '#b4daf6'], fog: ['#c3dcee', 420, 2700], sun: ['#fff4dc', 3.6, [-30, 62, 18]], hemi: ['#cfe0f0', '#6d7850', 1.0], hill: ['#28602f', '#5c8f46'], out: '#6f9147', park: ['#6fae4c', '#62a044', '#7ab85a'], dirt: '#a07a58' },
    night: { ...BASE, ...DARK, sky: ['#091a4c', '#4c74bb'], dusk: ['#d07a5a', 0.4], hill: ['#12253a', '#1b3648'], out: '#27452b', park: ['#33643a', '#2d5a35', '#3b7043'], dirt: '#8a6a50' } },
};
const ARCH = { valley: ['HAPPY VALLEY', '跑馬地'], shatin: ['SHA TIN', '沙田'], final: ['CUP FINAL', '跑馬地盃決賽'] };
const HOODS = [1, 7]; // horses that race in a black hood
// coat, mane and socks of the twelve horses, by their number in the stable
const COATS = [['#a2602f', '#3a2115', '#ffffff'], ['#5b3520', '#1d1412', '#5b3520'], ['#d9d4cc', '#a7a29b', '#d9d4cc'], ['#3a3233', '#171415', '#ffffff'], ['#c98746', '#f3dfb8', '#ffffff'],
  ['#7a4526', '#24150f', '#ffffff'], ['#8e8b8c', '#55525a', '#8e8b8c'], ['#6b3a22', '#2a1710', '#6b3a22'], ['#b8723a', '#5b3218', '#ffffff'], ['#2b2627', '#111013', '#2b2627'],
  ['#8c3f22', '#e8cfa0', '#ffffff'], ['#5e5a60', '#d8d5d2', '#5e5a60']];

let CO, HV, NIGHT, TRACK, START, END; // the course being shown (HV: at Happy Valley), and whether it is night. One World is shown at a time
function showing(course, night) { CO = course; HV = course.place === 'valley'; NIGHT = night; TRACK = { len: course.len, width: course.width, sprint: course.sprint, radius: 95 }; [START, END] = TK.span(course); }
export const rail = s => TK.rail(CO, s);
export function at(s, x, y = 0, out = new THREE.Vector3()) { const p = TK.at(CO, s, x, y); return out.set(p.x, p.y, p.z); }
// Height of the ground beside the course. Next to a hill it eases back to flat over SIDE metres, so trees, posts and lamps must stand on this and not on the track's own height.
const EDGE = [-16, 15], SIDE = 54; // the level strip runs from EDGE[0] to EDGE[1] beyond the course width
export function ground(s, x) { const f = x < EDGE[0] ? EDGE[0] - x : x > CO.width + EDGE[1] ? x - CO.width - EDGE[1] : 0; return TK.height(CO, s) * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, f / SIDE))); }
const b64 = (t, C) => { const r = atob(t), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return new C(u.buffer); };
const cache = {};
function base(kind) {
  if (cache[kind]) return cache[kind];
  const m = MESH[kind], g = new THREE.BufferGeometry(), p = b64(m.pos, Int16Array), pos = new Float32Array(p.length); for (let i = 0; i < p.length; i++) pos[i] = p[i] / 1000;
  const n8 = b64(m.nor, Int8Array), nor = new Float32Array(n8.length); for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 120;
  const d = dress({ pos, nor, bi: b64(m.bi, Uint8Array), bw: b64(m.bw, Uint8Array), reg: b64(m.reg, Uint8Array), idx: b64(m.idx, Uint16Array) }, { BONES, REGIONS });
  g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(d.bi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(d.bw, 4, true));
  g.setIndex(new THREE.BufferAttribute(d.idx, 1));
  // where each point of the silks is on the jacket, in metres: down the back from the collar, round the back from the spine, down the sleeve from the shoulder; and 1 on the back, 2 on a sleeve, 0 elsewhere
  const S = REGIONS.indexOf('silk'), arm = BONES.indexOf('jArms'), on = new Float32Array(d.reg.length * 4);
  d.reg.forEach((q, i) => { if (q !== S) return; const [x, y, z] = d.pos.subarray(i * 3, i * 3 + 3); on.set([0.28 - z, 0.17 * Math.atan2(x, y - (1.885 + 0.08 * (z + 0.1))), z + (2 - y) * 0.6, d.bi[i * 4] === arm ? 2 : 1], i * 4); });
  g.setAttribute('onSilk', new THREE.BufferAttribute(on, 4));
  return cache[kind] = { g, reg: d.reg, tack: d.TACK, piv: m.piv, pos: d.pos };
}
// What horses and riders are painted with. Each point has its own colour, and the jacket's pattern is worked out here for every dot of the picture, so that its edges are clean at any size and no horse needs a texture.
// second: the colour of the cap and the pattern, and in w the pattern: 0 plain, 1 hoops, 2 stripes, 3 sash, 4 chevron, 5 spots, 6 diamonds, 7 quarters, 8 stars, 9 the gold jacket. inside(d) is 1 where d is below 0, with a soft edge one dot wide.
export function horseMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 onSilk, second; varying vec4 vOn, vSecond;').replace('#include <color_vertex>', '#include <color_vertex>\nvOn = onSilk; vSecond = second;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vOn, vSecond;
      float inside(float d) { float e = max(fwidth(d), 1e-4); return 1. - smoothstep(-.7 * e, .7 * e, d); }
      float star(vec2 p, float r) { float a = abs(mod(atan(p.x, p.y) + .6283185, 1.2566371) - .6283185), l = length(p); vec2 q = l * vec2(cos(a), sin(a)), u = vec2(r, 0.), v = .42 * r * vec2(cos(.6283185), sin(.6283185)) - u; return dot(q - u, normalize(vec2(v.y, -v.x))); }
      float jacket() {
        float d = vOn.x, a = vOn.y, k = vSecond.w; if (vOn.w > 1.5) return inside(.6 - vOn.z);                     // a cuff
        if (k < .5) return 0.;
        if (k < 1.5) return inside(abs(fract(d / .2 + .1) - .5) * .2 - .05);
        if (k < 2.5) return inside(abs(fract(a / .125 + .5) - .5) * .125 - .031);
        if (k < 3.5) return inside(abs(a - .62 * (d - .42)) - .06);
        if (k < 4.5) { float v = d + 1.05 * abs(a); return inside(min(abs(v - .36), abs(v - .68)) - .062); }
        if (k > 8.5) return max(inside(d - .12), inside(abs(a) - .034));
        if (k > 7.5) return max(inside(star(vec2(a, .27 - d), .085)), max(inside(star(vec2(abs(a) - .085, .47 - d), .058)), inside(star(vec2(abs(a) - .235, .33 - d), .085)))); // on the back, and one on each side
        if (k > 6.5) { float p = inside(a), q = inside(d - .36); return mix(1. - q, q, p); }
        if (k > 5.5) { vec2 c = vec2(d / .17, a / .13); if (mod(floor(c.x), 2.) > .5) c.y += .5; c = abs(fract(c + vec2(0., .5)) - .5); return inside((c.x + c.y * .9 - .4) * .13); }
        vec2 g = vec2(d / .15, a / .13); g.x += .15; if (mod(floor(g.x), 2.) > .5) g.y += .5; g = fract(g + vec2(0., .5)) - .5; return inside(length(g * vec2(.15, .13)) - .043);
      }`).replace('#include <color_fragment>', '#include <color_fragment>\nif (vOn.w > .5) diffuseColor.rgb = mix(diffuseColor.rgb, vSecond.rgb, jacket());');
  };
  m.customProgramCacheKey = () => 'horse'; return m;
}
const PARENT = { hips: 'body', neck: 'body', head: 'neck', tail: 'hips', lHu: 'hips', lHl: 'lHu', rHu: 'hips', rHl: 'rHu', lFu: 'body', lFl: 'lFu', rFu: 'body', rFl: 'rFu', jBody: 'body', jHead: 'jBody', jArms: 'jBody' };

// A saddlecloth number on each side, laid over the horse's own shape so that it follows the curve. Read clearly in the replay and the photo.
const numbers = {};
function numberPatch(kind) { // the same patch for every horse: grid points pushed against the cloth from outside
  const b = base(kind), tri = b.g.index.array, on = ['cloth', 'coat'].map(n => REGIONS.indexOf(n)), P = b.pos, F = []; for (let k = 0; k < tri.length; k += 3) if (on.includes(b.reg[tri[k]]) && Math.abs(P[tri[k] * 3 + 2] + 0.4) < 0.5 && P[tri[k] * 3 + 1] > 0.85) F.push([tri[k], tri[k + 1], tri[k + 2]]);
  const side = q => { const pos = [], uv = [], idx = [], n = 8, z0 = -0.64, z1 = -0.14, y0 = 1.03, y1 = 1.47; // reaches back behind the rider's boot
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * i / (n - 1), y = y0 + (y1 - y0) * j / (n - 1); let x = 0.12;
      for (const [A, B, C] of F) { const ay = P[A * 3 + 1], az = P[A * 3 + 2], by = P[B * 3 + 1], bz = P[B * 3 + 2], cy = P[C * 3 + 1], cz = P[C * 3 + 2], d = (by - ay) * (cz - az) - (cy - ay) * (bz - az); if (Math.abs(d) < 1e-9) continue; const u = ((y - ay) * (cz - az) - (cy - ay) * (z - az)) / d, v = ((by - ay) * (z - az) - (y - ay) * (bz - az)) / d; if (u < -0.01 || v < -0.01 || u + v > 1.01) continue; const X = q * (P[A * 3] + u * (P[B * 3] - P[A * 3]) + v * (P[C * 3] - P[A * 3])); if (X > x) x = X; }
      pos.push(q * (x + 0.02 + 0.05 * Math.max(0, (-0.3 - z) / 0.34)), y, z); /* looser at the back, where the hips move under it */ uv.push(q > 0 ? 1 - i / (n - 1) : i / (n - 1), j / (n - 1)); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; q > 0 ? idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) : idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    return { pos, uv, idx, n: n * n }; };
  const A = side(1), B = side(-1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...A.pos, ...B.pos], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([...A.uv, ...B.uv], 2)); g.setIndex([...A.idx, ...B.idx.map(k => k + A.n)]); g.computeVertexNormals(); return g;
}
function numberFace(n) { const c = document.createElement('canvas'); c.width = 144; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 144, 128); x.fillStyle = '#1f3f9e'; x.font = `800 ${n > 9 ? 96 : 122}px Nunito, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const k of [0, 1]) x.fillText(n, 72, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export class Horse {
  constructor(kind, i, mat, look, numbered = true) { // look: see wear()
    const b = base(kind), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight', 'onSilk']) g.setAttribute(k, b.g.getAttribute(k)); g.setIndex(b.g.index);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.reg.length * 3), 3)); g.setAttribute('second', new THREE.BufferAttribute(new Float32Array(b.reg.length * 4), 4));
    this.kind = kind; this.b = {}; this.rest = {}; const bones = BONES.map(n => { const q = new THREE.Bone(); q.name = n; this.b[n] = q; return q; });
    for (const n of BONES) { const p = b.piv[n], par = PARENT[n], o = par ? b.piv[par] : [0, 0, 0]; this.b[n].position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); this.rest[n] = this.b[n].position.clone(); if (par) this.b[par].add(this.b[n]); }
    this.root = new THREE.Group(); this.mesh = new THREE.SkinnedMesh(g, mat); this.mesh.add(this.b.body); this.root.add(this.mesh); this.root.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(bones)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.75, 6), new THREE.MeshStandardMaterial({ color: '#1a1a1e' })); w.position.set(-0.12, -0.16, 0.36); w.rotation.x = 0.7; this.whip = w; this.b.jArms.add(w);
    const num = this.number = new THREE.Mesh(numbers[kind] ||= numberPatch(kind), new THREE.MeshStandardMaterial({ map: numberFace(i + 1), roughness: 0.7 })); num.position.set(-b.piv.body[0], -b.piv.body[1], -b.piv.body[2]); num.receiveShadow = true; this.b.body.add(num); num.visible = numbered;
    this.lean = 0; this.drive = 0; this.wear(look);
  }
  // look: { horse: its number in the stable, main, second, pattern: the rider's jacket, skin }. Only colours change, so this may be done at any time before a race.
  wear(look) {
    const key = JSON.stringify(look); if (this.worn === key) return; this.worn = key;
    const b = base(this.kind), g = this.mesh.geometry, i = look.horse % COATS.length, co = COATS[i], pal = { coat: co[0], mane: co[1], sock: co[2], hoof: '#2b2422', eye: '#141014', cloth: look.gold ? '#ffc21f' : '#ffffff', silk: look.main, pants: '#f6f3ee', helmet: look.second, skin: ['#f1c39b', '#c98d62', '#8a5a3c'][look.skin % 3], glove: '#2a2a30', boot: '#1f1c20' };
    const cs = [...REGIONS.map(r => new THREE.Color(pal[r])), new THREE.Color('#c4232b')], two = new THREE.Color(look.second), hood = new THREE.Color('#17161a'), dark = new THREE.Color(co[1]), t = new THREE.Color(), c = g.getAttribute('color'), q = g.getAttribute('second');
    for (let k = 0; k < b.reg.length; k++) { t.copy(cs[b.reg[k]]); const y = b.pos[k * 3 + 1];
      if (b.reg[k] === 0) { if (y < 0.72) t.lerp(dark, Math.min(0.75, (0.72 - y) * 1.6)); t.offsetHSL(0, 0, (y - 1.1) * 0.035); if (HOODS.includes(i) && b.pos[k * 3 + 2] > 1.2 && b.pos[k * 3 + 2] < 1.56) t.copy(hood); }
      c.setXYZ(k, t.r, t.g, t.b); q.setXYZW(k, two.r, two.g, two.b, look.pattern); }
    c.needsUpdate = q.needsUpdate = true; this.number.material.color.set(look.gold ? '#ffc21f' : '#ffffff'); // the number is printed on a white cloth: this dyes it
  }
  // How far the nose is in front of the horse's own position, in metres, as it is posed now. The rules time a horse by its position, so the replay and the photo shift it back by this much.
  nose() { const p = this.mesh.geometry.getAttribute('position'), b = this.b, v = new THREE.Vector3(); this.tips ||= [...Array(p.count).keys()].filter(k => p.getZ(k) > 1.6); this.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert(); let z = 0; for (const k of this.tips) { this.mesh.getVertexPosition(k, v).applyMatrix4(this.mesh.matrixWorld).applyMatrix4(inv); if (v.z > z) z = v.z; } return z; }
  pose(h, dt, kick = 0) { // gallop: hind pair, then front pair, then all four off the ground
    const T = Math.PI * 2, f = h.ph, b = this.b, k = Math.min(1, h.v / 17) * (1 + 0.22 * kick);
    const leg = (u, l, off, A, F, bias) => { const q = T * (f - off); b[u].rotation.x = -(Math.cos(q) * A + bias) * k; b[l].rotation.x = Math.pow(Math.max(0, -Math.sin(q - 0.25)), 0.85) * F * k; };
    leg('lHu', 'lHl', 0.0, 0.62, 0.95, 0.02); leg('rHu', 'rHl', 0.11, 0.62, 0.95, 0.02);
    leg('lFu', 'lFl', 0.42, 0.66, 1.35, 0.1); leg('rFu', 'rFl', 0.55, 0.66, 1.35, 0.1);
    const w = Math.sin(T * (f - 0.18)), up = Math.cos(T * (f - 0.80));
    b.body.position.y = this.rest.body.y + (up * 0.055 + 0.03) * k; b.body.rotation.x = w * 0.055 * k; b.hips.rotation.x = -Math.cos(T * f) * 0.09 * k;
    b.neck.rotation.x = 0.16 + (-w * 0.11) * k; b.head.rotation.x = -w * 0.05; b.tail.rotation.x = 0.5 * k + Math.sin(T * f * 1 + 1) * 0.13; b.tail.rotation.z = Math.sin(T * f * 0.5) * 0.14;
    const e = h.done ? 0 : h.effort, m = Math.min(1, dt * 5); this.lean += ((e === 0 ? -0.42 : e === 1 ? -0.10 : e === 2 ? 0.05 : 0.16) - this.lean) * m; this.drive += ((e === 3 ? 1 : e === 2 ? 0.45 : 0.12) - this.drive) * m;
    b.jBody.rotation.x = this.lean - w * 0.05; b.jBody.position.y = this.rest.jBody.y - up * 0.03 * k; b.jArms.position.z = this.rest.jArms.z + (0.10 * w) * this.drive; b.jArms.rotation.x = -0.12 * this.drive * w; b.jHead.rotation.x = -this.lean * 0.8;
    this.whip.rotation.x = h.burst > 0 ? 0.7 - Math.abs(Math.sin(h.burst * 9)) * 2.4 : 0.7;
    const p = at(h.s, h.x, 0, this.root.position), a = rail(h.s).a; this.root.rotation.order = 'YXZ'; this.root.rotation.set(-TK.slope(CO, h.s), a + h.vx * 0.045, h.vx * 0.02); return p;
  }
}

function grainTex(c1, c2) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { const v = 90 + R() * 90 | 0; x.fillStyle = `rgba(${v},${v},${v},.55)`; x.fillRect(R() * 256, R() * 256, 1 + R() * 1.4, 2 + R() * 5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function sign(txt, bg, fg) { const c = document.createElement('canvas'); c.width = 512; c.height = 176; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, 176); x.fillStyle = fg; let px = 124; const F = q => `400 ${q}px "Titan One", "Happy Valley TC", "Arial Rounded MT Bold", Arial, sans-serif`; x.font = F(px); while (x.measureText(txt).width > 460) x.font = F(px -= 6); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 96); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// The pictures behind the menus. wide: how many degrees across. tall: the least up and down. key: where the light stands. All in metres along and across the course from the leader.
const HERO = {
  seconds: 6, speed: 17.5, rate: 0.32, order: ['stands', 'arch', 'rail', 'front'],
  field: [[0, 4.0, 0.62], [-0.9, 5.6, 0.8], [-2.2, 7.2, 0.45], [-3.6, 4.6, 0.15], [-4.7, 6.4, 0.9], [-6.6, 3.4, 0.3], [-7.6, 7.8, 0.7], [-9, 5.2, 0.05], [-10.4, 8.6, 0.5], [-12, 4.2, 0.95]], // metres behind the leader, metres from the rail, and the moment of the stride
  stands: { from: -190, wide: 60, tall: 44, foot: 4.6, key: [30, -26, 50], cam: (S, u) => [S + 3.4 + u * 0.12, 0.9, 0.7], look: S => [S - 1.4, 6.2, 2.15] },           // from inside the rail: the grandstand behind
  rail: { from: -150, wide: 42, tall: 26, foot: 7.4, key: [24, 44, 44], cam: (S, u) => [S - 0.9 + u * 0.1, 13.6, 1.25], look: (S, u) => [S - 1.6 + u * 0.1, 3.5, 1.6] },   // from the stands: the rail and the hedge behind
  arch: { from: -34, wide: 56, tall: 32, foot: 6.6, key: [-30, 40, 46], cam: S => [S - 7.6, 12.6, 1.1], look: S => [S + 1.1, 2, 2.6],                                    // over the last few metres, with the arch: here the leader runs on the side of the camera
    field: [[0, 6.6, 0.62], [-1.5, 4.0, 0.8], [-3.7, 7.0, 0.45], [-4.9, 3.6, 0.15], [-7.4, 6.2, 0.9], [-9, 3.4, 0.3], [-10.6, 7.2, 0.7], [-12, 5.2, 0.05], [-13.4, 8.2, 0.5], [-15, 4.2, 0.95]] },
  front: { from: -230, wide: 34, tall: 24, foot: 11, key: [40, 10, 44], cam: (S, u) => [S + 11 - u * 0.25, 2.6, 0.9], look: S => [S - 1, 5.6, 1.85] },                    // head on
};

export class World {
  // tv: the finish and the rails as the big screen films them. course: one of COURSES. time: 'day' or 'night'. final: the last race of a cup. words: { sprint } in the player's language.
  constructor(renderer, course, { time = course.place === 'valley' ? 'night' : 'day', final = false, tv = false, words = { sprint: 'SPRINT' } } = {}) {
    this.tv = tv; showing(course, time === 'night'); this.course = course; this.time = time; this.r = renderer; this.final = final; this.words = words; const L = this.L = LOOKS[course.place][time], S = this.scene = new THREE.Scene();
    let seed = 11; const R = this.R = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    S.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = L.exposure;
    this.hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]); S.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(L.sun[0], L.sun[1]); sun.castShadow = true; const q = this.shadow = 2048; sun.shadow.mapSize.set(q, q); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 10, far: 170 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.09; sun.shadow.radius = 4; S.add(sun, sun.target);
    this.mat = ({ roughness, flatShading, ...o }) => new THREE.MeshStandardMaterial({ roughness: roughness ?? L.rough, flatShading: !!flatShading, metalness: 0, ...o });
    // sky
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(L.sky[0]) }, b: { value: new THREE.Color(L.sky[1]) }, d: { value: new THREE.Vector3(...L.sun[2]).normalize() }, g: { value: NIGHT ? 0 : 1 }, e: { value: new THREE.Color(L.dusk[0]).multiplyScalar(L.dusk[1]) }, w: { value: new THREE.Vector3(Math.sin(rail(TRACK.len).a), 0, Math.cos(rail(TRACK.len).a)) } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 v;uniform vec3 a,b,d,e,w;uniform float g;void main(){float h=pow(clamp(1.-v.y,0.,1.),3.2);vec3 c=mix(a,b,clamp(h,0.,1.));float s=max(dot(normalize(v),d),0.);c+=g*(vec3(1.,.8,.5)*(pow(s,220.)*.9+pow(s,14.)*.18));c+=e*exp(-max(v.y,0.)*7.)*(.3+.7*pow(max(dot(normalize(vec3(v.x,0.,v.z)),w),0.),2.));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); S.add(sky);
    if (L.env) { const pm = renderer.reflections ||= new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(sky.clone()); const fl = new THREE.Mesh(new THREE.CircleGeometry(900, 24), new THREE.MeshBasicMaterial({ color: L.infield })); fl.rotation.x = -Math.PI / 2; fl.position.y = -4; es.add(fl); S.environment = pm.fromScene(es, 0.02, 0.1, 2000).texture; S.environmentIntensity = L.env; }
    this.build(R); this.offTV = S.children.filter(m => m.isPoints || m.isInstancedMesh && (['SphereGeometry', 'CylinderGeometry', 'ConeGeometry'].includes(m.geometry.type) || m.geometry.type === 'IcosahedronGeometry' && m.count > 700)); // what the big screen can do without: clouds, poles, palms, leaves
    const hm = horseMaterial(); this.looks = usual();
    this.horses = this.looks.map((look, i) => { const h = new Horse(L.mesh, i, hm, look); S.add(h.root); return h; });
    // flying turf
    this.clods = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), this.mat({ color: L.turf[1] }), 160); this.clods.castShadow = false; this.clods.frustumCulled = false; this.cl = Array.from({ length: 160 }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), l: 0 })); this.ci = 0; S.add(this.clods);
    this.last = {};
  }
  // Who rides what and in which jacket, in gate order: see field3d in jackets.js.
  dress(looks) { this.looks = looks; this.horses.forEach((h, i) => h.wear(looks[i])); }
  strip(x0, x1, y, col, { s0 = START, s1 = END, step = 5, bands = null, grain = 0, shadow = true } = {}) {
    const P = [], C = [], U = [], I = [], c1 = new THREE.Color(col), c2 = new THREE.Color(bands || col); let n = 0; const v = new THREE.Vector3();
    for (let s = s0; s < s1; s += step) { const c = bands && Math.floor((s + 700) / 20) % 2 ? c2 : c1; for (const [a, b] of [[s, x0], [s, x1], [s + step, x0], [s + step, x1]]) { at(a, b, y, v); P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); U.push(b / 5, a / 5); } I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const o = { vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 }; if (this.L.grain && grain) { o.map = this.gt = this.gt || grainTex(); o.color = new THREE.Color(2.1, 2.1, 2.1); }
    const m = new THREE.Mesh(g, this.mat(o)); m.receiveShadow = shadow; this.scene.add(m); return m;
  }
  skirt(x0, x1, col) { // the slope from the level strip to flat ground
    const P = [], I = [], v = new THREE.Vector3(), N = 6; let n = 0; for (let s = START; s <= END; s += 5) { for (let k = 0; k <= N; k++) { const f = k / N, x = x0 + (x1 - x0) * f; at(s, x, 0, v); v.y = ground(s, x) - 0.05; P.push(v.x, v.y, v.z); } if (n) for (let k = 0; k < N; k++) { const a = (n - 1) * (N + 1) + k, b = n * (N + 1) + k; I.push(a, b, a + 1, a + 1, b, b + 1); } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, this.mat({ color: col, roughness: 1, side: THREE.DoubleSide })); m.receiveShadow = true; this.scene.add(m);
  }
  archFace(left, right, bg, fg) { // the lettering that follows the curve, with our own crest at the top
    const c = document.createElement('canvas'); c.width = 2048; c.height = 196; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 2048, 196); x.fillStyle = fg; x.textBaseline = 'middle';
    x.font = '700 106px "Titan One", "Happy Valley TC", "Noto Sans CJK HK"'; x.textAlign = 'center'; const spread = (t, a, b) => { const n = [...t], w = n.map(q => q === ' ' ? 44 : x.measureText(q).width), sum = w.reduce((p, q) => p + q, 0), gap = Math.min(22, (b - a - sum) / Math.max(1, n.length - 1)); let p = (a + b) / 2 - (sum + gap * (n.length - 1)) / 2; n.forEach((q, i) => { x.fillText(q, p + w[i] / 2, 102); p += w[i] + gap; }); };
    spread(left, 90, 880); spread(right, 1168, 1958); this.crest(x, 1024, 98, 84);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  crest(x, cx, cy, r) { // a red paper lantern holding a golden horseshoe
    x.save(); x.translate(cx, cy); x.scale(r / 100, r / 100); x.fillStyle = '#d9342b'; x.beginPath(); x.ellipse(0, 0, 88, 74, 0, 0, 7); x.fill(); x.strokeStyle = '#a81f1c'; x.lineWidth = 5; for (const k of [30, 62]) { x.beginPath(); x.ellipse(0, 0, k, 74, 0, 0, 7); x.stroke(); }
    x.fillStyle = '#f6c343'; x.fillRect(-40, -92, 80, 20); x.fillRect(-40, 72, 80, 20); x.strokeStyle = '#ffe08a'; x.lineWidth = 19; x.beginPath(); x.arc(0, -4, 32, 0.80 * Math.PI, 2.20 * Math.PI); x.stroke(); x.restore();
  }
  arch(Ri, w, depth, left, right, bg, fg, foot) {
    const G = new THREE.Group(), Ro = Ri + w, leg = Ri * 0.42, mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: this.L.glow });
    const sh = new THREE.Shape(); sh.moveTo(Ro, 0); sh.absarc(0, 0, Ro, 0, Math.PI, false); sh.lineTo(-Ri, 0); sh.absarc(0, 0, Ri, Math.PI, 0, true); sh.lineTo(Ro, 0);
    const e = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 48 }); e.translate(0, leg, -depth / 2); const m = new THREE.Mesh(e, mat(bg)); m.castShadow = true; G.add(m);
    for (const k of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, leg, depth * 1.12), mat(foot)); b.position.set(k * (Ri + w / 2), leg / 2, 0); b.castShadow = true; G.add(b); }
    const P = [], U = [], I = [], N = 72; for (let i = 0; i <= N; i++) { const a = Math.PI * (1 - i / N); for (const [r, v] of [[Ri + w * 0.04, 0], [Ro - w * 0.04, 1]]) { P.push(Math.cos(a) * r, leg + Math.sin(a) * r, depth / 2 + 0.02); U.push(i / N, v); } if (i < N) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const f = this.archFace(left, right, bg, fg); G.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: f, roughness: 0.45, emissive: '#ffffff', emissiveMap: f, emissiveIntensity: this.L.glow }))); return G;
  }
  finish(R) { // the winning post, seen from the stands
    const S = this.scene, F = TRACK.len, a = rail(F).a, o = at(F, 1).sub(at(F, 0)), out = Math.atan2(o.x, o.z), put = (m, s, x, y, ry = out) => { m.position.copy(at(s, x, y)); m.rotation.y = ry; S.add(m); return m; };
    const c = this.final ? ['#1d2f63', '#ffffff', '#16244d'] : ['#ffcf1f', '#1d2f6b', '#24408e'], words = ARCH[this.final ? 'final' : CO.place];
    // One arch, beside the rail on the riders' right, turned part of the way towards them. Nothing spans the track.
    // On the big screen it is smaller, faces the stands and stands behind the winning post.
    this.gate = this.tv ? put(this.arch(4.1, 1.3, 0.9, ...words, ...c), F, -8.8, 0, out) : put(this.arch(5.9, 1.75, 1.2, ...words, ...c), F - 3, -9, 0, out + 0.8);
    if (this.tv) this.tvFinish(R, F, out, put); else {
    const post = put(new THREE.Mesh(new THREE.BoxGeometry(1.15, 5.7, 1.15), this.mat({ color: '#6d3d35', roughness: 0.5 })), F, -7.4, 2.85); post.castShadow = true; put(new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.7, 0.1), this.mat({ color: '#17120f' })), F, -6.8, 2.8); }
    const lamp = []; for (const k of [-1.5, -0.7, 0.7, 1.5]) lamp.push({ p: at(F + k, -7.2, 5.95), ry: out }); this.inst(new THREE.BoxGeometry(0.62, 0.34, 0.5), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: NIGHT ? 2.6 : 0.3 }), lamp);
    const cols = HV ? ['#4f7df0', '#6d93ff', '#ffd23f', '#ef6fae', '#5b86f5'] : ['#e8352f', '#ffd23f', '#ff8a2a', '#e8352f', '#ef6fae'], fl = [], leaf = []; if (!this.tv) for (let s = F - 18.5; s < F + 0.5; s += 0.33) for (let k = 0; k < 9; k++) { const q = Math.floor((s - F + 18.5) / 3.8), x = -1.7 - k * 0.31, y = 0.24 + k * 0.13; if (R() < 0.86) fl.push({ p: at(s + R() * 0.3, x, y), k: 0.6 + R() * 0.45, c: cols[(q + (k > 4 ? 1 : 0)) % 5] }); }
    this.inst(new THREE.IcosahedronGeometry(0.24, 0), this.mat({ color: '#ffffff', flatShading: true }), fl, false); for (let s = F - 60; s < F + 60; s += 0.62) for (let k = 0; k < 3; k++) if (!this.tv || Math.abs(s - F) > 5.7) leaf.push({ p: at(s + R() * 0.4, -7.4 - R() * 0.5, 0.45 + k * 0.52 + R() * 0.2), k: 0.75 + R() * 0.35, c: NIGHT ? ['#3c6b33', '#4d8040', '#2f5a2c'][k] : ['#4f8a3a', '#64a048', '#417a34'][k] });
    this.inst(new THREE.IcosahedronGeometry(0.62, 0), this.mat({ color: '#ffffff', flatShading: true, roughness: 0.95 }), leaf, false);
    // the big screen shows this race
    const board = document.createElement('canvas'); board.width = 420; board.height = 560; const x = board.getContext('2d'); x.fillStyle = '#10182e'; x.fillRect(0, 0, 420, 560); x.fillStyle = '#2f5fd0'; x.fillRect(0, 0, 420, 78); x.fillStyle = '#fff'; x.font = '700 46px "Titan One"'; x.fillText('ORDER', 28, 56); this.board = { x, t: new THREE.CanvasTexture(board) }; this.board.t.colorSpace = THREE.SRGBColorSpace;
    this.rt = new THREE.WebGLRenderTarget(960, 540, { samples: 4 }); const gx = HV ? -25 : -35, w = 25, h = 11.5, off = HV ? -13 : -17;
    this.screen = new THREE.Group(); const bx = new THREE.Mesh(new THREE.BoxGeometry(w + 9.5, h + 2.4, 1.6), this.mat({ color: NIGHT ? '#6f7488' : '#d9dcda' })), A = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.rt.texture })), B = new THREE.Mesh(new THREE.PlaneGeometry(8.4, h), new THREE.MeshBasicMaterial({ map: this.board.t })); A.position.set(4.3, 0, 0.83); B.position.set(-12.8, 0, 0.83); this.screen.add(bx, A, B); put(this.screen, F + off, gx, HV ? 10.6 : 10.2);
    // phones held up in the crowd
    const arm = [], ph = []; for (let s = F - 30; s < F + 26; s += 1.5) if (R() < 0.42) { const p = at(s, TRACK.width + 9.7 + R() * 0.7, 1.42 + R() * 0.2); arm.push({ p, c: ['#f1c39b', '#c98d62', '#26303f', '#e2483d', '#ffffff'][R() * 5 | 0] }); ph.push({ p: p.clone().setY(p.y + 0.42), ry: out }); }
    this.inst(new THREE.CapsuleGeometry(0.075, 0.6, 2, 6), this.mat({ color: '#ffffff' }), arm); this.inst(new THREE.BoxGeometry(0.17, 0.3, 0.03), this.mat({ color: '#1b1d24' }), ph);
    if (HV) return;
    const tr = [], fr = []; for (let i = 0; i < 16; i++) { const p = at(F - 70 + i * 11 + R() * 5, -42 - R() * 20); if (Math.abs(i - 5) < 3) continue; tr.push({ p: p.clone().setY(3.4) }); for (let k = 0; k < 8; k++) fr.push({ p: p.clone().setY(7).add(new THREE.Vector3(Math.sin(k / 8 * 6.283) * 1.25, -0.2, Math.cos(k / 8 * 6.283) * 1.25)), ry: k / 8 * 6.283, rx: 1.95, k: [0.55, 3.3, 0.14] }); } this.inst(new THREE.CylinderGeometry(0.14, 0.24, 7, 7), this.mat({ color: '#9b8566' }), tr); this.inst(new THREE.ConeGeometry(0.8, 1, 4), this.mat({ color: NIGHT ? '#2f6a38' : '#4c9442', flatShading: true }), fr); // palms
  }
  showOrder(race, names) { const { x, t } = this.board; x.fillStyle = '#10182e'; x.fillRect(0, 78, 420, 482); race.order.slice(0, 6).forEach((h, k) => { const y = 142 + k * 78; x.fillStyle = this.looks[h.i].main; x.fillRect(22, y - 42, 58, 58); x.fillStyle = '#ffffff'; x.font = '700 42px "Titan One"'; x.textAlign = 'center'; x.strokeStyle = '#10182e'; x.lineWidth = 7; x.strokeText(h.i + 1, 51, y + 2); x.fillText(h.i + 1, 51, y + 2); x.textAlign = 'left'; x.font = '400 38px "Titan One"'; x.fillText(names[h.i], 98, y); }); t.needsUpdate = true; }
  // The big screen shows this race. Drawing the horses twice is costly, so call this only when the screen can be seen, about 8 times a second.
  drawScreen(race, names) {
    const c = this.screenCam ||= new THREE.PerspectiveCamera(34, 960 / 540, 0.1, 1500), h = race.order[0]; at(h.s + 3, TRACK.width + 7, 2.5, c.position); c.lookAt(at(h.s - 5.5, 4, 1.3));
    const hide = [this.screen, ...this.crowd.flat(), ...this.offTV, ...this.horses.flatMap(h => [h.number, h.whip])], auto = this.r.shadowMap.autoUpdate; hide.forEach(m => { m.visible = false; }); this.r.shadowMap.autoUpdate = false; this.r.setRenderTarget(this.rt); this.r.render(this.scene, c); this.r.setRenderTarget(null); this.r.shadowMap.autoUpdate = auto; hide.forEach(m => { m.visible = true; }); this.showOrder(race, names);
  }
  // Behind the menus: the field in slow motion down the home straight, filmed low and close like a press photographer. t: seconds shown so far. order: horse numbers, the leader first.
  hero(cam, t, order, dt, aspect) {
    const kind = HERO.order[Math.floor(t / HERO.seconds) % HERO.order.length], u = t % HERO.seconds, shot = HERO[kind], S = TRACK.len + shot.from + u * HERO.speed * HERO.rate;
    order.forEach((i, k) => { const [ds, x, ph] = (shot.field || HERO.field)[k], m = this.horses[i]; m.root.visible = true; m.pose({ s: S + ds + 0.22 * Math.sin(t * 0.7 + k * 1.9), x, v: HERO.speed, vx: 0, ph: ph + t * HERO.rate * HERO.speed / 7.4, effort: 3, burst: 0, done: 0 }, dt || 1); });
    const c = shot.cam(S, u), l = shot.look(S, u), wide = Math.tan(shot.wide * Math.PI / 360); at(c[0], c[1], c[2], cam.position); cam.aspect = aspect; cam.fov = Math.max(shot.tall, Math.min(70, 2 * Math.atan(wide / aspect) * 180 / Math.PI)); // foot: metres to the ground under the leader. The hooves stay a little above the menu, in any shape of picture.
    const P = at(l[0], l[1], l[2]), flat = Math.hypot(P.x - cam.position.x, P.z - cam.position.z), half = Math.tan(cam.fov * Math.PI / 360); P.y = Math.min(P.y + 1.6, cam.position.y + flat * Math.tan(Math.atan(0.66 * half) - Math.atan(c[2] / shot.foot)));
    cam.lookAt(P); cam.updateProjectionMatrix();
    // lit from the camera's side, as a floodlight or the sun would be in a good photograph
    this.focus(at(S - 4, 5.5, 0), 20); at(S + shot.key[0], shot.key[1], shot.key[2], this.sun.position); this.cheer(t * 0.5, 0.6);
    this.clods.visible = false;
  }
  // The replay: from the stands, level with the line, looking down a little. Follows the first of the two horses until the line.
  beside(cam, s) {
    const F = TRACK.len, tall = cam.aspect < 1, lag = Math.min(0, s - F) * (tall ? 0.95 : 0.75); cam.fov = tall ? 60 : 37; at(F - (tall ? 2 : 1) + lag, TRACK.width + (tall ? 4 : 7.6), tall ? 3.6 : 4.4, cam.position); cam.lookAt(at(F - (tall ? 1.6 : 0.4) + lag, 3, tall ? 1.7 : 2.6)); cam.updateProjectionMatrix();
  }
  // Poses the horses for the replay or the photo with the nose, not the middle of the horse, on the position the rules timed.
  poseAt(horses, dt) { horses.forEach((h, i) => { const m = this.horses[i]; m.root.visible = true; m.pose({ ...h, done: 0 }, dt); m.pose({ ...h, done: 0, s: h.s - m.nose() }, 0); }); }
  // The photo. A real one films only the line, so anything standing still smears into stripes and each horse is drawn as it crosses.
  // order: every finisher, first to last. photo: from contested(). horses: how each one was running as it reached the line. Draws into the current viewport.
  photo(cam2, { order, photo, horses, title, metres = 9.4, line = 0.36 }) {
    const need = photo.gap * 17 + 1.6 || 0; if (metres * (1 - line) < need) { line = 0.2; metres = Math.max(metres, need / (1 - line)); } // both horses of the finish are in the picture, however wide it was
    const L = this.L, P = this.photoScene = new THREE.Scene(), list = strip(order, photo, metres, 3.2), high = metres * cam2.h / cam2.w, keep = [], band = Math.min(0.65, high * 0.14);
    P.add(new THREE.HemisphereLight('#ffffff', '#6d7a55', 1.5)); const sun = new THREE.DirectionalLight('#fff6e6', 2.6); sun.position.set(-3, 9, 7); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.1, far: 40 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05; P.add(sun); P.environment = this.scene.environment; P.environmentIntensity = 0.35;
    // stripes: one colour for each distance from the rail, because the line itself never moves
    const c = document.createElement('canvas'); c.width = 4; c.height = 1024; const x = c.getContext('2d'); let q = 23; const R = () => (q = (q * 48271) % 2147483647) / 2147483647, col = new THREE.Color(), T0 = new THREE.Color('#587f34'); for (let k = 0; k < 1024; k++) { const pale = R() < 0.06; col.copy(T0).offsetHSL((R() - 0.5) * 0.03, pale ? -0.12 : 0, pale ? 0.2 : (R() - 0.62) * 0.16); x.fillStyle = '#' + col.getHexString(); x.fillRect(0, k, 4, 1); }
    const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace; const W = 70, gr = new THREE.Mesh(new THREE.PlaneGeometry(60, W), new THREE.MeshStandardMaterial({ map: st, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0, 5); gr.receiveShadow = true; P.add(gr);
    // the board beyond the rail, with the course and the date over and over
    const b = document.createElement('canvas'); b.width = 512; b.height = 128; const y = b.getContext('2d'); y.fillStyle = '#f2e64a'; y.fillRect(0, 0, 512, 128); y.fillStyle = '#20231c'; y.fillRect(0, 66, 512, 62); y.font = '800 46px Nunito, "Happy Valley TC", "Noto Sans CJK HK", sans-serif'; y.textBaseline = 'middle'; y.textAlign = 'center'; y.fillText(title[0], 256, 36, 490); y.fillStyle = '#f2e64a'; y.fillText(title[1], 256, 99, 490);
    const bt = new THREE.CanvasTexture(b); bt.colorSpace = THREE.SRGBColorSpace; bt.wrapS = THREE.RepeatWrapping; bt.repeat.x = 60 / (band * 4); bt.anisotropy = 8; const bm = new THREE.Mesh(new THREE.PlaneGeometry(60, band), new THREE.MeshBasicMaterial({ map: bt }));  P.add(bm);
    // horses run to the left, as seen from the stands: nearer to the camera is lower in the picture
    // Tilted so that both horses of the close finish fit under the board, however far apart they ran.
    const pair = [photo.first, photo.second].map(i => horses[i].x), far = Math.min(...pair), wide = Math.max(...pair) - far, tilt = Math.asin(Math.max(0.1, Math.min(0.42, (high - band - 2.75) / Math.max(0.1, wide)))), up = z => -z * Math.sin(tilt);
    const top = up(far) + 2.32 * Math.cos(tilt) + 0.12, foot = up(far + wide) - 0.1, spare = high - band - (top - foot), mid = top + Math.max(0, spare) * 0.45 + band - high / 2; // height of the middle of the picture, measured across the view
    const cam = new THREE.OrthographicCamera(-metres * line, metres * (1 - line), high / 2, -high / 2, 0.1, 200), n = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt)), v = new THREE.Vector3(0, Math.cos(tilt), -Math.sin(tilt)), C = v.clone().multiplyScalar(mid); cam.position.copy(C).addScaledVector(n, 90); cam.lookAt(C);
    bm.position.copy(C).addScaledVector(v, high / 2 - band / 2); bm.rotation.x = -tilt; bm.renderOrder = -1; bm.material.depthTest = bm.material.depthWrite = false; gr.renderOrder = -2;
    for (const o of list) { const m = this.horses[o.i], h = horses[o.i], was = m.root.parent; keep.push([m, was]); m.root.visible = true; m.pose({ ...h, done: 0, vx: 0, effort: 3 }, 1); const nose = m.nose(); P.add(m.root); m.root.rotation.set(0, -Math.PI / 2, 0); m.root.position.set(o.d + nose, 0, h.x); }
    this.r.render(P, cam); for (const [m, was] of keep) was.add(m.root); st.dispose(); bt.dispose(); return { line, list };
  }
  // ---- the finish as television shows it: the winning post behind the line, with flowers between the feet of the arch ----
  tvFinish(R, F, out, put) {
    const box = (w, h, d, color, s, x, y, glow = 0) => { const m = put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity: glow })), s, x, y); m.castShadow = true; return m; };
    box(1.0, 6.6, 0.5, '#8b917a', F, -2.1, 3.3); box(0.56, 3.1, 0.1, '#ff9c1a', F, -1.82, 4.75, NIGHT ? 0.75 : 0.25); box(0.56, 2.7, 0.1, '#17120f', F, -1.82, 1.65); box(1.25, 0.22, 0.7, '#e9ece8', F, -2.1, 6.7);
    const cols = ['#e3242b', '#e3242b', '#f48fb1', '#f48fb1', '#5f7fe6', '#5f7fe6', '#f7a8c4', '#f7a8c4'], fl = []; for (let s = F - 3.6; s <= F + 3.6; s += 0.24) if (Math.abs(s - F) > 0.75) cols.forEach((c, k) => fl.push({ p: at(s + R() * 0.12, -7.1 - k * 0.17, 0.34 + k * 0.17 + R() * 0.05), k: 0.75 + R() * 0.35, c }));
    this.inst(new THREE.IcosahedronGeometry(0.17, 0), this.mat({ color: '#ffffff', flatShading: true }), fl, false); for (const k of [-1, 1]) box(3.1, 0.34, 0.5, '#2c6b4a', F + k * 2.2, -6.95, 0.17);
  }
  // The line across the turf, the metres painted before it, and the last 100 m of the rail in light blue.
  tvTurf() {
    const F = TRACK.len, W = TRACK.width, a = rail(F).a, S = this.scene, white = this.mat({ color: '#f4f7ee', roughness: 0.9 }), flat = (w, l, m, s, x, y = 0.014) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); const q = new THREE.Mesh(g, m); q.position.copy(at(s, x, y)); q.rotation.y = rail(s).a; q.receiveShadow = true; S.add(q); return q; };
    flat(W + 0.6, 0.3, white, F, W / 2 + 0.1); const marks = [200, 150, 100, 50], c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 800 112px Nunito, sans-serif'; marks.forEach((m, k) => { x.save(); x.translate(256, k * 128 + 66); x.scale(1.5, 1); x.fillText(`${m}m`, 0, 0); x.restore(); x.fillRect(0, k * 128, 512, 7); });
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const P = [], U = [], I = [], v = new THREE.Vector3(); marks.forEach((m, k) => { const s = F - m, n = k * 4; for (const [ds, X, u, w] of [[4.6, 4.5, 0, k + 1], [4.6, W, 1, k + 1], [0, W, 1, k], [0, 4.5, 0, k]]) { at(s + ds, X, 0.016, v); P.push(v.x, v.y, v.z); U.push(u, 1 - w / 4); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); S.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#eef4e2', alphaMap: null, map: t, transparent: true, opacity: 0.8, roughness: 0.95, side: THREE.DoubleSide, depthWrite: false })));
    const pts = []; for (let s = F - 100; s <= F - 0.6; s += 4) pts.push(at(s, -0.2, 1.05)); S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.078, 6), this.mat({ color: '#7fd8f2', roughness: 0.35 })));
  }
  // One mesh for many copies. offTV: things the big screen can do without.
  inst(geo, mat, list, cast = true) { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((q, i) => { o.position.copy(q.p); o.rotation.set(q.rx || 0, q.ry || 0, 0, 'YXZ'); const k = q.k || 1; Array.isArray(k) ? o.scale.set(...k) : o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (q.c) m.setColorAt(i, new THREE.Color(q.c)); }); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); return m; }
  build(R) {
    const L = this.L, S = this.scene, W = TRACK.width, V = (s, x, y) => at(s, x, y), a = s => rail(s).a;
    const gm = this.mat({ color: L.out, roughness: 1 }), disk = new THREE.Shape().absarc(0, 0, 1300, 0, 2 * Math.PI);
    // Where the course dips below flat ground, cut a hole in the ground, or it would cover the track.
    const low = []; for (let s = START; s <= END; s += 5) if (Math.min(TK.height(CO, s - 10), TK.height(CO, s), TK.height(CO, s + 10)) < -0.001) low.push(s); if (low.length) { const q = []; for (const k of low) q.push(at(k, EDGE[0] - SIDE + 0.5)); for (const k of low.reverse()) q.push(at(k, W + EDGE[1] + SIDE - 0.5)); disk.holes.push(new THREE.Path(q.map(p => new THREE.Vector2(p.x, -p.z)))); }
    const gd = new THREE.Mesh(new THREE.ShapeGeometry(disk, 48), gm); gd.rotation.x = -Math.PI / 2; gd.position.y = -0.06; gd.receiveShadow = true; S.add(gd);
    this.strip(-0.6, W + 1, 0, L.turf[0], { bands: L.turf[1], grain: 1 }); this.strip(-9, -0.6, -0.02, L.infield, { grain: 1 }); HV ? this.strip(-16, -9, 0.0, L.dirt) : (this.strip(-16, -9, -0.02, L.infield), this.strip(-30, -16, 0.0, L.dirt)); this.strip(W + 1, W + 9, -0.02, L.infield, { grain: 1 }); this.strip(W + 9, W + 15, -0.01, HV ? (NIGHT ? '#6d5f63' : '#b8a69e') : L.infield, { s0: HV ? TRACK.len - 345 : START }); // at Sha Tin a dirt track runs inside the turf
    if (CO.hills.length) { this.skirt(EDGE[0], EDGE[0] - SIDE, L.infield); this.skirt(W + EDGE[1], W + EDGE[1] + SIDE, L.out); }
    const path = []; for (let s = START; s <= END; s += 10) path.push(at(s, 0));
    const near = (x, z) => { let m = 1e9; for (const p of path) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); }; // metres to the nearest point of the rail
    const { seats, trees, lap, inner } = surround(this, { course: CO, night: NIGHT, look: L, R, near, ground, tv: this.tv, inst: (...q) => this.inst(...q), mat: q => this.mat(q) }); this.inner = inner; this.finish(R);
    // running rails
    const post = [], cap = []; for (let s = START; s < END; s += 2.5) { post.push({ p: V(s, -0.2, 0.5), ry: a(s) }); post.push({ p: V(s, W + 0.6, 0.5), ry: a(s) }); }
    if (!HV) for (let s = START; s < END; s += 6) for (const x of [-16.2, -30.2]) post.push({ p: V(s, x, 0.5), ry: a(s) });
    const rm = this.mat({ color: L.rail, roughness: 0.35 }); this.inst(this.tv ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.34, -0.53], [-0.31, 0], [-0.12, 0.42], [0, 0.53]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 4, 0.045, 5) : new THREE.CylinderGeometry(0.035, 0.045, 1.05, 5, 1, true), rm, post);
    for (const x of HV ? [-0.2, W + 0.6] : [-0.2, W + 0.6, -16.2, -30.2]) { const pts = []; for (let s = START; s <= END; s += 5) pts.push(V(s, x, 1.05)); const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), x < -1 ? 160 : 320, 0.06, x < -1 ? 4 : 6), rm); t.castShadow = x > -1; S.add(t); }
    // distance poles
    const pole = [], ball = []; for (let s = TRACK.len - 800; s < TRACK.len; s += 200) for (let k = 0; k < 6; k++) pole.push({ p: V(s, -1.1, 0.35 + k * 0.5), c: k % 2 ? '#ffffff' : '#e2483d' }); this.inst(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 10), this.mat({ color: '#ffffff' }), pole);
    for (let s = TRACK.len - 800; s < TRACK.len; s += 200) ball.push({ p: V(s, -1.1, 3.3), c: '#ffd23f' }); this.inst(new THREE.SphereGeometry(0.22, 14, 10), this.mat({ color: '#ffffff' }), ball);
    // the sprint point: a tall orange post inside the rail, on the riders' right
    const o1 = V(TRACK.len - TRACK.sprint, 1).sub(V(TRACK.len - TRACK.sprint, 0)), G = this.sprintPost = new THREE.Group(), stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 7, 12), this.mat({ color: '#ffffff' })); stem.position.y = 3.5; stem.castShadow = true;
    this.sprintFace = new THREE.MeshStandardMaterial({ map: sign(this.words.sprint, '#ff8a2a', '#ffffff'), roughness: 0.5, emissive: '#ff8a2a', emissiveIntensity: L.glow * 0.4 }); const om = this.mat({ color: '#ff8a2a' }), bd = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.5, 0.3), om), lettering = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.5), this.sprintFace); lettering.position.set(0, 6.1, -0.16); lettering.rotation.y = Math.PI; bd.position.set(0, 6.1, 0); bd.castShadow = true; G.add(stem, bd, lettering);
    const ball2 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), om); ball2.position.y = 7.3; G.add(ball2); G.position.copy(V(TRACK.len - TRACK.sprint, -3.6)); G.rotation.y = a(TRACK.len - TRACK.sprint) + 0.18; S.add(G);
    // finish line squares
    if (this.tv) this.tvTurf(); else { const sq = []; for (let i = 0; i < 30; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) sq.push({ p: V(TRACK.len + j * 0.5, 0.05 + i * 0.5, 0.012), ry: a(TRACK.len) }); const pg = new THREE.PlaneGeometry(0.5, 0.5); pg.rotateX(-Math.PI / 2); this.inst(pg, this.mat({ color: '#ffffff' }), sq, false); }
    // the crowd on the lower terraces. The rows higher up are drawn as part of the grandstand
    const body = [], head = [], cols = ['#e2483d', '#2f7fe0', '#ffd23f', '#1f9e78', '#ef6fae', '#ffffff', '#ff8a2a', '#6a4bd1', '#26303f'], skin = ['#f1c39b', '#c98d62', '#8a5a3c', '#f6d2b0'];
    for (const q of seats) for (let d = q.to + 2; d < q.from - 1; d += HV ? 1.15 : 1.35) if (R() < 0.8) { const zz = TRACK.len - d + R() * 0.4; body.push({ p: V(zz, q.x, 0).setY(q.y + 0.45), c: cols[R() * 9 | 0] }); head.push({ p: V(zz, q.x, 0).setY(q.y + 1.08), c: skin[R() * 4 | 0] }); }
    const stand = body.length; // the first ones sit in the stands, far away
    for (let s = TRACK.len - 340; s < TRACK.len + 40; s += 0.9) for (let k = 0; k < 3; k++) if (R() < 0.62) { const x = W + 10 + k * 1.3 + R(), c = cols[R() * 9 | 0]; body.push({ p: V(s, x, 0.55), c }); head.push({ p: V(s, x, 1.22), c: skin[R() * 4 | 0] }); }
    const back = at(TRACK.len, 1).sub(at(TRACK.len, 0)).multiplyScalar(0.075), hair = head.map((q, i) => ({ p: q.p.clone().add(back).setY(q.p.y + 0.05), c: ['#1c1714', '#2a201b', '#15151a', '#3a2a20', '#f4f4f0', '#24408e', '#231a16'][i * 7 % 11 < 9 ? [0, 1, 2, 3, 6][i % 5] : 4 + i % 2] }));
    const white = o => this.mat({ color: '#ffffff', ...o }), pick = (l, k, far) => l.filter((_, i) => i % 3 === k && (i < stand) === far); this.crowd = [0, 1, 2].map(k => [ // three groups that bounce in turn
      this.inst(new THREE.CapsuleGeometry(0.27, 0.45, 1, 5), white(), pick(body, k, true), false), this.inst(new THREE.IcosahedronGeometry(0.24, 0), white(), pick(head, k, true), false),
      this.inst(new THREE.CapsuleGeometry(0.27, 0.45, 1, 6), white(), pick(body, k, false), false), this.inst(new THREE.SphereGeometry(0.22, 6, 4), white(), pick(head, k, false), false), this.inst(new THREE.SphereGeometry(0.24, 5, 3), white({ roughness: 0.9 }), pick(hair, k, false), false)]);
    // trees, hedges, hills
    const blob = [], tr = [], put = (q, s, x, k) => { const p = new THREE.Vector3(q.x, ground(s, x), q.z), c = L.leaf[R() < 0.12 ? 2 : R() * 2 | 0]; tr.push({ p: p.clone().add(new THREE.Vector3(0, 1.3 * k, 0)), k }); for (const [dx, dy, dz, q] of [[0, 3.9, 0, 1.75], [0.9, 3.0, 0.5, 1.2], [-0.9, 3.1, -0.4, 1.25], [0.1, 4.9, 0.2, 1.1]].slice(0, Math.abs(x) > 34 ? 3 : 4)) blob.push({ p: p.clone().add(new THREE.Vector3(dx * k, dy * k, dz * k)), k: q * k, c, ry: R() * 6 }); };
    for (const [d, x, k] of trees) { const p = lap(d, x); if (near(p.x, p.z) > 22) put(p, TRACK.len - d, x, k); }
    this.inst(new THREE.IcosahedronGeometry(1, 1), this.mat({ color: '#ffffff', flatShading: true, roughness: 0.9 }), blob, false); this.inst(new THREE.CylinderGeometry(0.2, 0.3, 2.8, 8), this.mat({ color: L.trunk }), tr);
    const hd = [], hx = HV ? -18.2 : -32; for (let s = START; s < END; s += 6.2) hd.push({ p: V(s, hx).setY(ground(s, hx) + 0.45), ry: a(s), rx: -TK.slope(CO, s), k: [1.5, 1, 6.1] }); this.inst(new THREE.BoxGeometry(1, 1, 1), this.mat({ color: L.leaf[0], roughness: 1 }), hd);
    const fl = []; for (let s = TRACK.len - 440; s < TRACK.len - 14; s += 0.42) fl.push({ p: V(s + R() * 0.4, -4 - R() * 1.8, 0.07), k: 0.35 + R() * 0.4, c: ['#ff6f8f', '#ffd23f', '#ffffff', '#ff8a2a'][Math.floor((s - TRACK.len + 440) / 18) % 4] }); this.inst(new THREE.IcosahedronGeometry(0.24, 0), this.mat({ color: '#ffffff', flatShading: true }), fl, false);
    // clouds, by day only
    if (!L.cloud) return;
    const cl = []; for (let i = 0; i < 22; i++) { const an = R() * 6.283, d = 420 + R() * 420, p = new THREE.Vector3(95 + Math.cos(an) * d, 120 + R() * 130, 260 + Math.sin(an) * d); for (let k = 0; k < 6; k++) { const q = 16 + R() * 18; cl.push({ p: p.clone().add(new THREE.Vector3((k - 2.5) * 19, R() * 10, R() * 18)), k: [q * 1.3, q * 0.62, q] }); } }
    const cm = new THREE.MeshStandardMaterial({ color: L.cloud, roughness: 1, fog: false, emissive: L.cloud, emissiveIntensity: 0.55 }); this.inst(new THREE.SphereGeometry(1, 16, 10), cm, cl, false);
  }
  update(race, dt, kick) {
    this.clods.visible = true;
    const t = race.t, o = this.o = this.o || new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
    race.horses.forEach((h, i) => { const m = this.horses[i], p = m.pose(h, dt, kick?.i === i ? kick.k : 0), k = Math.floor(h.ph * 2); if (this.last[i] !== k && h.v > 10) { this.last[i] = k; const a = rail(h.s).a; for (let n = 0; n < 3; n++) { const c = this.cl[this.ci = (this.ci + 1) % 160]; c.l = 0.8; c.p.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.1, 0)); const sp = h.v * 0.35; c.v.set(Math.sin(a) * sp + (Math.random() - 0.5) * 2, 2.4 + Math.random() * 2.2, Math.cos(a) * sp + (Math.random() - 0.5) * 2); } } });
    this.cl.forEach((c, i) => { if (c.l > 0) { c.l -= dt; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); } o.position.copy(c.l > 0 ? c.p : up.clone().multiplyScalar(-9)); o.rotation.set(c.l * 9, c.l * 7, 0); o.scale.setScalar(0.6 + (i % 5) * 0.22); o.updateMatrix(); this.clods.setMatrixAt(i, o.matrix); }); this.clods.instanceMatrix.needsUpdate = true;
    const near = Math.max(0.15, Math.min(1, (race.order[0].s - 520) / 250)); this.crowd.forEach((g, k) => g.forEach(m => { m.position.y = Math.abs(Math.sin(t * 5.2 + k * 1.1)) * 0.28 * near; }));
  }
  setWords(words) { this.words = words; this.sprintFace.map.dispose(); this.sprintFace.map = sign(words.sprint, '#ff8a2a', '#ffffff'); this.sprintFace.needsUpdate = true; } // after a change of language
  light(h, wide) { const p = at(h.s + (wide ? 4 : 9), h.x, 0), d = this.L.sun[2], q = wide ? 32 : 22, sc = this.sun.shadow.camera; if (sc.right !== q) { Object.assign(sc, { left: -q, right: q, top: q, bottom: -q }); sc.updateProjectionMatrix(); } this.sun.target.position.copy(p); this.sun.position.set(p.x + d[0], p.y + d[1], p.z + d[2]); if (d[1] < 40) this.sun.position.y = d[1] + 6; this.sky.position.set(p.x, 0, p.z); }
  clear(cam, race, me) { race.horses.forEach((h, i) => { const r = this.horses[i].root; r.visible = h === me || r.position.distanceTo(cam.position) > 4.3; }); }
  focus(p, span) { const sc = this.sun.shadow.camera, d = this.L.sun[2]; if (sc.right !== span) { Object.assign(sc, { left: -span, right: span, top: span, bottom: -span }); sc.updateProjectionMatrix(); } this.sun.target.position.copy(p); this.sun.position.set(p.x + d[0], p.y + d[1] + (d[1] < 40 ? 6 : 0), p.z + d[2]); this.sky.position.set(p.x, 0, p.z); }
  cheer(t, near) { this.crowd.forEach((g, k) => g.forEach(m => { m.position.y = Math.abs(Math.sin(t * 5.2 + k * 1.1)) * 0.28 * near; })); }
  dispose() { this.rt.dispose(); this.scene.environment?.dispose(); this.scene.traverse(o => { if (!o.geometry) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const k of ['map', 'emissiveMap']) m[k]?.dispose(); m.dispose(); } }); }
  aim(cam, h, dt, snap, wide = 0) { // right behind the horse, a little above the rider's cap
    const k = snap ? 1 : Math.min(1, dt * 7), back = 5.6, hi = 3.2, x = h.x * 0.94 + 0.35, T = at(h.s + 7, h.x * 0.97 + 0.15, 1.25);
    cam.userData.x = snap || cam.userData.x === undefined ? x : cam.userData.x + (x - cam.userData.x) * k; at(h.s - back, cam.userData.x, hi, cam.position); const lv = at(h.s, 0, 0).y; T.y = lv + 1.25 + (T.y - lv - 1.25) * 0.35; cam.position.y = lv + hi + (cam.position.y - lv - hi) * 0.35; cam.lookAt(T);
    const f = 50 + Math.max(0, h.v - 15) * 2.6 + (cam.aspect < 1.1 ? 9 : 0) + wide; cam.fov += (f - cam.fov) * (snap ? 1 : Math.min(1, dt * 2)); cam.updateProjectionMatrix();
  }
}
