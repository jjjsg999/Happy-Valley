// Dresses the plain horse mesh once, at load: a bridle, reins and breastplate fitted to the horse's own shape. (The jacket's pattern is painted by the shader in scene.js.)
// Works on plain arrays, and everything stays part of the one skinned mesh, so it costs no extra draw calls.
const lerp = (a, b, t) => a + (b - a) * t;

// m: { pos, nor, bi, bw, reg, idx } and names: { BONES, REGIONS }. Returns the same with one more region, `tack`.
export function dress(m, { BONES, REGIONS }) {
  const R = n => REGIONS.indexOf(n), B = n => BONES.indexOf(n), coat = R('coat'), arms = B('jArms'), TACK = REGIONS.length;
  const pos = Array.from(m.pos), nor = Array.from(m.nor), bi = Array.from(m.bi), bw = Array.from(m.bw), reg = Array.from(m.reg), idx = Array.from(m.idx);
  const add = (p, n, b, w, r) => { pos.push(...p); nor.push(...n); bi.push(...b); bw.push(...w); reg.push(r); return reg.length - 1; };
  const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], N = i => [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];

  // ---- straps ----
  const skin = []; for (let f = 0; f < m.idx.length; f += 3) if (reg[m.idx[f]] === coat || reg[m.idx[f]] === R('cloth')) skin.push([m.idx[f], m.idx[f + 1], m.idx[f + 2]]);
  const nearest = p => { let best = 0, d = 1e9; for (let i = 0; i < m.reg.length; i++) { if (m.reg[i] !== coat) continue; const q = (pos[i * 3] - p[0]) ** 2 + (pos[i * 3 + 1] - p[1]) ** 2 + (pos[i * 3 + 2] - p[2]) ** 2; if (q < d) { d = q; best = i; } } return best; };
  const weights = p => { const i = nearest(p); return [bi.slice(i * 4, i * 4 + 4), bw.slice(i * 4, i * 4 + 4)]; };
  // A flat strap through a row of points. out: which way is away from the horse at each point, side: across the strap.
  function strap(points, width, weigh = weights) {
    let last = null; for (const { p, out, side } of points) {
      const row = [-1, 1].map(q => { const at = p.map((x, i) => x + side[i] * q * width / 2), [b, w] = weigh(p, at); return add(at, out, b, w, TACK); });
      if (last) for (const t of [[last[0], row[0], last[1]], [last[1], row[0], row[1]]]) { const [a, b, c] = t.map(P), u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; idx.push(...(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0 ? t : [t[0], t[2], t[1]])); }
      last = row;
    }
  }
  // Where a flat cut through the horse meets its skin: the distance from c in each direction, as points for a strap. n: the cut's direction. from, to: part of the way round, in turns; 0 is up.
  function ring(c, n, keep, from = 0, to = 1, lift = 0.012) {
    const len = Math.hypot(...n); n = n.map(x => x / len); const u = [1, 0, 0], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]].map(x => -x), up = v[1] < 0 ? v.map(x => -x) : v, far = new Array(48).fill(0), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (const t of skin) { const q = t.map(P); if (!q.some(keep)) continue; const h = q.map(p => dot([p[0] - c[0], p[1] - c[1], p[2] - c[2]], n)), cut = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (h[i] * h[j] < 0) { const w = h[i] / (h[i] - h[j]); cut.push(q[i].map((x, d) => lerp(x, q[j][d], w))); } }
      if (cut.length === 2) for (let k = 0; k <= 6; k++) { const p = cut[0].map((x, d) => lerp(x, cut[1][d], k / 6) - c[d]), a = dot(p, u), b = dot(p, up), bin = Math.round(Math.atan2(a, b) / (2 * Math.PI) * 48 + 48) % 48; far[bin] = Math.max(far[bin], Math.hypot(a, b)); } }
    for (let k = 0; k < 48; k++) if (!far[k]) { let a = 1, b = 1; while (!far[(k - a + 48) % 48] && a < 48) a++; while (!far[(k + b) % 48] && b < 48) b++; far[k] = lerp(far[(k - a + 48) % 48], far[(k + b) % 48], a / (a + b)); }
    const smooth = far.map((x, k) => Math.max(x, (far[(k + 47) % 48] + far[(k + 1) % 48]) / 2)), out = []; // no dents
    for (let k = Math.round(from * 48); k <= Math.round(to * 48); k++) { const a = k / 48 * 2 * Math.PI, w = u.map((x, d) => x * Math.sin(a) + up[d] * Math.cos(a)), r = smooth[(k + 48) % 48] + lift; out.push({ p: c.map((x, d) => x + w[d] * r), out: w, side: n }); }
    return out;
  }
  // The outside of the horse at a height and length: how far its side is from the middle.
  const flank = (y, z) => { let best = 0; for (const [A, C, D] of skin) { const ay = pos[A * 3 + 1], az = pos[A * 3 + 2], by = pos[C * 3 + 1], bz = pos[C * 3 + 2], cy = pos[D * 3 + 1], cz = pos[D * 3 + 2], d = (by - ay) * (cz - az) - (cy - ay) * (bz - az); if (Math.abs(d) < 1e-9) continue; const u = ((y - ay) * (cz - az) - (cy - ay) * (z - az)) / d, v = ((by - ay) * (z - az) - (y - ay) * (bz - az)) / d; if (u < -0.01 || v < -0.01 || u + v > 1.01) continue; best = Math.max(best, pos[A * 3] + u * (pos[C * 3] - pos[A * 3]) + v * (pos[D * 3] - pos[A * 3])); } return best; };
  const headOnly = [[B('head'), 0, 0, 0], [255, 0, 0, 0]], onHead = () => headOnly;
  strap(ring([0, 1.6, 1.57], [0, -0.39, 0.48], p => p[2] > 1.4), 0.04, onHead);                      // noseband
  strap(ring([0, 1.71, 1.33], [0, -0.05, 1], p => p[2] > 1.2 && p[1] < 1.86), 0.035, onHead);          // behind the ears and under the throat
  for (const q of [-1, 1]) strap(Array.from({ length: 7 }, (_, k) => { const y = lerp(1.55, 1.66, k / 6), z = lerp(1.6, 1.33, k / 6); return { p: [q * (flank(y, z) + 0.012), y, z], out: [q, 0, 0], side: [0, 0.93, 0.38] }; }), 0.032, onHead); // cheeks
  strap(ring([0, 1.2, 0.35], [0, 1, 0.22], p => p[2] > 0 && p[1] > 0.95, 0.17, 0.83, 0.016), 0.055); // breastplate, from one side of the saddle round the chest to the other
  strap(ring([0, 1.36, 0.62], [0, 0.55, 0.83], p => p[2] > 0.3 && p[1] > 0.9, 0, 1, 0.014), 0.036);    // round the bottom of the neck
  const mix = (a, b, c) => { const w = [a, b, c].map(x => Math.round(255 * x)); w[1] += 255 - w[0] - w[1] - w[2]; return [[B('head'), B('neck'), arms, 0], [...w, 0]]; };
  for (const q of [-1, 1]) for (let k = 0, row = []; k <= 16; k++) { // reins: from the mouth, along the neck, to the rider's hands. They follow all three
    const t = k / 16, y = lerp(1.5, 1.69, t), z = lerp(1.67, 0.57, t), x = Math.max(lerp(0.09, 0.1, t), t < 0.85 ? flank(y, z) + 0.022 : 0), head = Math.max(0, 1 - t / 0.25), hand = Math.max(0, (t - 0.72) / 0.28);
    row.push({ p: [q * x, y, z], out: [q, 0, 0], side: [0, 1, 0], w: mix(head, 1 - head - hand, hand) }); if (k === 16) { let n = 0; strap(row, 0.026, () => row[Math.floor(n++ / 2)].w); }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), bi: new Uint8Array(bi), bw: new Uint8Array(bw), reg: new Uint8Array(reg), idx: reg.length > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), TACK };
}
