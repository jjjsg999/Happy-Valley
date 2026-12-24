// Close finishes: when to show a photo, the slow-motion replay, and where each horse stands in the picture. No graphics here (see scene.js).
// Races always run in real time. All of this happens afterwards, from the server's finishing times, so a picture can never disagree with the result.
export const LINE_SPEED = 17;                                              // metres a second at the line: turns a gap in time into a gap in the photo
export const MARGINS = [[0.007, 'nose'], [0.014, 'shortHead'], [0.028, 'head'], [0.045, 'neck'], [0.075, 'halfLength'], [0.11, 'threeQuarters'], [0.16, 'length'], [0.23, 'oneAndHalf'], [0.3, 'two']]; // seconds between two horses, up to this much
// A photo when this close, in seconds, for 1st, 2nd and 3rd. The first number is the one to change: 0.12 (most of a length) gives a photo in about 4 races of 10, 0.15 in 46%, 0.3 in 71% (3,200 simulated races). The owner's limit is 40%.
export const CLOSE = [0.12, 0.014, 0.014];
export const REPLAY = { before: 1.2, after: 0.15, rate: 0.25 };            // seconds of the race shown before and after the line, and the speed it is shown at
export const PHOTO_SECONDS = 4.5;

export const marginOf = gap => MARGINS.find(([most]) => gap <= most + 1e-9)?.[1] ?? null;
// horses: every horse in the race, with `done` (0 while running) and `person`. Returns those home so far, first to last.
export const home = horses => horses.filter(h => h.done).sort((a, b) => a.done - b.done).map(h => ({ i: h.i, time: h.done, person: h.person }));
// Which place gets the photo, when it was as close as CLOSE says. There is never more than one, however many horses finish together: all of them are in the picture. Call it when four horses are home: the first three places are then settled.
// A place that involves a person comes before one that does not. Between AI horses, only 1st is worth a photo.
export function contested(order) {
  const near = [0, 1, 2].filter(k => order[k + 1]?.time && order[k + 1].time - order[k].time <= CLOSE[k] + 1e-9);
  const k = near.find(k => order[k].person || order[k + 1].person) ?? near.find(k => k === 0);
  if (k === undefined) return null;
  const gap = order[k + 1].time - order[k].time;
  return { place: k + 1, first: order[k].i, second: order[k + 1].i, time: order[k].time, gap, margin: marginOf(gap) };
}
// Everything in the photo: how far each nose is behind the line, in metres. The line stands at the nose of the horse that takes the place. Horses ahead of it are negative.
export const strip = (order, photo, behind = 7, ahead = 4) => order.map(o => ({ i: o.i, d: (o.time - photo.time) * LINE_SPEED })).filter(o => o.d <= behind && o.d >= -ahead);

// Keeps the last few seconds of the race for the replay, and stops once four horses are home, so that a rider who comes in much later does not push the finish off the tape.
// Feed it every server snapshot (or, riding alone, about 15 states a second).
const KEEP = ['s', 'x', 'v', 'vx', 'ph', 'effort', 'burst'];
export class Recorder {
  constructor(seconds = 6) { this.seconds = seconds; this.tape = []; this.full = false; }
  add(t, horses) {
    if (this.full || (this.tape.length && t <= this.tape.at(-1).t)) return;
    this.tape.push({ t, h: horses.map(h => Object.fromEntries(KEEP.map(k => [k, h[k]]))) });
    while (this.tape.at(-1).t - this.tape[0].t > this.seconds) this.tape.shift();
    const done = horses.map(h => h.done).filter(Boolean).sort((a, b) => a - b); if (done.length >= 4 && t > done[3] + REPLAY.after + 0.1) this.full = true;
  }
  // False if this phone was away for part of the finish: then go straight to the photo.
  covers(photo) { return this.tape.length > 1 && this.tape[0].t <= photo.time - REPLAY.before && this.tape.at(-1).t >= photo.time + photo.gap + REPLAY.after; }
  raw(t, i) { // smooth between two snapshots, using the speed at each
    let k = this.tape.findIndex(q => q.t > t); if (k < 0) k = this.tape.length - 1; if (k < 1) k = 1;
    const A = this.tape[k - 1], B = this.tape[k], a = A.h[i], b = B.h[i], T = B.t - A.t, w = Math.max(0, Math.min(1, (t - A.t) / T)), w2 = w * w, w3 = w2 * w;
    return { s: a.s * (2 * w3 - 3 * w2 + 1) + a.v * T * (w3 - 2 * w2 + w) + b.s * (3 * w2 - 2 * w3) + b.v * T * (w3 - w2),
      x: a.x + (b.x - a.x) * w, v: a.v + (b.v - a.v) * w, vx: a.vx + (b.vx - a.vx) * w, ph: a.ph + (b.ph - a.ph) * w, effort: a.effort, burst: b.burst > 0 ? b.burst : 0 };
  }
  // Every horse at race time t, nudged so that each one is on the line at exactly its finishing time.
  at(t, len, order) { return this.tape[0].h.map((_, i) => { const h = this.raw(t, i), o = order.find(q => q.i === i); if (o?.time) h.s += len - this.raw(o.time, i).s; return h; }); }
}
// Race time to show, given the seconds since the replay began; null when it is over.
export function replayTime(photo, sec) { const t = photo.time - REPLAY.before + sec * REPLAY.rate; return t > photo.time + photo.gap + REPLAY.after ? null : t; }
