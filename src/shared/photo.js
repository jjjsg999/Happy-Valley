// When there is a photo finish, and how far apart the two horses were.
export const PHOTO_GAP = 0.05; // seconds
export const PHOTO_SPEED = 17.5; // metres a second: every horse in the replay runs at this, so the picture's order is the times' order

// order: [{ i, time }] from first to last. people: gate indexes of people's horses. Returns [ahead, behind] or null.
export function photoPair(order, people) {
  const close = (a, b) => a && b && a.time && b.time && b.time - a.time <= PHOTO_GAP;
  if (close(order[0], order[1])) return [order[0], order[1]];
  const p = order.filter(o => people.includes(o.i));
  for (let k = 1; k < p.length; k++) if (close(p[k - 1], p[k])) return [p[k - 1], p[k]];
  return null;
}
export const isPhoto = (order, people) => !!photoPair(order, people);
export function margin(seconds) {
  const m = seconds * PHOTO_SPEED;
  return m < 0.15 ? 'nose' : m < 0.3 ? 'shortHead' : m < 0.55 ? 'head' : 'neck';
}
