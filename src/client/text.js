// Every word the player reads is here. (The horse's shouts, such as "Ouch!", come from the race rules.)
import { TRACK } from '../shared/race.js';

export const T = {
  title: 'Happy Valley', tagline: 'Set your effort and leave it there. Watch the pack, find your spot, pick your moment.',
  nameLabel: 'Your name', namePlaceholder: 'Up to 12 letters', defaultName: 'Rider',
  create: 'Create a race', join: 'Join a race', alone: 'Ride alone', codeLabel: 'Race code', joinGo: 'Join', home: 'Home', connecting: 'Connecting…',
  badCode: 'A race code is four letters (no I or O).', noRace: 'There is no race with that code.', full: 'That race is full. Four riders is the limit.',
  noServer: 'Cannot reach the race server. Check your connection, or ride alone.', lost: 'Connection lost. Trying again…',
  lobby: 'Your race', aloneLobby: 'Ride alone', shareHint: 'Friends scan this, open the link, or type the code.', copy: 'Copy link', copied: 'Link copied', copyFail: 'Copy the address bar instead',
  pick: 'Pick your horse', ready: 'I am ready', readyOn: '✓ Ready', notReady: 'Not ready yet', start: 'Start race', waitHost: 'Waiting for the host to start', waitReady: 'Waiting for everyone to be ready',
  running: 'A race is running. You are in the next one.', you: 'you', host: 'host', isReady: 'ready', isAway: 'away', isRacing: 'racing', choosing: 'choosing', empty: 'Open place',
  styles: { leader: ['Leader', 'Happy in the first two'], stalker: ['Stalker', 'Happy in 3rd to 5th'], closer: ['Closer', 'Happy behind other horses'] },
  entries: 'The runners', gate: 'Gate', go: 'And they’re off!', sprint: 'Sprint point!', winner: 'Winner!',
  horses: ['Morning Star', 'Jade Lantern', 'Copper Kettle', 'Night Ferry', 'Lucky Plum', 'Silver Wok', 'Harbour Mist', 'Red Envelope', 'Bamboo Flyer', 'Paper Kite'],
  effort: ['Rein in', 'Settle', 'Press', 'Drive'], effortLabel: 'Effort', stamina: 'Stamina', heart: 'Heart', whip: 'Whip', left: n => `${n} left`, moveLeft: 'Move left', moveRight: 'Move right',
  toGo: s => `${Math.max(0, Math.ceil(TRACK.len - s))} m to go`,
  ord: n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'),
  canvas: '3D horse race seen from behind your horse',
  result: 'Result', won: 'You won!', placed: p => `You finished ${p}`, again: 'Race again', noTime: 'no time', seconds: t => `${t.toFixed(2)} s`,
  tip: (pct, stamina, rank) => `Your horse was happy for ${pct}% of the run-up. ` + (pct < 45 ? 'Spend longer in its favourite spot to fill Heart.' : stamina > 14 ? `You had ${stamina} stamina unused: go to Drive sooner.` : stamina < 1 && rank > 3 ? 'It ran out of stamina: settle earlier, or wait a little longer to Drive.' : 'Well judged. Try another style.'),
  mood: { won: 'We won!', done: 'Good run', letGo: 'Let me go!', flying: 'Flying!', holdOn: 'Hold on…', boxed: 'Boxed in!', happy: 'Happy here', forward: 'Too far forward for me', shelter: 'I want shelter', back: 'Too far back for me', ease: 'Ease off a little', ready: 'Ready' },
};

export function mood(h) { // what the horse is saying, as in the prototype
  const m = T.mood, left = TRACK.len - h.s, [a, b] = h.st.zone;
  if (h.done) return h.rank === 1 ? m.won : m.done;
  if (h.sayT > 0) return h.say;
  if (left <= TRACK.sprint) return h.effort < 3 ? m.letGo : h.heart > 0 && h.stamina > 0 ? m.flying : m.holdOn;
  if (h.blocked) return m.boxed;
  if (h.happy) return m.happy;
  if (a >= 5) return h.cover ? m.forward : m.shelter;
  return h.rank < a ? m.forward : h.rank > b ? m.back : m.ease;
}
