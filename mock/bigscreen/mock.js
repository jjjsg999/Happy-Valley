// A moving mock-up of the big screen: the real scene and rules, with a race that rides itself.
import '@fontsource/titan-one/400.css'; import '@fontsource/nunito/600.css'; import '@fontsource/nunito/800.css'; import './font.css'; import '../../src/client/tv/tv.css';
import qrcode from 'qrcode-generator';
import { makeRace, step, COURSES } from '../../src/shared/race.js';
import { BigScreen } from '../../src/client/tv/tv.js';
import { makeSound } from '../../src/client/sound.js';
const sound = makeSound(); let off = false, whips = 0, frames = 0, since = 0;
const $ = id => document.getElementById(id), stage = $('stage'), PEOPLE = [['Ann', 4], ['Ben', 1], ['Mei', 7], ['Sam', 2]].map(([name, index], colour) => ({ name, index, colour, ready: colour < 3 }));
const set = { screen: 'race', view: 'tv', course: 'valley1200', time: 'night', riders: 4 }, STYLES = ['stalker', 'leader', 'closer', 'closer', 'stalker', 'leader', 'stalker', 'stalker', 'leader', 'closer'];
const seeded = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
let tv, R, wait = 9, acc = 0, seed = 20261224, t0 = 0, playing = true;
const people = () => PEOPLE.slice(0, set.riders);
function start(at = 'start') { // at: 'start', or how many metres are left for the leader
  R = makeRace(STYLES.map((style, i) => { const p = people().find(q => q.index === i); return { style, human: false, person: !!p, name: p?.name }; }), seeded(seed), COURSES[set.course], 'normal'); wait = at === 'start' ? 7 : at === 'gates' ? 3 : 0; acc = 0; off = wait <= 0; whips = 0; sound.quiet();
  tv.open({ course: set.course, time: set.time, riders: people(), race: { no: 1, of: 1 } }); tv.show(set.view);
  if (typeof at === 'number') while (COURSES[set.course].len - R.order[0].s > at) { step(R, 1 / 60); tv.time(R); }
}
function lobby() { const q = qrcode(0, 'M'); q.addData('https://happy-valley.jjjsg999.workers.dev/'); q.make(); tv.stage({ course: set.course, time: set.time }); tv.waiting({ code: 'TRFW', address: 'happy-valley.jjjsg999.workers.dev', qr: q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }), lobby: { game: 'single', course: set.course, time: set.time, mode: 'normal', random: false, riders: people().map((r, k) => ({ ...r, host: !k })) } }); }
const go = () => { set.screen === 'race' ? start() : lobby(); };
const GROUPS = [
  ['View', 'view', [['tv', 'TV broadcast'], ['split', 'Split screen']], () => { if (set.screen !== 'race') { set.screen = 'race'; go(); } else tv.show(set.view); }],
  ['Go to', 'moment', [['lobby', 'Waiting room'], ['start', 'Parade'], ['gates', 'Gates'], ['round', 'Back straight'], ['turn', 'Last bend'], ['home', 'Home straight'], ['line', 'Finish']], k => { const c = COURSES[set.course], b = c.bends.at(-1); set.screen = k === 'lobby' ? 'lobby' : 'race'; if (k === 'lobby') return lobby(); start({ start: 'start', gates: 'gates', round: c.len - 140, turn: b ? c.len - b.from - b.len * 0.4 : 520, home: 300, line: 105 }[k]); }],
  ['Course', 'course', Object.keys(COURSES).map(k => [k, { valley1200: 'Happy Valley 1200 m', valley1650: 'Happy Valley 1650 m', shatin1600: 'Sha Tin 1600 m', shatin1000: 'Sha Tin 1000 m' }[k]]), go],
  ['Time', 'time', [['day', 'Day'], ['night', 'Night']], go], ['Riders', 'riders', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], go]];
