// What stands around the two racecourses: grandstands, city, hills, water, and what is inside the track.
// Each place is drawn in a handful of meshes. Walls carry no pictures: a small shader draws the windows, sharp at any distance, and lights some of them at night.
import * as THREE from 'three';
import * as TK from '../shared/track.js';
import { COURSES } from '../shared/race.js';
import { SIGNS } from './text.js';

const LAPS = { valley: COURSES.valley1650, shatin: { len: 1899, lap: 1899, bends: [{ from: 17, len: 502, angle: Math.PI }, { from: 966, len: 502, angle: Math.PI }] } }; // all the way round. No race at Sha Tin does that yet
export const KIND = { plain: 0, flats: 1, glass: 2, ribbon: 3, room: 4, lamp: 5, slats: 6, soffit: 7 };

// The whole lap in the frame of the course being shown: d metres before the finish (below 0: after it), x metres out from the rail. a: the way the track points there.
export function lapOf(course) {
  const LAP = LAPS[course.place], A = TK.rail(LAP, LAP.len), B = TK.rail(course, course.len), t = B.a - A.a, c = Math.cos(t), s = Math.sin(t);
  return (d, x = 0) => { const q = TK.rail(LAP, LAP.len - ((d % LAP.lap) + LAP.lap) % LAP.lap), X = q.X + Math.cos(q.a) * x - A.X, Z = q.Z - Math.sin(q.a) * x - A.Z; return { x: B.X + X * c + Z * s, z: B.Z - X * s + Z * c, a: q.a + t }; };
}

// Walls, roofs and balconies, all in one mesh.
class Blocks {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.cell = []; this.info = []; this.idx = []; this.n = 0; this.t = new THREE.Color(); }
  // Four corners in order round the face, the way it faces, and which windows it shows: from u0, v0 at the first corner to u1, v1 at the third.
  quad(a, b, c, d, n, colour, { kind = 0, seed = 0, lit = 0, tint = 0 } = {}, [u0, v0, u1, v1] = [0, 0, 1, 1]) {
    const k = this.n, t = this.t.set(colour); for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [d, u0, v1]]) { this.pos.push(...p); this.nor.push(...n); this.col.push(t.r, t.g, t.b); this.cell.push(u, v); this.info.push(kind, seed, lit, tint); }
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], out = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] > 0;
    out ? this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3) : this.idx.push(k, k + 2, k + 1, k, k + 3, k + 2); this.n += 4;
  }
  // A block standing at x, z, turned by ry: w across, deep along, from y0 to y1.
  box(x, z, ry, w, deep, y0, y1, colour, o = {}) {
    const S = Math.sin(ry), C = Math.cos(ry), at = (p, q, y) => [x + C * p + S * q, y, z - S * p + C * q], W = w / 2, D = deep / 2, { bay = 3.2, floor = 3.1, top = colour } = o, nf = Math.max(1, Math.round((y1 - Math.max(0, y0)) / floor)), v0 = y0 < 0 ? y0 / floor : 0;
    const side = (p0, q0, p1, q1, n, size) => this.quad(at(p0, q0, y0), at(p1, q1, y0), at(p1, q1, y1), at(p0, q0, y1), n, colour, o, [0, v0, Math.max(1, Math.round(size / bay)), nf]);
    side(-W, D, W, D, [S, 0, C], w); side(W, -D, -W, -D, [-S, 0, -C], w); side(W, D, W, -D, [C, 0, -S], deep); side(-W, -D, -W, D, [-C, 0, S], deep);
    this.quad(at(-W, -D, y1), at(W, -D, y1), at(W, D, y1), at(-W, D, y1), [0, 1, 0], top);
  }
  // A shape pulled along the lap. Each part of its outline goes from [x, y] to [x, y], with the outside on the left. rise: extra height of the ground. skip: leave this bit out.
  sweep(lap, d0, d1, step, parts, { rise = () => 0, skip = () => false } = {}) {
    const N = Math.max(1, Math.round(Math.abs(d1 - d0) / step)), L = (d1 - d0) / N;
    for (let i = 0; i < N; i++) { const da = d0 + i * L, db = da + L, pa = lap(da), pb = lap(db); if (skip(da) || skip(db)) continue;
      const P = (p, d, x, y) => [p.x + Math.cos(p.a) * x, y + rise(d, x), p.z - Math.sin(p.a) * x];
      for (const { a, b, c, bay = 3.2, floors = 1, ...o } of parts) { const nx = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nx, ny), n = [Math.cos(pa.a) * nx / l, ny / l, -Math.sin(pa.a) * nx / l]; this.quad(P(pa, da, ...a), P(pb, db, ...a), P(pb, db, ...b), P(pa, da, ...b), n, c, o, [Math.abs(da - d0) / bay, 0, Math.abs(db - d0) / bay, floors]); } }
  }
  mesh(material) { const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['cell', this.cell, 2], ['info', this.info, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(this.idx); const m = new THREE.Mesh(g, material); m.frustumCulled = false; return m; }
}

