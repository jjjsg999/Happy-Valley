// The shape of a course in 3D, for the scene, the pack radar and the course map. Plain numbers, no Three.js.
import { heightAt } from './race.js';
const shapes = new Map();
function pieces(c) { // straights and bends, end to end, as if they turned left; rail() mirrors them
  if (shapes.has(c)) return shapes.get(c);
  const out = []; let s = 0, X = 0, Z = 0, a = 0;
  const straight = to => { out.push({ s, X, Z, a, r: 0 }); X += Math.sin(a) * (to - s); Z += Math.cos(a) * (to - s); s = to; };
  for (const b of c.bends) { straight(b.from); const r = b.len / b.angle; out.push({ s, X, Z, a, r });
    X += r * (Math.cos(a) - Math.cos(a + b.angle)); Z += r * (Math.sin(a + b.angle) - Math.sin(a)); a += b.angle; s += b.len; }
  out.push({ s, X, Z, a, r: 0 }); shapes.set(c, out); return out;
}
// Where the inside rail is at distance s, and which way it points (0 is along +Z). Hong Kong turns right: seen from the saddle, the rail is on the right and every bend goes right.
export function rail(c, s) {
  const list = pieces(c); let p = list[0]; for (const q of list) if (s >= q.s) p = q;
  const d = s - p.s; if (!p.r) return { X: -(p.X + Math.sin(p.a) * d), Z: p.Z + Math.cos(p.a) * d, a: -p.a };
  const a = p.a + d / p.r; return { X: -(p.X + p.r * (Math.cos(p.a) - Math.cos(a))), Z: p.Z + p.r * (Math.sin(a) - Math.sin(p.a)), a: -a };
}
// The rules steer by distance from the rail (+1 is away from it), so the left button sends +1 and the right button sends -1.
export const STEER = { left: 1, right: -1 };
// Height for drawing: the same hills as the rules, with the top and foot rounded over about 30 m, and drawn steeper than they are.
// At true height a hill cannot be seen from behind the horse (tried).
const STEEP = 2.4;
export function height(c, s) { if (!c.hills.length) return 0; let y = 0; for (let k = -3; k <= 3; k++) y += heightAt(c, s + k * 5); return STEEP * y / 7; }
export const slope = (c, s) => Math.atan((height(c, s + 2) - height(c, s - 2)) / 4); // positive uphill: pitch the horse and camera by this
// A point x metres out from the rail and y metres above the turf.
export function at(c, s, x, y = 0) { const p = rail(c, s); return { x: p.X + Math.cos(p.a) * x, y: y + height(c, s), z: p.Z - Math.sin(p.a) * x }; }
// The stretch to draw. Happy Valley 1650 m is more than a lap, so its track must be drawn once, not twice on top of itself.
export const span = c => c.lap ? [c.len - c.lap, c.len] : [-70, c.len + 90];
