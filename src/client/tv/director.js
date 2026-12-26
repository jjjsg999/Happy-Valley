// The television director: which camera to show at each moment of the race, and how each camera follows the horses. Taken from Hong Kong race broadcasts.
// The early cameras stand inside the track, so the field runs from left to right. The finish is filmed from high in the stands, where it runs from right to left.
// The head-on cameras in between hide that switch.
import * as THREE from 'three';
import { at } from '../scene.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mean = l => l.reduce((a, b) => a + b, 0) / l.length;
const softMin = (a, b, k) => { const m = Math.min(a, b); return m - k * Math.log(Math.exp((m - a) / k) + Math.exp((m - b) / k)); }; // the smaller of two, with the corner rounded over about k metres
const ROOM = 75; // metres, about 4.5 seconds: the least that a picture on the way round is given
const RUN_IN = 285; // metres to go when the camera in the stands takes over, until the end

// The horses for a closer picture: the best bunch within 13 m of each other. More horses are better, people's horses count for more, and so does being near the front.
const bunch = O => { let best = [], score = -1; for (const top of O) { const in13 = O.filter(h => h.s <= top.s && top.s - h.s < 13), n = in13.length + 1.5 * in13.filter(h => h.person).length - 0.05 * (O[0].s - top.s); if (n > score + 1e-9) { score = n; best = in13; } } return best; };

export class Director {
  constructor(course) { this.c = course; this.shot = null; this.since = 0; this.f = null; this.look = new THREE.Vector3(); this.bend = course.bends.at(-1); }
  // Returns the name of the shot for this moment. wait: seconds until the off.
  pick(race, wait) {
    const c = this.c, L = race.order[0].s, left = c.len - L, t = race.t, now = this.shot, held = t - this.since, first = race.order[0].done, last = Math.max(...race.horses.map(h => h.done));
    if (this.over) return 'after'; // the race has been shown to the end: see BigScreen.ended
    if (wait > 4.3) return 'parade'; if (wait > 2.2) return 'stalls'; if (wait > 0 || t < 3.4) return 'off'; if (t < 7.5) return 'jump';
    if (first && (race.finished >= race.horses.length ? t > last + 1.4 : t > first + 13)) return 'after'; // every horse runs past the fixed camera first
    if (left < RUN_IN) return 'runin';
    const b = this.bend, corner = b && L > b.from + b.len * 0.58, straight = b ? L > b.from + b.len + 6 : left < 420;
    if (straight && (!b || c.len - RUN_IN - b.from - b.len > ROOM)) return 'headon'; if (corner) return 'corner'; // at Happy Valley the straight is so short that the camera at the bend stays on until the stands take over
    // on the way round: a wide picture of the whole field, then a closer one of the leaders, and so on
    if (now !== 'wide' && now !== 'pack') return 'wide';
    // No new picture just before the camera at the bend (or the head-on one, on a straight course) takes over. It would be cut off at once, and two blends would run into each other
    return held > (now === 'wide' ? 9 : 6.5) && (b ? b.from + b.len * 0.58 : c.len - 420) - L > ROOM ? (now === 'wide' ? 'pack' : 'wide') : now;
  }
  // Points the camera. Returns true if the shot has just changed.
  aim(cam, race, dt, wait, aspect) {
    const name = this.pick(race, wait), cut = name !== this.shot, c = this.c, O = race.order, W = c.width, lead = O[0].s; if (cut) { this.shot = name; this.since = race.t; this.age = 0; this.f = null; this.few = name === 'pack' ? bunch(O) : null; } this.age += dt;
    const group = { parade: 10, stalls: 10, off: 10, jump: 6, wide: 10, pack: 4, corner: 6, headon: 5, runin: 4, after: 1 }[name], G = this.few || O.slice(0, group), tail = Math.max(O.at(-1).s, lead - 62);
    // the middle of the horses to follow, eased, so that a change of leader is a pan and not a jump
    const want = { s: mean(G.map(h => h.s)) - lead, x: mean(G.map(h => h.x)), tail: tail - lead }, k = this.f ? 1 - Math.exp(-dt * 3.2) : 1, f = this.f ||= { ...want, fov: 0 }; for (const q in want) f[q] += (want[q] - f[q]) * k; const s = lead + f.s;
    let pos, tgt, wide, near = 0.5, foc = s, span = 24; // wide: how many metres across the picture should be, at the horses
    if (name === 'parade') { const u = Math.min(4, this.age); pos = at(27 - u * 0.7, -11.5, 3.3); tgt = at(0, 6.2 + u * 0.15, 2.35); wide = 19.5 - u * 0.5; foc = 1; }
    if (name === 'stalls') { pos = at(4.6, -11, 2.9); tgt = at(0.7, 0.8, 2.25); wide = 7.6; foc = 1; }
    if (name === 'off') { pos = at(27, -11.5, 3.1); tgt = at(s + 0.8, 6.6, 1.9); wide = 17 - Math.min(3, Math.max(0, race.t)) * 0.9; foc = s; }
    if (name === 'jump') { pos = at(s + 3, -8.2, 2.7); tgt = at(s - 0.3, 6.5, 1.35); wide = 17; }
    if (name === 'pack') { pos = at(s + 7 - this.age * 0.5, -6.8, 1.8); tgt = at(s - 1, f.x, 1.45); wide = 14; }
    if (name === 'wide') { if (cut) this.tower = lead + 90; const back = lead + f.tail; pos = at(this.tower, -60, 25); tgt = at((lead + back) / 2 + 1, 5, 0.6); wide = clamp((lead - back) * 1.22 + 9, 30, 74); foc = (lead + Math.max(back, lead - 40)) / 2; span = 34; near = 4; }
    if (name === 'corner') { const b = this.bend; pos = at(b.from + b.len + 62, W + 5.5, 4.2); tgt = at(s, f.x, 1.2); wide = 12.5; near = 2; }
    if (name === 'headon') { pos = at(c.len + 38, 8.5, 3.6); tgt = at(s, f.x, 1.45); wide = 11.5; near = 6; }
    // One camera, high in the stands beside the winning post. It pans with the leaders, then stops with the line, the post and the arch in the middle, and the whole field runs past.
    if (name === 'runin') { const u = clamp((c.len - lead) / RUN_IN, 0, 1), z = softMin(s - 1.5 - 5 * u, c.len, 3); pos = at(c.len, W + 17.5, 10.5); tgt = at(z, 2.6 + 3 * u, 1.7 - 0.6 * u); wide = 18 + 0.5 * u; foc = Math.min(lead - 3, c.len + 2); span = 26; near = 3; }
    if (name === 'after') return cut; // the picture behind the result is the slow-motion one from the menus: see tv.js
    const d = pos.distanceTo(tgt), fov = clamp(2 * Math.atan(Math.tan(Math.atan(wide / 2 / d)) / aspect) * 180 / Math.PI, 1.6, 60); f.fov = f.fov ? f.fov + (fov - f.fov) * k : fov;
    this.look.copy(tgt); cam.position.copy(pos); cam.near = near; cam.far = 2400; cam.fov = name === 'runin' ? fov : f.fov; cam.aspect = aspect; cam.lookAt(tgt); cam.updateProjectionMatrix(); this.focus = foc; this.span = span; return cut;
  }
}
// What is on the screen with each shot. The last 70 m are shown clean, as on television.
export const GRAPHICS = { parade: 'title strip', stalls: 'title', off: 'tag', jump: 'tag clock', wide: 'clock map strip', pack: 'clock map strip', corner: 'clock map strip', headon: 'clock map strip', runin: 'clock map strip', after: 'result' };
export const CLEAN = 70;