const HASH = 'float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}';
const withCells = (m, night, colour, glow = '') => { m.onBeforeCompile = s => {
  s.uniforms.night = { value: night ? 1 : 0 };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;attribute vec4 info;varying vec2 vCell;varying vec4 vInfo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell=cell;vInfo=info;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vCell;varying vec4 vInfo;uniform float night;vec3 shine;${HASH}`).replace('#include <color_fragment>', `#include <color_fragment>\nshine=vec3(0.);${colour}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=shine;${glow}`); };
  m.customProgramCacheKey = () => colour; return m; };

// A window is a box inside its cell. When cells shrink to a dot or so, blend to their average, or a far wall would flicker.
const WALLS = `
{ float k=vInfo.x; if(k>.5){ vec2 id=floor(vCell),f=vCell-id,w=max(fwidth(vCell),vec2(1e-4)); float far=clamp((max(w.x,w.y)-.3)*2.2,0.,1.);
  vec4 b=k<1.5?vec4(.16,.84,.26,.8):k<2.5?vec4(.05,.95,.16,.97):k<3.5?vec4(-.2,1.2,.34,.84):k<4.5?vec4(.06,.94,.0,.9):vec4(0.);
  vec2 e=min(w*.75,vec2(.5)); float gx=smoothstep(b.x-e.x,b.x+e.x,f.x)-smoothstep(b.y-e.x,b.y+e.x,f.x),gy=smoothstep(b.z-e.y,b.z+e.y,f.y)-smoothstep(b.w-e.y,b.w+e.y,f.y);
  if(k>2.5&&k<3.5)gx=1.; if(k<1.5)gx*=1.-(smoothstep(.45-e.x,.45+e.x,f.x)-smoothstep(.55-e.x,.55+e.x,f.x))*(1.-far);
  float mean=(min(b.y,1.)-max(b.x,0.))*(b.w-b.z),g=mix(clamp(gx*gy,0.,1.),mean,far);
  float on=step(hash(id+vInfo.y*vec2(17.,31.)),vInfo.z*.74),h2=hash(id*1.7+vInfo.y+9.),part=mix(on,vInfo.z*.42,far);
  if(k<5.5&&k>4.5){shine=vec3(1.,.95,.84)*mix(.35,2.3,night);}
  else if(k>6.5){shine=diffuseColor.rgb*mix(vec3(.3),vec3(1.,.74,.4)*1.15,night);}
  else if(k>5.5){float s=smoothstep(.5-e.y,.5+e.y,f.y);diffuseColor.rgb*=mix(.62,1.,mix(s,.5,far));shine=diffuseColor.rgb*.16;}
  else if(k>3.5){ vec3 dayRoom=mix(vec3(.10,.16,.2),vec3(.3,.4,.46),f.y); float lamp=.55+.45*h2; vec3 gold=vec3(1.,.66,.27)*(.45+.75*f.y)*lamp; diffuseColor.rgb=mix(diffuseColor.rgb,mix(dayRoom,vec3(.12,.08,.04),night),g); shine=(gold*night*1.25+vec3(1.,.72,.38)*.1*(1.-night))*g; }
  else { if(k<1.5)diffuseColor.rgb*=mix(.86+.14*step(.5,fract(id.x*.5+.01)),.93,far)*mix(1.-.16*(1.-smoothstep(.06-e.y,.06+e.y,f.y)),.985,far);
    vec3 pane=mix(vec3(.09,.13,.19),vec3(.10,.24,.29),vInfo.w); pane=mix(pane,vec3(.42,.62,.80),(.16+.34*clamp(vCell.y/42.,0.,1.))*(k<2.5&&k>1.5?1.:.6)); pane*=.82+.36*mix(h2,.5,far); pane=mix(pane,vec3(.012,.02,.05),night);
    diffuseColor.rgb=mix(diffuseColor.rgb,pane,g); vec3 warm=h2<.62?vec3(1.,.72,.36):h2<.86?vec3(1.,.9,.7):vec3(.62,.8,1.); shine=mix(warm,vec3(.98,.79,.51),far)*part*g*night*(.42+.5*h2); } } }`;
// A row of people behind a rail: one in most cells, a body and a head.
const PEOPLE = `
{ vec2 id=vec2(floor(vCell.x),vInfo.y),f=vec2(fract(vCell.x)-.5,vCell.y); float a=hash(id),b=hash(id+3.7),c=hash(id+8.1); f.x+=(b-.5)*.2; f.y+=c*.12; vec2 h=vec2(f.x*.62,f.y-.78); bool head=dot(h,h)<.0225,body=abs(f.x)<.34&&f.y<.66; if(a>.84||!(head||body))discard;
  vec3 coat=b<.16?vec3(.75,.06,.05):b<.32?vec3(.03,.2,.75):b<.44?vec3(.9,.6,.05):b<.56?vec3(.02,.35,.2):b<.74?vec3(.9):b<.86?vec3(.03,.04,.06):vec3(.3,.08,.55); vec3 skin=c<.5?vec3(.85,.52,.33):c<.8?vec3(.56,.27,.12):vec3(.2,.09,.04);
  diffuseColor.rgb=head?(h.y>.04?vec3(.012):skin):coat; shine=diffuseColor.rgb*vec3(1.,.8,.5)*.22*night; }`;

// A sheet of signs, one row each: the lettering glows at night. No real brand appears.
function signSheet() {
  const sheet = [...SIGNS.wide, ...SIGNS.towers], c = document.createElement('canvas'); c.width = 1024; c.height = sheet.length * 128; const x = c.getContext('2d'), inks = ['#ff4a3d', '#ffd23f', '#4fd2ff', '#ffffff', '#ff8a2a', '#7dff9a', '#ff6fc0', '#ffe9b0'];
  x.fillStyle = '#0c1226'; x.fillRect(0, 0, 1024, c.height); x.textAlign = 'center'; x.textBaseline = 'middle';
  sheet.forEach((t, k) => { const y = k * 128, wide = k < SIGNS.wide.length; if (wide) { x.fillStyle = '#f3ead0'; x.fillRect(0, y, 1024, 128); } x.fillStyle = wide ? '#24408e' : inks[k % 8]; let px = 104; const F = q => `400 ${q}px "Titan One", "Happy Valley TC", sans-serif`, fit = wide ? 960 : 480; x.font = F(px); while (x.measureText(t).width > fit) x.font = F(px -= 6); x.fillText(t, wide ? 512 : 256, y + 70); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function pitchSheet() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#b8483c'; x.fillRect(0, 0, 256, 512); for (let k = 0; k < 10; k++) { x.fillStyle = k % 2 ? '#2f9a55' : '#35a45d'; x.fillRect(16, 16 + k * 48, 224, 48); }
  x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.strokeRect(28, 28, 200, 456); x.beginPath(); x.moveTo(28, 256); x.lineTo(228, 256); x.stroke(); x.beginPath(); x.arc(128, 256, 34, 0, 7); x.stroke(); for (const y of [28, 484]) { x.beginPath(); x.arc(128, y, 58, y < 99 ? 0 : Math.PI, y < 99 ? Math.PI : 2 * Math.PI); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function glowTexture() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.14, 'rgba(235,243,255,.75)'); g.addColorStop(0.42, 'rgba(180,205,255,.2)'); g.addColorStop(1, 'rgba(140,170,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }


// Everything both places share: the frame of the course, ways to build a tower, and what to do with the finished lists.
function kit(world, { course, night, look, R, near, ground, inst, mat, tv }) {
  const lap = lapOf(course), size = LAPS[course.place].lap, S = world.scene, B = new Blocks(), people = new Blocks(), heading = lap(0).a, rnd = (a, b) => a + R() * (b - a), any = l => l[R() * l.length | 0];
  const at = (d, x, y = 0) => { const p = lap(d, x); return new THREE.Vector3(p.x, y, p.z); }, rise = (d, x) => ground(course.len - d, x);
  const mid = [0, 0]; for (let k = 0; k < 40; k++) { const p = lap(k / 40 * size); mid[0] += p.x / 40; mid[1] += p.z / 40; }
  const part = (x, z, a) => { const X = x - mid[0], Z = z - mid[1]; return (X * Math.sin(a) + Z * Math.cos(a)) / Math.hypot(X, Z); };
  const ahead = (x, z) => part(x, z, heading), across = (x, z) => part(x, z, heading - Math.PI / 2); // from the middle of the track. ahead, 1: straight on past the finish. across, 1: the far side from the grandstand
  const tone = new THREE.Color(), deep = new THREE.Color('#1c2c5c'), wall = (c, k = 0.13) => night ? '#' + tone.set(c).multiplyScalar(k).lerp(deep, 0.22).getHexString() : c; // the city is far from the floodlights
  const lit = c => night ? '#' + tone.set(c).multiplyScalar(0.72).getHexString() : c;
  const seed = () => R() * 90 | 0, face = (x, z) => Math.atan2(mid[0] - x, mid[1] - z), taken = [], free = (x, z, r, gap = 40) => { if (near(x, z) < gap + r || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + r)) return false; taken.push([x, z, r]); return true; };
  const boards = [], RIBS = ['#c98f79', '#b7a58c', '#ffffff', '#8fa6a8', '#d7a892'], LOW = ['#f7f5ef', '#eef1f0', '#e4ece9', '#f2e8d8', '#f7f5ef', '#9fc3c4', '#b6533f', '#d9c39c'], GLASS = ['#7f95ab', '#5f7388', '#8fa3b0', '#44566e', '#6f8c96', '#a7a39b'];
  return { world, course, night, look, R, near, inst, mat, lap, size, S, B, people, heading, rnd, any, at, rise, mid, ahead, across, wall, lit, seed, face, free, boards,
    flats(x, z, ry, h, c, base = 0, rib = any(RIBS), w = rnd(20, 25)) { // a cross-shaped tower of homes, with ribs in a second colour
      const o = { kind: KIND.flats, seed: seed(), lit: 0.42, tint: R() * 0.6, bay: 3.1, floor: 3, top: wall('#8c8c86') }, y = base + h; c = wall(c); rib = wall(rib);
      B.box(x, z, ry, w, w * 0.42, base - 14, y, c, o); B.box(x, z, ry, w * 0.42, w, base - 14, y + 1.5, c, { ...o, seed: o.seed + 5 }); B.box(x, z, ry, w * 0.66, w * 0.66, base - 14, y - 2, rib, { ...o, kind: KIND.ribbon, seed: o.seed + 9 }); B.box(x, z, ry, 7, 7, y, y + 6, rib); },
    low(x, z, ry, w, deep, h, base = 0) {
      const c = any(LOW), dark = c === '#b6533f' || c === '#9fc3c4', o = { kind: any([KIND.flats, KIND.ribbon, KIND.flats]), seed: seed(), lit: 0.4, tint: R(), bay: 2.9, floor: 3, top: wall('#a9a9a2') };
      B.box(x, z, ry, w, deep, base - 9, base + h, wall(c), o); B.box(x + rnd(-3, 3), z + rnd(-3, 3), ry, w * 0.3, deep * 0.45, base + h, base + h + 3.4, wall(dark ? '#e9e4da' : '#c9cdc9')); if (R() < 0.5) B.box(x, z, ry, w * 0.34, deep + 1.4, base - 9, base + h - 3, wall(any(['#ffffff', '#d9c8b4', '#b9cdd0'])), { ...o, kind: KIND.ribbon, seed: o.seed + 3 }); },
    office(x, z, ry, h, sign = -1) {
      const c = any(GLASS), o = { kind: R() < 0.72 ? KIND.glass : KIND.ribbon, seed: seed(), lit: rnd(0.22, 0.5), tint: R(), bay: rnd(2.4, 4), floor: 3.8, top: wall('#5d6670') }, w = rnd(24, 36), q = rnd(22, 32), step = R();
      B.box(x, z, ry, w, q, -8, h, wall(c), o); if (step < 0.4) B.box(x, z, ry, w * 0.72, q * 0.72, h, h + rnd(8, 20), wall(c), o); else B.box(x, z, ry, w * 0.9, q * 0.9, h, h + 4, wall('#39434f')); if (R() < 0.35) B.box(x, z, ry, 0.9, 0.9, h, h + rnd(22, 40), wall('#c9d2da', 0.3));
      if (sign >= 0) boards.push({ x, z, ry, y: h + 2.5, w: w * 0.92, off: q / 2 + 0.4, k: sign }); },
    // Hills all round, in one mesh. high(x, z, r, angle): how high the ground is there.
    hills(high, r0, step, rough = 9) { const P = [], C = [], I = [], na = 120, nr = 13, c1 = new THREE.Color(look.hill[0]), c2 = new THREE.Color(look.hill[1]), c = new THREE.Color();
      for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const an = i / na * 2 * Math.PI, r = r0 + j * step + (j && j < nr ? (R() - 0.5) * step / 2 : 0), x = mid[0] + Math.sin(an) * r, z = mid[1] + Math.cos(an) * r, h = high(x, z), y = h + (j > 1 && h > 4 ? (R() - 0.5) * rough : 0); P.push(x, y - 1.5, z); c.copy(c1).lerp(c2, Math.min(1, Math.max(0, y / 260 + (R() - 0.4) * 0.8))); C.push(c.r, c.g, c.b); if (i && j) { const b = i * (nr + 1) + j, a = b - nr - 1; I.push(a - 1, b - 1, a, a, b - 1, b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide })); m.frustumCulled = false; S.add(m); },
    // The part of the lap that this course does not use: turf and two rails.
    rest(from, to) { const shut = d => { const p = lap(d, 7); return near(p.x, p.z) < 9; }; for (let d = from; d > to; d -= 20) B.sweep(lap, d, d - 20, 5, [{ a: [-0.6, -0.03], b: [16, -0.03], c: look.turf[(d / 20 | 0) & 1] }, { a: [-0.2, 0.95], b: [-0.2, 1.1], c: look.rail }, { a: [15.6, 0.95], b: [15.6, 1.1], c: look.rail }], { skip: shut }); },
    // Lights on tall thin poles.
    masts(list) { const pole = [], inside = [], head = [], glow = []; for (const [d, x, h] of list) { const p = at(d, x), y = rise(d, x); if (near(p.x, p.z) < 12) continue; (tv && x < 0 ? inside : pole).push({ p: p.clone().setY(y + h / 2), k: [1, h, 1] }); const top = p.clone().setY(y + h); head.push({ p: top, ry: lap(d).a }); glow.push(top.x, top.y, top.z); }
      for (const l of [pole, inside]) if (l.length) { const m = inst(new THREE.CylinderGeometry(0.16, 0.3, 1, 7), mat({ color: night ? '#aab2c8' : '#d3d8da' }), l, false); if (l === inside) this.inner = m; } // the poles inside the track can be hidden from the big screen's wide camera
      inst(new THREE.BoxGeometry(0.8, 2.3, 4.6), new THREE.MeshStandardMaterial({ color: night ? '#ffffff' : '#7d868c', emissive: '#f4f8ff', emissiveIntensity: night ? 2.4 : 0.05 }), head, false);
      if (night) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(glow, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 26, map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.8 })); m.frustumCulled = false; S.add(m); } },
    tent(d, x, blue) { const p = lap(d, x), h = 2.5, w = 2.1, q = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([u, v]) => [p.x + Math.cos(p.a) * u + Math.sin(p.a) * v, h, p.z - Math.sin(p.a) * u + Math.cos(p.a) * v]), tip = [p.x, h + 1.7, p.z];
      q.forEach((a, k) => { const b = q[(k + 1) % 4], n = [(a[0] + b[0]) / 2 - p.x, 1.2, (a[2] + b[2]) / 2 - p.z], l = Math.hypot(...n), m = n.map(v => v / l), dn = y => v => [v[0], y, v[2]]; B.quad(a, b, tip, tip, m, blue); B.quad(dn(h - 0.42)(a), dn(h - 0.42)(b), b, a, m, '#ffffff'); B.box(a[0], a[2], p.a, 0.09, 0.09, 0, h, '#e8ecef'); }); },
    // Signs, all in one mesh. Each is [left end, right end, height, row of the sheet, how much of the row].
    signs(list) { const P = [], U = [], I = [], N = []; let n = 0; const rows = SIGNS.wide.length + SIGNS.towers.length, add = (a, b, h, k, u1) => { const e = [b.x - a.x, b.z - a.z], l = Math.hypot(...e), nx = -e[1] / l, nz = e[0] / l; for (const [p, y, u, v] of [[a, 0, 0, k + 1], [b, 0, u1, k + 1], [b, h, u1, k], [a, h, 0, k]]) { P.push(p.x, p.y + y, p.z); U.push(u, 1 - v / rows); N.push(nx, 0, nz); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
      for (const q of boards) { const f = [Math.sin(q.ry), Math.cos(q.ry)], r = [Math.cos(q.ry), -Math.sin(q.ry)], w = q.w / 2, h = q.w * 0.25, p = s => new THREE.Vector3(q.x + f[0] * q.off + r[0] * s * w, q.y - h / 2, q.z + f[1] * q.off + r[1] * s * w); add(p(-1), p(1), h, q.k, 0.5); } for (const q of list) add(...q);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const t = signSheet(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: night ? 0.95 : 0.15 })); m.frustumCulled = false; S.add(m); },
    finish() { S.add(B.mesh(withCells(new THREE.MeshLambertMaterial({ vertexColors: true }), night, WALLS)), people.mesh(withCells(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), night, PEOPLE))); } };
}