function controls() {
  $('panel').innerHTML = GROUPS.map(([name, key, list]) => `<fieldset><legend>${name}</legend>${list.map(([v, text]) => `<button type="button" data-key="${key}" data-v="${v}" ${key === 'moment' ? '' : `aria-pressed="${String(set[key]) === String(v)}"`}>${text}</button>`).join('')}</fieldset>`).join('') + '<fieldset><button type="button" id="pause" aria-pressed="false">Pause</button></fieldset><fieldset><button type="button" id="sound" aria-pressed="' + sound.on + '">Sound</button></fieldset><button type="button" id="full">Full screen</button>';
}
$('panel').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'full') return full(); if (b.id === 'sound') { sound.set(!sound.on); b.setAttribute('aria-pressed', String(sound.on)); return; } if (b.id === 'pause') { playing = !playing; b.setAttribute('aria-pressed', String(!playing)); return; }
  const g = GROUPS.find(q => q[1] === b.dataset.key), v = b.dataset.key === 'riders' ? +b.dataset.v : b.dataset.v; if (g[1] !== 'moment') { set[g[1]] = v; for (const o of b.parentElement.querySelectorAll('button')) o.setAttribute('aria-pressed', String(o === b)); } g[3](v); };
function full() { if (document.fullscreenElement) return document.exitFullscreen(); if (stage.classList.contains('full')) return stage.classList.remove('full'); const own = () => stage.classList.add('full'); try { const p = stage.requestFullscreen?.(); p ? p.catch(own) : own(); } catch { own(); } }
stage.onclick = () => stage.classList.remove('full');
addEventListener('keydown', e => { if (e.key === 'v' || e.key === 'V') { set.view = set.view === 'tv' ? 'split' : 'tv'; tv.show(set.view); controls(); } if (e.key === 'f' || e.key === 'F') full(); if (e.key === 'Escape') stage.classList.remove('full'); });
function loop(ms) {
  const dt = Math.min(0.1, (ms - t0) / 1000 || 0); t0 = ms; requestAnimationFrame(loop); if (!tv || document.hidden) return;
  if (set.screen === 'lobby') { sound.quiet(); return tv.idle(ms / 1000, dt); }
  if (playing) { if (wait > 0) wait -= dt; else { acc += dt; while (acc >= 1 / 60) { if (R.finished < 10 || R.t < R.order[0].done + 9) { step(R, 1 / 60); tv.time(R); } acc -= 1 / 60; } } }
  if (playing) { if (!off && wait <= 0) { off = true; sound.gate(); } if (off) { sound.race(R, R.order[0], COURSES[set.course]); const used = R.horses.reduce((a, h) => a + 3 - h.whips, 0); if (used > whips && COURSES[set.course].len - R.order[0].s < 260) sound.whip(); whips = used; } }
  tv.frame(R, playing ? dt : 0, wait); frames++; if (ms - since > 1000) { $('fps').textContent = `${Math.round(frames * 1000 / (ms - since))} pictures a second`; frames = 0; since = ms; }
}
controls();
Promise.race([Promise.all(['40px "Titan One"', '800 40px Nunito'].map(f => document.fonts.load(f)).concat(document.fonts.load('40px "Happy Valley TC"', '跑馬地沙田'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(() => { tv = new BigScreen(stage); const only = new URLSearchParams(location.search); if (only.has('still')) { tv.auto = tv.blend = false; document.head.insertAdjacentHTML('beforeend', '<style>.tv *{transition:none!important}</style>'); window.mock = { tv, set, start, lobby, race: () => R, run: (s, w) => { for (let k = 0; k < s * 60; k++) { step(R, 1 / 60); tv.time(R); } wait = w ?? 0; }, draw: (dt = 0.016, w = wait) => { tv.frame(R, dt, w); return { ...tv.info, shot: tv.dir.shot, t: R.t }; } }; go(); return; } go(); requestAnimationFrame(loop); });
