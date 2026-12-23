// Left, right, the four-step effort slider and the whip. Two thumbs work at once.
import { T } from './text.js';
import { STEER } from '../shared/track.js';
const $ = id => document.getElementById(id);

export function makeControls(send) { // send({steer|effort|whip}) is only acted on while a race is on
  const held = { L: 0, R: 0 }, eff = $('eff'); let steer = 0, effort = 1;
  eff.replaceChildren(...[3, 2, 1, 0].map(() => document.createElement('span')));
  const paint = e => { effort = e; [...eff.children].forEach((s, i) => s.classList.toggle('on', 3 - i === e)); eff.setAttribute('aria-valuenow', e); eff.setAttribute('aria-valuetext', T.effort[e]); };
  const setEffort = e => { e = Math.max(0, Math.min(3, e)); if (e === effort) return; paint(e); send({ effort: e }); };
  const steerNow = () => { const s = held.L * STEER.left + held.R * STEER.right; /* every bend turns right: the rail is on the rider's right */ if (s !== steer) { steer = s; send({ steer }); } };
  const hold = (k, v) => { held[k] = v; $(k).classList.toggle('on', !!v); steerNow(); };
  for (const k of ['L', 'R']) {
    const b = $(k);
    b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} hold(k, 1); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => hold(k, 0);
  }
  const slide = e => { const r = eff.getBoundingClientRect(); setEffort(3 - Math.max(0, Math.min(3, Math.floor((e.clientY - r.top) / r.height * 4)))); };
  eff.onpointerdown = e => { e.preventDefault(); try { eff.setPointerCapture(e.pointerId); } catch {} slide(e); };
  eff.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') slide(e); };
  $('wh').onpointerdown = e => { e.preventDefault(); send({ whip: 1 }); };
  addEventListener('keydown', e => {
    if (document.body.classList.contains('menu')) return;
    const k = e.key; if (k === 'ArrowLeft') hold('L', 1); else if (k === 'ArrowRight') hold('R', 1); else if (k === 'ArrowUp') { if (!e.repeat) setEffort(effort + 1); } else if (k === 'ArrowDown') { if (!e.repeat) setEffort(effort - 1); } else if (k === ' ') { if (!e.repeat) send({ whip: 1 }); } else return; e.preventDefault();
  });
  addEventListener('keyup', e => { if (e.key === 'ArrowLeft') hold('L', 0); else if (e.key === 'ArrowRight') hold('R', 0); });
  return {
    relabel() { // after a change of language
      $('sl').textContent = T.stamina; $('hl').textContent = T.heart; $('wh').firstChild.textContent = T.whip; eff.setAttribute('aria-label', T.effortLabel);
      $('L').setAttribute('aria-label', T.moveLeft); $('R').setAttribute('aria-label', T.moveRight); [...eff.children].forEach((s, i) => { s.textContent = T.effort[3 - i]; }); paint(effort);
    },
    show(me) { if (me.effort !== effort) paint(me.effort); $('wh').lastChild.textContent = T.left(me.whips); },
    release() { held.L = held.R = 0; $('L').classList.remove('on'); $('R').classList.remove('on'); steerNow(); },
    reset(me) { this.release(); paint(me.effort); $('wh').lastChild.textContent = T.left(me.whips); },
  };
}
// No accidental zoom, scroll, selection or long-press menu.
export function lockPage() {
  for (const t of ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick', 'selectstart']) document.addEventListener(t, e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest?.('#panel')) e.preventDefault(); }, { passive: false });
}