// ---- Happy Valley: a tight track in the middle of the city, under a long curved grandstand ----
const TIERS = [{ from: 326, to: 236, floors: 6, wall: '#eadcb4', x: 0.6 }, { from: 228, to: 112, floors: 7, wall: '#f3ecd6', x: 0 }, { from: 104, to: 2, floors: 7, wall: '#e8d6a6', x: 0.4 }, { from: -5, to: -72, floors: 6, wall: '#eef0ea', x: 1.2 }]; // the blocks of the stand, in metres before the finish
function valley(k) {
  const { B, S, R, lap, at, rise, rnd, any, wall, lit, night, mid, ahead, near, free, look, course, inst, mat, people } = k, FLATS = ['#f3e4c8', '#eec4ae', '#e3ae9b', '#f7f0e0', '#dfe6da', '#efd59f', '#d9a48f', '#eef0ee'];
  const high = (x, z) => { const X = x - mid[0], Z = z - mid[1], r = Math.hypot(X, Z), an = Math.atan2(X, Z) - k.heading, side = Math.max(0, Math.min(1, (0.42 - ahead(x, z)) / 0.55)), up = Math.max(0, Math.min(1, (r - 430) / 330)); return side * up * up * (3 - 2 * up) * (185 + 62 * Math.sin(an * 5.3 + 1) + 34 * Math.sin(an * 11.7) + 16 * Math.sin(an * 23 + r * 0.01)); };
  k.hills(high, 400, 52);
  { const p = lap(-250, 205), ry = k.face(p.x, p.z); if (free(p.x, p.z, 24)) { const o = { kind: KIND.glass, seed: 7, lit: 0.45, tint: 0.35, bay: 3, floor: 3.8 }, c = wall('#c8ccd0'), cap = wall('#d9b56a', 0.5); // straight ahead on the way home: a tall tower with a stepped crown and a mast
    for (const t of [0, Math.PI / 4]) B.box(p.x, p.z, ry + t, 32, 32, -8, 190, c, o); let y = 190; for (const [w, up] of [[25, 10], [18, 9], [11, 9], [5, 10]]) { for (const t of [0, Math.PI / 4]) B.box(p.x, p.z, ry + t, w, w, y, y + up, w > 11 ? c : cap, w > 11 ? o : {}); y += up; } B.box(p.x, p.z, ry, 1.3, 1.3, y, y + 46, wall('#e8ecef', 0.4)); } }
  for (let d = 345; d < 1330; d += rnd(20, 27)) { const p = lap(d, rnd(58, 63)), open = ahead(p.x, p.z) > 0.55; if (open && R() < 0.6 || !free(p.x, p.z, 11)) continue; k.low(p.x, p.z, p.a + Math.PI / 2, rnd(17, 24), rnd(13, 16), open ? rnd(14, 24) : rnd(24, 44)); } // the street beside the track
  for (let d = -60; d < 1330;) { const p0 = lap(d, 100), front = ahead(p0.x, p0.z), behind = d < 345, n = 2 + (R() * 3 | 0), h = behind ? rnd(62, 96) : rnd(66, 118) * (front > 0.5 ? 0.72 : 1), c = any(FLATS), x = behind ? rnd(98, 106) : rnd(96, 116); // rows of the same tower, as a housing estate has
    for (let q = 0; q < n; q++) { const p = lap(d + q * 29, x + (q % 2) * 7); if (free(p.x, p.z, 13)) front > 0.6 && R() < 0.6 ? k.office(p.x, p.z, p.a, h * rnd(0.8, 1.2)) : k.flats(p.x, p.z, p.a, h + rnd(-5, 5), c); } d += n * 29 + rnd(8, 30); }
  let sign = 0; for (let ring = 0; ring < 5; ring++) for (let d = 0; d < 1410; d += rnd(30, 44)) { const p = lap(d, 150 + ring * 52 + rnd(-14, 14)), front = ahead(p.x, p.z), base = high(p.x, p.z); if (ring > 2 && front < 0.25 || R() < (front > 0.2 ? 0.1 : 0.45) || !free(p.x, p.z, 17)) continue;
    if (front > 0.2) { const h = rnd(70, 128) + ring * rnd(10, 24), s = ring < 3 && front > 0.55 && h > 105 && sign < SIGNS.towers.length && R() < 0.6 ? SIGNS.wide.length + sign++ : -1; k.office(p.x, p.z, k.face(p.x, p.z) + rnd(-0.5, 0.5) * (s < 0 ? 1 : 0.3), h, s); } else k.flats(p.x, p.z, p.a + rnd(-0.3, 0.3), rnd(72, 128), any(FLATS), base); }
  B.sweep(lap, 350, 1325, 8, [{ a: [44, 0.02], b: [51, 0.02], c: night ? '#3a4152' : '#8f9499' }], { rise, skip: d => { const p = lap(d, 47); return near(p.x, p.z) < 36; } }); if (!course.lap) k.rest(1395, 1050);
  // the grandstand
  const Y0 = 8.4, UP = 3.75, seats = []; B.sweep(lap, 345, -8, 6, [{ a: [24, 0.0], b: [34, 0.0], c: night ? '#6d5f63' : '#b8a69e' }]);
  for (const [n, b] of TIERS.entries()) { const c = lit(b.wall), shade = lit('#b9a983'), parts = [], x0 = 34 + b.x;
    for (let q = 0; q < 7; q++) parts.push({ a: [x0 + q * 1.5, q * 0.95], b: [x0 + q * 1.5, (q + 1) * 0.95], c: lit(q % 2 ? '#8f99a3' : '#c9ccca') }, { a: [x0 + q * 1.5, (q + 1) * 0.95], b: [x0 + (q + 1) * 1.5, (q + 1) * 0.95], c: lit('#a9aeb0') }); // terraces
    if (b.to > 0) for (let q = 0; q < 7; q++) seats.push({ from: b.from, to: b.to, x: x0 + 0.6 + q * 1.5, y: (q + 1) * 0.95 });
    parts.push({ a: [x0 + 10.5, 6.6], b: [x0 + 10.5, Y0], c: shade, kind: KIND.room, bay: 4.4, seed: n }, { a: [x0 + 2, 7.3], b: [x0 + 2, 8.1], c: '#2b4fb8' }, { a: [x0 + 2, 8.1], b: [x0 + 10.5, 9.4], c: '#3f66d0' }, { a: [x0 + 10.5, 7.6], b: [x0 + 2, 7.3], c: shade, kind: KIND.soffit }); // the blue awning over the terraces
    for (let q = 0; q < b.floors; q++) { const y = Y0 + 1 + q * UP, f = x0 + 5.6 - q * 0.42, w = x0 + 10.6; parts.push({ a: [w, y - 0.35], b: [f, y - 0.35], c: night ? '#d8a860' : '#e6dcc2', kind: KIND.soffit }, { a: [f, y - 0.35], b: [f, y + 1.05], c }, { a: [f, y + 1.05], b: [f + 0.35, y + 1.05], c }, { a: [w, y], b: [w, y + UP - 0.35], c: shade, kind: KIND.room, bay: [3.4, 4.6, 3.8, 5.2][n], seed: n * 9 + q });
      people.sweep(lap, b.from - 1.5, b.to + 1.5, 6, [{ a: [f + 0.6, y + 0.75], b: [f + 0.6, y + 1.95], c: '#ffffff', bay: 0.62, seed: n * 13 + q }]); }
    const top = Y0 + 1 + b.floors * UP, r0 = x0 + 0.4; parts.push({ a: [x0 + 13, top - 0.5], b: [r0, top + 2.6], c: lit('#e4e0d0'), kind: KIND.soffit }, { a: [r0, top + 2.6], b: [r0, top + 3.5], c: lit('#f4f2ea') }, { a: [r0, top + 3.5], b: [x0 + 20, top + 1.2], c: lit('#8fa0b5') }, { a: [r0 + 1.1, top + 2.2], b: [r0 + 0.35, top + 2.35], c: '#ffffff', kind: KIND.lamp }); // the roof leans out over the balconies, with a row of lamps
    B.sweep(lap, b.from, b.to, 6, parts); for (const d of [b.from + 3.4, b.to - 0.3]) { const p = lap(d, x0 + 13.5), long = d > b.to; B.box(p.x, p.z, p.a, 17, long ? 6.8 : 1.2, 0, top + (long ? 5 : 1), lit(long ? '#cfc6ae' : b.wall), long ? { kind: KIND.slats, floor: 1.9, top: lit('#9aa3aa') } : {}); } // the stairs between two blocks
    for (let d = b.from - 7; d > b.to; d -= 14) { const p = lap(d, x0 + 21.5); B.box(p.x, p.z, p.a, 1, 14, 0, top, lit('#b9b3a2')); } }
  for (let d = 310; d > 24; d -= 13) if (R() > 0.36) k.tent(d, 31.4, any(['#2338c9', '#2c49dd', '#2338c9', '#c92f7f']));
  // inside the track: a long low building with a grey-blue roof, and sports pitches
  const shed = [292, 58], xs = -23; B.sweep(lap, ...shed, 6, [{ a: [-41, 5.4], b: [-31, 6.1], c: lit('#8ea3bb') }, { a: [-31, 6.1], b: [xs + 1.2, 4.9], c: lit('#a3b6cb') }, { a: [xs, 3.1], b: [xs, 0], c: lit('#d8d4c6'), kind: KIND.room, bay: 5, seed: 4 }, { a: [xs + 1.2, 4.9], b: [xs + 1.2, 3.1], c: lit('#f3ead0') }, { a: [xs + 1.2, 3.1], b: [xs, 3.1], c: lit('#b8b19c') }, { a: [-41, 0], b: [-41, 5.4], c: lit('#cfcabb') }]);
  for (const d of shed) { const p = lap(d, -32); B.box(p.x, p.z, p.a, 18, 0.6, 0, 5.2, lit('#d8d4c6')); } for (let d = 280; d > 66; d -= 24) { const p = lap(d, -35); B.box(p.x, p.z, p.a, 4.4, 9, 5.4, 6.5, lit('#c9d6e2'), { top: lit('#dbe6ee') }); }
  const front = []; for (let d = 60, q = 0; d + 14 < 290; d += 28, q++) front.push([at(d, xs + 1.28, 3.15), at(d + 14, xs + 1.28, 3.15), 1.7, q % 2, 1]); k.signs(front);
  const g = new THREE.PlaneGeometry(1, 1), list = []; g.rotateX(-Math.PI / 2); for (const [d, x, q] of [[250, -106, 1], [250, -178, 1], [120, -106, 1], [120, -178, 1], [-18, -112, 0.8], [385, -112, 0.8]]) { const p = lap(Math.max(0, Math.min(312, d)), x), e = d - Math.max(0, Math.min(312, d)), r = 62 * q; p.x -= Math.sin(p.a) * e; p.z -= Math.cos(p.a) * e; let ok = near(p.x, p.z) > r + 22; for (let t = 0; t < 1410; t += 20) { const o = lap(t); if (Math.hypot(o.x - p.x, o.z - p.z) < r + 22) ok = false; } if (ok) list.push({ p: new THREE.Vector3(p.x, 0.02, p.z), ry: p.a, k: [58 * q, 1, 112 * q] }); }
  if (list.length) inst(g, mat({ map: pitchSheet(), roughness: 1, color: night ? '#d5e6dc' : '#ffffff' }), list, false);
  const masts = [[185, -141, 22], [60, -141, 22], [310, -141, 22], [185, -70, 22], [60, -70, 22], [310, -70, 22]]; for (let d = 92; d < 1400; d += 62) masts.push([d, -20.5, 28]); for (let d = 380; d < 1330; d += 78) masts.push([d, 41, 24]); k.masts(masts);
  const trees = []; for (let d = 352; d < 1330; d += 6.5) trees.push([d + rnd(-3, 3), rnd(29, 41), rnd(1, 1.6)]); for (let d = 330; d < 1400; d += 15) trees.push([d + rnd(-5, 5), -rnd(25, 46), rnd(0.8, 1.4)]); for (let d = 40; d < 320; d += 12) trees.push([d, -rnd(47, 56), rnd(1, 1.5)]);
  return { seats, trees };
}

