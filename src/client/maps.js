// Pictures of a course: a small map seen from above with its hills from the side, and the strip along the top of a race.
import { COURSES, heightAt } from '../shared/race.js';
import { rail } from '../shared/track.js';
import { T } from './text.js';

const NS = 'http://www.w3.org/2000/svg';
function svg(box, inner, cls) { const e = document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', box); e.setAttribute('class', cls); e.setAttribute('aria-hidden', 'true'); e.innerHTML = inner; return e; } // our own numbers only
const f = v => v.toFixed(1);

export function mapPath(c) { // seen from above, fitted into 100 x 60
  const pts = []; for (let s = 0; s <= c.len; s += 10) pts.push(rail(c, s));
  const xs = pts.map(p => p.Z), ys = pts.map(p => -p.X), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const k = Math.min(90 / Math.max(1, w), 48 / Math.max(1, h)), X = p => 5 + (90 - w * k) / 2 + (p.Z - x0) * k, Y = p => 6 + (48 - h * k) / 2 + (-p.X - y0) * k; // seen from above, a right-hand bend turns clockwise
  return { d: pts.map((p, i) => `${i ? 'L' : 'M'}${f(X(p))} ${f(Y(p))}`).join(''), start: [X(pts[0]), Y(pts[0])], end: [X(pts.at(-1)), Y(pts.at(-1))] };
}
// How high the course is at s, from 0 (its lowest) to 1 (its highest). Flat courses stay at 0.
function level(c) {
  const all = Array.from({ length: 61 }, (_, i) => heightAt(c, i / 60 * c.len)), low = Math.min(...all), range = Math.max(...all) - low;
  return s => range ? (heightAt(c, Math.max(0, Math.min(c.len, s))) - low) / range : 0;
}
// Height along the course as SVG points, `w` wide, with the lowest ground at `base` and `up` units from there to the highest.
export function profile(c, w, base, up) {
  const y = level(c);
  return Array.from({ length: 61 }, (_, i) => `${f(i / 60 * w)},${f(base - y(i / 60 * c.len) * up)}`).join(' ');
}

// The card used in the lobby, the cup and the countdown: map, name, length, hills and the style it suits.
// time: 'day' or 'night', shown as a sun or a moon. pick: what to do when the host taps the other one; leave it out to show the time only.
export const SKY = { day: '☀️', night: '🌙' };
export function courseCard(key, extra = '', time = null, pick = null) {
  const c = COURSES[key], m = mapPath(c), card = document.createElement('div'); card.className = `course ${extra}`; card.dataset.course = key;
  const shape = c.hills.length ? T.dip : c.bends.length ? T.flatTrack : T.straight;
  card.append(svg('0 0 100 78', `<path d="${m.d}" fill="none" stroke="#6fa544" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${m.d}" fill="none" stroke="#fff" stroke-width="1.2"/>`
    + `<circle cx="${f(m.start[0])}" cy="${f(m.start[1])}" r="3.5" fill="#2b1f3f"/><circle cx="${f(m.end[0])}" cy="${f(m.end[1])}" r="3.5" fill="#e2483d"/>`
    + `<polygon points="0,78 ${profile(c, 100, 72, c.hills.length ? 9 : 0)} 100,78" fill="#b99a6b"/>`, 'map'));
  const words = document.createElement('div');
  for (const [tag, text] of [['b', T.courses[key][0]], ['span', `${T.metres(c.len)} · ${shape}`], ['span', T.courses[key][1]]]) { const e = document.createElement(tag); e.textContent = text; words.append(e); }
  card.append(words);
  if (time) { card.dataset.time = time; const box = document.createElement('div'); box.className = pick ? 'seg times' : 'time'; if (pick) { box.id = 'times'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', T.timeLabel); }
    for (const k of pick ? Object.keys(SKY) : [time]) { const e = document.createElement(pick ? 'button' : 'span'); e.textContent = SKY[k]; e.setAttribute('aria-label', T.times[k]); if (pick) { e.type = 'button'; e.dataset.v = k; e.setAttribute('aria-pressed', String(k === time)); e.onclick = () => pick(k); } else e.setAttribute('role', 'img'); box.append(e); } card.append(box); }
  return card;
}

// The strip along the top of the race: the course from the side, the sprint point, you and your friends.
export function makeStrip(box, c) {
  const X = s => 6 + Math.max(0, Math.min(1, s / c.len)) * 288, y = level(c), up = c.hills.length ? 10 : 0, Y = s => 17 - y(s) * up;
  const line = profile(c, 288, 17, up).split(' ').map(p => { const [x, y] = p.split(','); return `${+x + 6},${y}`; }).join(' ');
  const el = svg('0 0 300 22', `<polygon points="6,21 ${line} 294,21" fill="#6fa544" opacity=".85"/><polyline points="${line}" fill="none" stroke="#fff" stroke-width="1.5"/>`
    + `<path d="M${f(X(c.len - c.sprint))} 3V21" stroke="#ff8a2a" stroke-width="2.5"/><path d="M294 2V21" stroke="#e2483d" stroke-width="3"/><g></g>`, 'strip');
  box.replaceChildren(el); const g = el.querySelector('g'); let dots = [];
  return { // riders: [{ s, colour, me }]
    set(riders) {
      while (dots.length < riders.length) { const d = document.createElementNS(NS, 'circle'); g.append(d); dots.push(d); }
      riders.forEach((r, i) => { const d = dots[i]; d.setAttribute('cx', f(X(r.s))); d.setAttribute('cy', f(Y(r.s) - (r.me ? 1 : 0))); d.setAttribute('r', r.me ? 5 : 3.5); d.setAttribute('fill', r.colour); d.setAttribute('stroke', r.me ? '#2b1f3f' : '#fff'); d.setAttribute('stroke-width', r.me ? 2 : 1); if (r.me) g.append(d); });
    },
  };
}