// ---- Sha Tin: a wide course beside the river, with mountains on the far side and packed terraces ----
const HALLS = [{ from: 372, to: 214, floors: 3, x: 0 }, { from: 196, to: 24, floors: 4, x: -1 }];
function shatin(k) {
  const { B, S, R, lap, at, rnd, any, wall, lit, night, mid, ahead, across, near, free, look, course, inst, mat, people } = k, back = lap(1157), bx = Math.cos(back.a), bz = -Math.sin(back.a), fx = Math.sin(back.a), fz = Math.cos(back.a);
  const over = (x, z) => (x - back.x) * bx + (z - back.z) * bz, along = (x, z) => -((x - back.x) * fx + (z - back.z) * fz), bank = [38, 158]; // metres across from the back straight, and metres towards the end where the finish is; the river runs between the banks
  const wet = (x, z, r = 0) => { const o = over(x, z), l = along(x, z); return o > bank[0] - r && o < bank[1] + r || l > 760 - r && o > -260 - r; }; // ahead, past the last homes, it opens into the bay
  const wave = (a, n) => Math.sin(a * n), high = (x, z) => { const X = x - mid[0], Z = z - mid[1], r = Math.hypot(X, Z), an = Math.atan2(X, Z) - k.heading, c = across(x, z), f = ahead(x, z), o = over(x, z), l = along(x, z); const river = o > bank[0] - 25 && o < bank[1] + 25 && r < 860 || l > 735 && o > -285 && l < 1050; if (river) return 0; const room = Math.max(0, Math.min(1, (near(x, z) - 170) / 260));
    const far = Math.max(0, Math.min(1, (o - 250) / 380)), stands = Math.max(0, Math.min(1, (r - 520) / 420)) * Math.max(0, Math.min(1, (-c - 0.1) / 0.5)), beyond = Math.max(0, Math.min(1, (r - 900) / 250)) * Math.abs(f); // across the river, behind the stands, and the blue ridges at both ends
    return room * (far * far * (3 - 2 * far) * (l < -560 ? Math.max(0.35, 1 - (-560 - l) / 700) : 1) * (232 + 58 * wave(an + 0.5, 6.1) + 34 * wave(an, 13.3) + 14 * wave(an, 29)) + stands * (150 + 50 * wave(an, 5.2) + 22 * wave(an, 14)) + beyond * (215 + 75 * wave(an + 0.2, 7) + 30 * wave(an, 17))); };
  k.hills(high, 380, 66, 12);
  { const quad = (o0, o1, l0, l1, y, c) => { const p = (o, l) => [back.x + bx * o - fx * l, y, back.z + bz * o - fz * l]; return [p(o0, l0), p(o1, l0), p(o1, l1), p(o0, l1), [0, 1, 0], c]; }, W = new Blocks(); W.quad(...quad(bank[0], bank[1], -1500, 1500, 0.01, '#ffffff')); W.quad(...quad(-260, bank[0], 760, 1500, 0.01, '#ffffff')); W.quad(...quad(bank[1], 700, 760, 1500, 0.01, '#ffffff')); const m = W.mesh(new THREE.MeshStandardMaterial({ color: night ? '#16305c' : '#3f8fa8', roughness: 0.16, metalness: 0 })); S.add(m);
    B.quad(...quad(30, 34.5, -1200, 760, 0.03, lit('#d8cdb8'))); B.quad(...quad(34.5, 38, -1200, 760, 0.6, lit('#c4bba8'))); B.quad(...quad(158, 166, -1500, 760, 0.5, lit('#cfc6b2'))); // the promenade and the two banks
    { const p = (l, o) => [back.x + bx * o - fx * l, back.z + bz * o - fz * l]; for (const l of [560, 690]) { const [x, z] = p(l, 98); B.box(x, z, back.a, 150, 9, 7, 8.6, wall('#dfe3e4', 0.3)); for (const o of [60, 98, 136]) { const q = p(l, o); B.box(q[0], q[1], back.a, 3, 6, -2, 7, wall('#c9cecf', 0.3)); } } } } // two low bridges
  // the towers: long rows of the same pale block
  const row = (x, z, dx, dz, n, gap, h, ry, c, rib, w) => { for (let q = 0; q < n; q++) { const X = x + dx * gap * q, Z = z + dz * gap * q; if (wet(X, Z, w / 2 + 3) || !free(X, Z, w * 0.52)) continue; k.flats(X, Z, ry, h + rnd(-3, 3) - (q % 3 === 2 ? 7 : 0), c, Math.max(0, high(X, Z)), rib, w); } };
  const PALE = [['#eceeea', '#ffffff'], ['#d9dfe2', '#8fa6b4'], ['#eecbb9', '#c98f79'], ['#f2e4c6', '#d0b388'], ['#dfe5e8', '#6f8798']];
  for (const [d, x, n, h, c] of [[560, 140, 3, 104, 2], [420, 136, 2, 112, 2], [330, 142, 3, 96, 4], [205, 138, 2, 118, 2], [118, 150, 3, 102, 1], [-10, 140, 3, 92, 0], [500, 215, 4, 122, 3], [330, 222, 3, 132, 2], [170, 212, 4, 118, 0], [20, 225, 3, 126, 3]]) { const p = lap(Math.max(0, Math.min(430, d)), x), e = Math.max(0, d - 430) + Math.min(0, d), a = k.heading; row(p.x - Math.sin(a) * e, p.z - Math.cos(a) * e, Math.sin(a), Math.cos(a), n, 30, h, a, ...PALE[c], 23); } // behind the stands
  for (let q = 0; q < 9; q++) { const a = k.heading, X = mid[0] + Math.sin(a) * rnd(640, 700) + Math.cos(a) * (-430 + q * 104), Z = mid[1] + Math.cos(a) * rnd(640, 700) - Math.sin(a) * (-430 + q * 104); row(X, Z, Math.cos(a), -Math.sin(a), 4, 25, rnd(78, 118), a, ...any(PALE), 21); } // straight ahead, in the distance
  for (let q = 0; q < 8; q++) { const a = k.heading, X = mid[0] - Math.sin(a) * rnd(690, 780) + Math.cos(a) * (-360 + q * 100), Z = mid[1] - Math.cos(a) * rnd(690, 780) - Math.sin(a) * (-360 + q * 100); row(X, Z, Math.cos(a), -Math.sin(a), 3, 27, rnd(80, 124), a, ...any(PALE), 23); } // behind the start
  for (const [l, o, n, h, c] of [[-420, 212, 3, 104, 0], [330, 214, 2, 96, 0], [520, 226, 5, 88, 1], [-640, 220, 5, 98, 3]]) { const X = back.x + bx * o - fx * l, Z = back.z + bz * o - fz * l; row(X, Z, -fx, -fz, n, 26, h, back.a, ...PALE[c], 22); } // across the river
  for (const [l, o, w, h] of [[-120, 214, 44, 24], [60, 232, 38, 30], [190, 206, 30, 14], [-250, 240, 34, 18], [-40, 330, 40, 14], [120, 390, 34, 12]]) { const X = back.x + bx * o - fx * l, Z = back.z + bz * o - fz * l; if (free(X, Z, 16)) B.box(X, Z, back.a + Math.PI / 2, w, 15, high(X, Z) - 12, high(X, Z) + h, wall('#f6f3ee'), { kind: KIND.ribbon, seed: k.seed(), lit: 0.4, floor: 3.4, top: wall('#d9d9d4') }); }
  for (let q = 0; q < 14; q++) { const d = -70 - (q / 2 | 0) * 24, p = lap(d, 62 + (q % 2) * 24); if (!free(p.x, p.z, 10)) continue; B.box(p.x, p.z, p.a, 14, 17, 0, 5, wall('#b98a72', 0.3), { kind: KIND.flats, bay: 3.4, floor: 5, lit: 0.6, seed: q }); B.box(p.x, p.z, p.a, 16.5, 19.5, 5, 6.1, wall('#f7f7f4', 0.4)); } // the stables, with white roofs
  for (let q = 0; q < 12; q++) { const p = lap(-40 - q * 42, rnd(112, 170)); if (!wet(p.x, p.z, 20) && free(p.x, p.z, 15)) k.low(p.x, p.z, k.heading, rnd(24, 38), rnd(14, 18), rnd(12, 34)); }
  if (course.bends.length) k.rest(1899, 1899 - 16 - 502 - 20); else { k.rest(1899, 1160); k.rest(1160, 420); }
  // the grandstand: deep terraces, balconies with a long band of blue glass, and one great leaning roof
  const seats = [], conc = lit('#cfd3d3'), pale = lit('#eceeed'), grey = lit('#9ba3a6'); B.sweep(lap, 392, 6, 6, [{ a: [24, 0.0], b: [36, 0.0], c: night ? '#2c6d62' : '#4f9d8c' }]);
  for (const [n, b] of HALLS.entries()) { const x0 = 36 + b.x, parts = [], N = 16, st = 1.55, up = 0.84, x1 = x0 + N * st, y1 = N * up;
    for (let q = 0; q < N; q++) { const x = x0 + q * st, y = q * up; parts.push({ a: [x, y], b: [x, y + up], c: q % 2 ? conc : grey }, { a: [x, y + up], b: [x + st, y + up], c: q === 8 ? pale : lit('#d9c79b') }); if (q < 6) seats.push({ from: b.from, to: b.to, x: x + 0.6, y: y + up }); else people.sweep(lap, b.from - 1, b.to + 1, 8, [{ a: [x + 0.7, y + up], b: [x + 0.7, y + up + 1.35], c: '#ffffff', bay: 0.58, seed: n * 40 + q }]); }
    for (let q = 0; q < b.floors; q++) { const y = y1 + 1.6 + q * 5, f = x1 - 7.5 + q * 1.5, w = x1 + 4; parts.push({ a: [w, y - 0.5], b: [f, y - 0.5], c: night ? '#a08c66' : '#a9afb0', kind: KIND.soffit }, { a: [f, y - 0.5], b: [f, y + 0.7], c: pale }, { a: [f, y + 0.7], b: [f, y + 1.5], c: lit('#8fc3d6'), kind: KIND.glass, bay: 3, seed: n * 7 + q, lit: 0.12, tint: 1 }, { a: [f, y + 0.7], b: [w, y + 0.7], c: grey }, { a: [w - (q === 1 ? 6 : 0), y + 0.7], b: [w - (q === 1 ? 6 : 0), y + 4.5], c: lit('#5f8ea6'), kind: KIND.room, bay: q === 1 ? 2.4 : 6, seed: n * 9 + q });
      people.sweep(lap, b.from - 2, b.to + 2, 8, [{ a: [f + 0.8, y + 0.7], b: [f + 0.8, y + 2.2], c: '#ffffff', bay: 0.62, seed: n * 21 + q }]); }
    const top = y1 + 1.6 + b.floors * 5, tip = x0 + 9; parts.push({ a: [x1 + 6, top], b: [tip, top + 6.5], c: night ? '#8c8570' : '#9aa1a2', kind: KIND.soffit }, { a: [tip, top + 6.5], b: [tip, top + 7.8], c: pale }, { a: [tip, top + 7.8], b: [x1 + 16, top + 3], c: lit('#b9c0c3') }, { a: [tip + 1.2, top + 5.95], b: [tip + 0.35, top + 6.3], c: '#ffffff', kind: KIND.lamp });
    B.sweep(lap, b.from, b.to, 8, parts); for (const d of [b.from + 4, b.to - 3]) { const p = lap(d, (x1 + x0 + 26) / 2); B.box(p.x, p.z, p.a, x1 - x0 + 2, 7.5, 0, top - 1, pale, { kind: KIND.slats, floor: 5, top: grey }); } { const p = lap((b.from + b.to) / 2, x1 + 12); B.box(p.x, p.z, p.a, 14, b.from - b.to, 0, top + 1, lit('#b7bdbd')); } }
  { const top = []; for (let q = 0; q <= 8; q++) top.push([40 + q * 4.2, 11 + 9 * Math.sin(q / 8 * Math.PI * 0.78)]); B.sweep(lap, 8, -68, 6, [...top.slice(1).map((b, q) => ({ a: top[q], b, c: lit('#f7f8f8') })), ...top.slice(1).map((b, q) => ({ a: b, b: top[q], c: lit('#a9b0b2') })), { a: [48, 0], b: [48, 13], c: lit('#8fb4c4'), kind: KIND.room, bay: 4, seed: 3 }]); for (let d = 4; d > -68; d -= 12) { const p = lap(d, 62); B.box(p.x, p.z, p.a, 0.7, 0.7, 0, 34, pale); } } // the parade ring's white roof, hung from masts
  k.signs(HALLS.flatMap(b => { const list = [], x = 36 + b.x + 8.94, y = 16 * 0.84 + 1.6 + b.floors * 5 + 6.5; for (let d = b.to + 18; d + 11 < b.from; d += 46) list.push([at(d + 10.4, x, y), at(d, x, y), 1.3, 2, 1]); return list; }));
  // inside the track: a park with ponds
  const spots = []; for (let q = 0; q < 26; q++) { const d = rnd(-10, 440), x = -rnd(62, 250), p = lap(Math.max(0, Math.min(430, d)), x), pond = q % 4 === 0; spots.push({ p: new THREE.Vector3(p.x, pond ? 0.035 : 0.02 + q * 0.0004, p.z), ry: R() * 6, k: [rnd(16, 34), 1, rnd(9, 20)], c: pond ? (night ? '#1b3a66' : '#5fa9c4') : any(look.park) }); }
  const g = new THREE.CircleGeometry(1, 18); g.rotateX(-Math.PI / 2); inst(g, mat({ color: '#ffffff', roughness: 0.7 }), spots, false);
  const trees = []; for (let q = 0; q < 56; q++) { const d = rnd(0, 430); trees.push([d, -rnd(58, 235), rnd(0.8, 1.5)]); } for (let d = 935; d < 1400; d += 9) trees.push([d + rnd(-2, 2), rnd(26, 29), rnd(0.8, 1.2)]); for (let d = 470; d < 930; d += 12) trees.push([d, rnd(28, 60), rnd(0.9, 1.5)]); for (let d = 1410; d < 1800; d += 13) trees.push([d, rnd(28, 56), rnd(0.9, 1.5)]);
  const masts = []; for (let d = 40; d < 1890; d += 74) masts.push([d, -34, 30]); for (let d = 470; d < 1800; d += 92) masts.push([d, 24, 24]); k.masts(masts);
  return { seats, trees };
}

// Builds the place around a course. Returns where people sit (from, to: metres before the finish; x, y) and where trees stand (metres before the finish, x, size).
export function surround(world, options) { const k = kit(world, options), out = (options.course.place === 'valley' ? valley : shatin)(k); k.finish(); return { ...out, lap: k.lap, inner: k.inner }; }
