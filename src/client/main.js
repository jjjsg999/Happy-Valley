// Screens: setup (first visit), home, lobby, countdown, race, photo finish, result; and for a cup: opening, pick, table, podium.
import '@fontsource/titan-one/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/800.css';
import './style.css';
import qrcode from 'qrcode-generator';
import { COURSES, MODES } from '../shared/race.js';
import { GATES, TIMES, programme, cupTimes, usualTime } from '../shared/cup.js';
import { STYLE_KEYS } from '../shared/field.js';
import { CODE_RE, GAMES, makeCode, cleanName } from '../shared/protocol.js';
import { contested, home as homeOrder, replayTime, PHOTO_SECONDS } from '../shared/photo.js';
import { Coach } from '../shared/coach.js';
import { View, RIDER_COLOURS, BOT_COLOURS, RISE, PODIUM_TIME } from './view.js';
import { SILKS } from './scene.js';
import { courseCard } from './maps.js';
import { makeControls, lockPage } from './controls.js';
import { Local, Alone, Shared } from './sessions.js';
import { Net } from './net.js';
import { makeSound, renderPeak } from './sound.js';
import { T, TEXT, LANGUAGES, HTML_LANG, language, useLanguage, guessLanguage, mood, coachLine } from './text.js';

const $ = id => document.getElementById(id), now = () => performance.now() / 1000, panel = $('panel');
const testing = new URLSearchParams(location.search).has('test');
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'style') e.style.cssText = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); } e.append(...kids.filter(k => k !== null && k !== false && k !== undefined)); return e; };
const stored = (box, k) => { try { return box.getItem(k) || ''; } catch { return ''; } }, store = (box, k, v) => { try { box.setItem(k, v); } catch {} };
const button = (label, cls, onclick, props = {}) => h('button', { type: 'button', className: cls, textContent: label, onclick, ...props });

let name = cleanName(stored(localStorage, 'hv-name')), style = STYLE_KEYS.includes(stored(localStorage, 'hv-style')) ? stored(localStorage, 'hv-style') : 'stalker';
let token = stored(sessionStorage, 'hv-token'); if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); store(sessionStorage, 'hv-token', token); }
// net is the line to the room: a Net to the server, or a Local room for Ride alone.
let screen = 'home', net = null, lobby = null, cup = null, session = null, run = null, photo = null, coach = null, podium = null, wake = null, last = 0;
let big = null; // set while this page is a big screen that only watches: see tv/watch.js
let choice = {}, openingEnds = 0, opened = false, sendPrefs = false, deadline = 0, tableFrom = '';
const solo = () => !!net?.local;
// what the host chose last time
const prefs = () => ({ game: GAMES.find(g => String(g) === stored(localStorage, 'hv-game')) ?? 'single', course: Object.hasOwn(COURSES, stored(localStorage, 'hv-course')) ? stored(localStorage, 'hv-course') : 'valley1200', time: lastTime(), mode: Object.hasOwn(MODES, stored(localStorage, 'hv-mode')) ? stored(localStorage, 'hv-mode') : 'normal', random: stored(localStorage, 'hv-random') === '1' });

const sound = makeSound();
const view = new View(broken => { $('no3d').hidden = !broken; document.body.classList.toggle('broken', broken); });
const controls = makeControls(m => { if (!session || (screen !== 'race' && screen !== 'countdown')) return; session.input(now(), m); net?.send({ k: 'in', ...m }); });
lockPage();
// Behind the menus: horses in slow motion on the course that comes next, so that it is already built, and everything in it prepared, when its race starts.
let leaders = []; // after a race, the horses in the order they finished
const lastTime = () => { const t = stored(localStorage, 'hv-time'); return TIMES.includes(t) ? t : usualTime(lastCourse()); };
const lastCourse = () => { const k = stored(localStorage, 'hv-course'); return Object.hasOwn(COURSES, k) ? k : 'valley1200'; };
const showBackdrop = ([course, time, final = false] = [lastCourse(), lastTime()]) => { if (!view.still || view.still.course !== course || view.still.time !== time || view.still.final !== final || view.still.leaders !== leaders) { view.hero(course, leaders, { time, final }); if (view.still) view.still.leaders = leaders; } };
const cupRace = (k = Math.min(cup.race, cup.of - 1)) => [cup.courses[k], cupTimes(cup.courses)[k], k === cup.of - 1];
const nextRace = () => { if (cup) return cupRace(); if (!lobby) return [lastCourse(), lastTime()]; if (lobby.game === 'single') return [lobby.course, lobby.time]; const p = programme(lobby.game); return [p[0], cupTimes(p)[0]]; }; // course, day or night, and whether it is a cup final

const note = text => { $('note').textContent = text || ''; };
function show(name_, ...kids) {
  const same = screen === name_, top = panel.scrollTop;
  screen = name_; document.body.dataset.screen = name_;
  document.body.classList.toggle('menu', name_ !== 'race'); panel.replaceChildren(...kids.filter(Boolean)); panel.scrollTop = same ? top : 0; panel.className = name_;
  if (name_ !== 'race') { $('banner').style.opacity = 0; $('streaks').style.opacity = 0; }
  if (name_ !== 'podium') { $('podiumtags').replaceChildren(); podium = null; view.endPodium?.(); }
  if (name_ !== 'photo' && name_ !== 'replay') { photo = null; view.onShot = null; }
  soundButtons();
}

// ---- sound switch ----
function soundButtons() {
  const label = sound.on ? T.soundOn : T.soundOff;
  $('snd').textContent = sound.on ? '🔊' : '🔇'; $('snd').setAttribute('aria-label', label); $('snd').setAttribute('aria-pressed', String(sound.on));
  if ($('sound')) { $('sound').textContent = `${sound.on ? '🔊' : '🔇'} ${label}`; $('sound').setAttribute('aria-pressed', String(sound.on)); }
}
const flipSound = () => { sound.set(!sound.on); soundButtons(); };
$('snd').onclick = flipSound;

// ---- language and first visit ----
function speak(k) { // changes every label at once; the signs are drawn again when the letters have arrived
  useLanguage(k); document.documentElement.lang = HTML_LANG[language]; document.title = T.title; controls.relabel(); view.relabel?.();
  $('no3dtitle').textContent = T.no3d; $('no3dhelp').textContent = T.no3dHelp; soundButtons();
  if (language === 'zh') document.fonts.load('400 92px "Happy Valley TC"', T.signSprint).then(() => { if (language === 'zh') { view.relabel?.(); view.redraw(); } }).catch(() => {});
}
const keepLanguage = () => store(localStorage, 'hv-lang', language);
const nameInput = changed => h('input', { id: 'name', maxLength: 12, value: name, placeholder: T.namePlaceholder, autocomplete: 'nickname', enterKeyHint: 'done',
  oninput: e => { name = cleanName(e.target.value); store(localStorage, 'hv-name', name); changed?.(); }, onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); } }); // Enter while composing picks a Chinese word
function setup(then) {
  const langs = h('div', { className: 'row langs', role: 'group', 'aria-label': 'Language 語言' }, ...Object.entries(LANGUAGES).map(([k, label]) => button(label, '', () => { speak(k); setup(then); }, { 'data-lang': k, lang: HTML_LANG[k], 'aria-pressed': String(k === language) })));
  show('setup', h('h1', { textContent: T.welcome }), h('b', { textContent: 'Language 語言' }), langs, h('label', {}, h('b', { textContent: T.nameLabel }), nameInput()), button(T.next, 'main', () => { keepLanguage(); then(); }, { id: 'next' }));
  showBackdrop();
}

// ---- home ----
function home(message = '') {
  net?.leave(); net = null; lobby = null; cup = null; session = null; leaders = []; letSleep(); sound.quiet(); sound.hush(false);
  history.replaceState(null, '', location.pathname + (testing ? '?test=1' : ''));
  const other = language === 'zh' ? 'en' : 'zh';
  const code = h('input', { id: 'code', maxLength: 4, placeholder: 'ABCD', autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, 'aria-label': T.codeLabel, style: 'text-transform:uppercase;letter-spacing:.2em;text-align:center', onkeydown: e => { if (e.key === 'Enter') joinTyped(); } });
  const joinTyped = () => { const c = code.value.trim().toUpperCase(); if (!CODE_RE.test(c)) return note(T.badCode); enter(c); };
  const joinRow = h('div', { className: 'row', id: 'joinrow', hidden: true }, code, button(T.joinGo, 'btn dark', joinTyped, { id: 'joingo' }));
  show('home', h('div', { className: 'top' }, h('h1', { textContent: T.title }), button(LANGUAGES[other], '', () => { speak(other); keepLanguage(); home(); }, { id: 'lang', lang: HTML_LANG[other] })), h('p', { textContent: T.tagline }),
    h('label', {}, h('b', { textContent: T.nameLabel }), nameInput()),
    button(T.create, 'main', () => enter(makeCode(), { create: true }), { id: 'create' }),
    h('div', { className: 'row' }, button(T.join, 'btn', () => { joinRow.hidden = false; code.focus(); }, { id: 'join' }), button(T.alone, 'btn', rideAlone, { id: 'alone' })),
    joinRow, roomy() && button(T.watch, 'btn dark', () => watchMenu(), { id: 'watch' }), button('', 'quiet', flipSound, { id: 'sound' }), h('p', { className: 'credit', textContent: T.credit }));
  soundButtons(); note(message); showBackdrop();
}
// ---- a computer that only watches: it takes no riding place ----
const roomy = () => matchMedia('(min-width: 900px) and (min-height: 480px) and (any-hover: hover)').matches; // a computer, not a phone
function watchMenu() {
  const code = h('input', { id: 'watchcode', maxLength: 4, placeholder: 'ABCD', autocomplete: 'off', spellcheck: false, 'aria-label': T.codeLabel, style: 'text-transform:uppercase;letter-spacing:.2em;text-align:center', onkeydown: e => { if (e.key === 'Enter') go(); } });
  const go = () => { const c = code.value.trim().toUpperCase(); if (!CODE_RE.test(c)) return note(T.badCode); watchRoom(c); };
  note(''); show('watchmenu', h('h2', { textContent: T.watchTitle }), h('p', { textContent: T.watchHint }), button(T.watchNew, 'main', () => watchRoom(makeCode(), { create: true }), { id: 'watchnew' }),
    h('label', {}, h('b', { textContent: T.watchCode }), h('div', { className: 'row' }, code, button(T.watchGo, 'btn dark', go, { id: 'watchgo' }))), button(T.home, 'btn', () => home(), { id: 'back' }));
}
async function watchRoom(code, how = {}, full = true) {
  net?.leave(); net = null; note(''); const root = $('tv'); root.hidden = false; screen = 'watch'; document.body.dataset.screen = 'watch'; document.activeElement?.blur(); let rested = false;
  if (full && !testing) root.requestFullscreen?.()?.catch(() => {}); // at once: a browser allows it only straight after a click
  const { Watch } = await import('./tv/watch.js');
  big = new Watch({ root, code, how, sound, testing, ready: () => { rested = true; view.rest(); panel.replaceChildren(); },
    exit: message => {
      big = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (rested) { store(sessionStorage, 'hv-say', message); return location.replace(location.pathname + (testing ? '?test=1' : '')); } // this page has let go of its own picture: start afresh
      root.hidden = true; home(message);
    } });
}
const who = () => ({ name, style, token });
function enter(code, how = {}) {
  net?.close(); lobby = null; cup = null; sendPrefs = !!how.create; note(T.connecting);
  net = new Net(code, who, how, { // with no name, each phone shows "Rider" in its own language
    message: received,
    lost: () => note(T.lost),
    unreachable: () => { net = null; home(T.noServer); },
  });
  history.replaceState(null, '', `${location.pathname}?room=${code}${testing ? '&test=1' : ''}`);
  for (const b of panel.querySelectorAll('button:not(#alone)')) b.disabled = true;
}
function rideAlone() { net?.leave(); cup = null; lobby = null; note(''); sendPrefs = true; net = new Local(who, received); net.flush(); }

// ---- what the room says ----
function received(m) {
  if (m.k === 'pong') { session?.p?.setRtt(m.rtt); return; }
  if (m.k === 'full') return home(T.full);
  if (m.k === 'none') return home(T.noRace);
  if (m.k === 'taken') { net.close(); return enter(makeCode(), { create: true }); }
  if (m.k === 'old') { if (!stored(sessionStorage, 'hv-reloaded')) { store(sessionStorage, 'hv-reloaded', '1'); return location.reload(); } return home(T.reload); }
  if (m.k === 'lobby') return lobbyNews(m);
  if (m.k === 'start') { opened = true; cup = null; const at_ = now(); session = solo() ? new Alone(m, net.room.race, at_) : new Shared(m, net.rtt, at_); session.cup = m.cup; session.final = m.final; net.pace(500); return beginRace(m); }
  if (m.k === 's') { session?.snapshot(now(), m); return; }
  if (m.k === 'result') { if (session) session.result = m.order; return; }
  if (m.k === 'cup') return cupNews(m);
  if (m.k === 'again') { session = null; cup = null; opened = false; sound.quiet(); if (screen !== 'home' && screen !== 'lobby') showLobby(); }
}
function lobbyNews(m) {
  const first = !lobby; lobby = m; note(''); sound.hush(m.screens > 0); document.body.classList.toggle('hushed', m.screens > 0); // a big screen in the room makes the sound
  const pace = m.racing && session ? 500 : 4000; if (net.every !== pace) net.pace(pace);
  const mine = m.riders.find(r => r.id === m.you); if (mine) style = mine.style;
  if (sendPrefs && mine?.host) { sendPrefs = false; net.send({ k: 'setup', ...prefs() }); }
  if (cup && !m.cup) cup = null;
  if (screen === 'home' || screen === 'lobby') showLobby();
  else if (!m.racing && !session?.result && (screen === 'race' || screen === 'countdown' || screen === 'pick' || screen === 'opening' || screen === 'table')) { session = null; letSleep(); showLobby(); } // it ended while we were away
  if (screen === 'lobby') showBackdrop(nextRace());
}
const viewingRace = () => session && ['countdown', 'race', 'replay', 'photo', 'result'].includes(screen);
function cupNews(m) {
  cup = m; deadline = m.left === null ? 0 : now() + m.left; store(localStorage, 'hv-mode', m.mode);
  if (m.phase === 'pick') {
    if (session) { session = null; letSleep(); sound.quiet(); }
    if (tableFrom !== `${m.race}`) { tableFrom = `${m.race}`; choice = {}; }
    if (m.mine) choice = { style: m.mine.style, gate: m.mine.gate };
    if (m.race === 0 && !opened && screen !== 'pick') return showOpening();
    return showPick();
  }
  opened = false; tableFrom = '';
  if (viewingRace()) return; // the result screen goes on to the table by itself
  if (m.phase === 'table') showTable(); else if (m.phase === 'podium' && screen !== 'podium' && screen !== 'final') showPodium();
}

// ---- lobby ----
function stylePicker(onpick) {
  const box = h('div', { className: 'styles', role: 'group', 'aria-label': T.pick });
  for (const k of STYLE_KEYS) box.append(h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(k === style), onclick: () => { style = k; store(localStorage, 'hv-style', k); onpick(k); } }, h('b', { className: 'big', textContent: T.styles[k][0] }), T.styles[k][1]));
  return box;
}
const segments = (label, id, keys, now_, text, choose) => h('div', { className: 'seg', id, role: 'group', 'aria-label': label }, ...keys.map(k => button(text(k), '', () => choose(k), { 'data-v': String(k), 'aria-pressed': String(k === now_) })));
// The host chooses the game, the course and Normal or Expert. Everyone else sees the choice.
function choices(host) {
  const s = { game: lobby.game, course: lobby.course, time: lobby.time, mode: lobby.mode, random: lobby.random };
  const set = change => { const v = { ...s, ...change }; store(localStorage, 'hv-game', String(v.game)); store(localStorage, 'hv-course', v.course); store(localStorage, 'hv-time', v.time); store(localStorage, 'hv-mode', v.mode); store(localStorage, 'hv-random', v.random ? '1' : '0'); net.send({ k: 'setup', ...v }); };
  const single = s.game === 'single', kind = k => T.orders[k];
  return h('div', { id: 'choices', 'data-game': String(s.game), 'data-course': s.course, 'data-time': s.time, 'data-mode': s.mode, 'data-random': String(!!s.random) },
    host ? segments(T.gameLabel, 'games', GAMES, s.game, k => T.games[k], game => set({ game })) : h('b', { className: 'big', textContent: T.games[s.game] }),
    host && single && segments(T.courseLabel, 'courses', Object.keys(COURSES), s.course, k => T.courses[k][0], course => set({ course, time: COURSES[course].place === COURSES[s.course].place ? s.time : usualTime(course) })), // another place starts at its usual time
    !single && (host ? segments(T.orderLabel, 'orders', ['fixed', 'random'], s.random ? 'random' : 'fixed', kind, k => set({ random: k === 'random' })) : h('b', { textContent: kind(s.random ? 'random' : 'fixed') })),
    single ? courseCard(s.course, '', s.time, host && (time => set({ time }))) : !s.random && h('div', { className: 'courses' }, ...programme(s.game).map((k, i, all) => courseCard(k, 'mini', cupTimes(all)[i]))),
    host ? segments(T.modeLabel, 'modes', Object.keys(MODES), s.mode, k => T.modes[k][0], mode => set({ mode })) : h('b', { textContent: T.modes[s.mode][0] }),
    h('p', { className: 'hint', id: 'modeline', textContent: T.modes[s.mode][1] }));
}
function showLobby() {
  if (!lobby) return;
  const me = lobby.riders.find(r => r.id === lobby.you); if (!me) return;
  sound.quiet();
  if (solo()) {
    show('lobby', h('h2', { textContent: T.aloneLobby }), h('div', { id: 'actions' }, choices(true), lobby.game === 'single' && h('b', { textContent: T.pick }), lobby.game === 'single' && stylePicker(k => net.send({ k: 'style', style: k })),
      button(T.start, 'main', () => { net.send({ k: 'ready', ready: true }); net.send({ k: 'start' }); }, { id: 'start' })), button(T.home, 'btn', () => home(), { id: 'back' }));
    return showBackdrop(nextRace());
  }
  const again = screen === 'lobby' && panel.dataset.code === lobby.code && $('riders');
  const url = `${location.origin}${location.pathname}?room=${lobby.code}`;
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  const qrBox = h('div', { className: 'qr', role: 'img', 'aria-label': url }); qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); // our own address only
  const copy = button(T.copy, 'btn', async () => { try { await navigator.clipboard.writeText(url); copy.textContent = T.copied; } catch { copy.textContent = T.copyFail; } }, { id: 'copy' });
  const riders = h('ul', { className: 'riders', id: 'riders' });
  for (let k = 0; k < 4; k++) {
    const r = lobby.riders[k];
    if (!r) { riders.append(h('li', { className: 'open', textContent: T.empty })); continue; }
    const tags = [r.id === lobby.you && T.you, r.host && T.host].filter(Boolean).join(T.comma);
    riders.append(h('li', { style: `border-left-color:${RIDER_COLOURS[r.colour]}` },
      h('span', { className: 'who', textContent: r.name || T.defaultName }), h('span', { className: 'tail', textContent: tags }),
      lobby.game === 'single' && h('span', { className: 'tail', textContent: T.styles[r.style][0] }), h('span', { className: 'tail', textContent: r.away ? T.isAway : r.racing ? T.isRacing : r.ready ? `✓ ${T.isReady}` : T.choosing })));
  }
  const all = lobby.riders.every(r => r.ready);
  const actions = lobby.racing ? [h('p', { id: 'running' }, h('b', { textContent: lobby.cup ? T.cupRunning(lobby.cup.race, lobby.cup.of) : T.running }))] : [
    choices(me.host),
    lobby.game === 'single' && stylePicker(k => net.send({ k: 'style', style: k })),
    h('div', { className: 'row' }, button(me.ready ? T.readyOn : T.ready, me.ready ? 'btn dark' : 'btn', () => net.send({ k: 'ready', ready: !me.ready }), { id: 'ready', 'aria-pressed': String(me.ready) }),
      me.host && button(T.start, 'main', () => net.send({ k: 'start' }), { id: 'start', disabled: !all })),
    (!me.host || !all) && h('p', { textContent: all ? T.waitHost : T.waitReady }),
  ];
  actions.push(h('p', { className: 'hint', id: 'screentip', textContent: `📺 ${lobby.screens ? T.screenOn : T.screenTip}` }));
  if (again) { // only the parts that change are redrawn, so a name being typed is not interrupted
    $('riders').replaceWith(riders); $('actions').replaceChildren(...actions.filter(Boolean)); return;
  }
  // someone who came straight in by link has not been asked for a name yet
  const nameBox = !name && h('label', { id: 'namebox' }, h('b', { textContent: T.nameLabel }), nameInput(() => net.send({ k: 'name', name })));
  show('lobby', h('div', { className: 'share' }, h('div', {}, h('div', { className: 'code', id: 'roomcode', textContent: lobby.code }), h('p', { className: 'hint', textContent: T.shareHint }), h('div', { className: 'row' }, copy, button(T.home, 'btn', () => home(), { id: 'back' }))), qrBox),
    nameBox, riders, h('div', { id: 'actions' }, ...actions.filter(Boolean)));
  panel.dataset.code = lobby.code; showBackdrop(nextRace());
}

// ---- the cup: names and colours ----
const riderName = r => r.person ? r.name || T.defaultName : T.rivals[r.bot];
const riderColour = r => r.person ? RIDER_COLOURS[r.colour] : BOT_COLOURS[r.bot];

// ---- the cup: opening and pick ----
const leaveButton = () => button(T.home, 'quiet', () => home(), { id: 'back' }); // the AI rides on for a rider who leaves
function showOpening() {
  openingEnds = now() + Math.max(0, cup.left - 30); // the opening takes the time in front of the first pick
  deadline = now() + cup.left;
  show('opening', h('h2', { textContent: T.cupTitle }), h('div', { className: 'courses', id: 'programme' }, ...cup.courses.map((k, i) => courseCard(k, 'mini', cupRace(i)[1]))),
    h('ul', { className: 'lines' }, ...T.opening.map(text => h('li', { textContent: text }))), h('p', { className: 'hint' }, h('b', { textContent: `${T.modes[cup.mode][0]} · ${T.modes[cup.mode][1]}` })),
    button(T.toPick, 'main', () => { opened = true; showPick(); }, { id: 'topick' }));
  showBackdrop(cupRace(0));
}
function showPick() {
  opened = true;
  if (!cup || cup.phase !== 'pick') return;
  showBackdrop(cupRace());
  const me = cup.riders.find(r => r.id === cup.you), key = cup.courses[cup.race], course = COURSES[key], final = cup.race === cup.of - 1;
  const horses = h('div', { className: 'styles horses', role: 'group', 'aria-label': T.pick }, ...STYLE_KEYS.map(k => h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(choice.style === k), onclick: () => { choice.style = k; showPick(); } },
    h('b', { className: 'big', textContent: T.styles[k][0] }), h('span', { textContent: T.styles[k][1] }), course.best === k && h('em', { className: 'suits', textContent: T.suits }))));
  const picked = cup.mine && cup.mine.style === choice.style && cup.mine.gate === choice.gate;
  const friends = cup.riders.filter(r => r.person && r.id !== cup.you);
  show('pick', h('div', { className: 'top' }, h('h2', { textContent: T.pick }), h('b', { id: 'secs', textContent: '' })),
    h('p', {}, h('b', { textContent: `${T.raceOf(cup.race + 1, cup.of)}${final ? ` · ${T.finalDouble}` : ''} · ${T.modes[cup.mode][0]}` }), h('span', { className: 'hint', textContent: ` ${T.points(me.points)}` })),
    courseCard(key, '', cupRace()[1]), horses,
    cup.mode === 'normal' && choice.style && h('p', { id: 'job', textContent: T.coach[`job.${choice.style}`] }),
    h('div', { className: 'gates' }, h('b', { textContent: T.gateLabel }), segments(T.gateLabel, 'gates', ['any', ...Object.keys(GATES)], choice.gate ?? 'any', k => T.gates[k], g => { choice.gate = g === 'any' ? undefined : g; showPick(); })),
    button(picked ? T.rideOn : T.ride, picked ? 'btn dark' : 'main', () => net.send({ k: 'pick', style: choice.style, gate: choice.gate }), { id: 'ride', disabled: !choice.style }),
    h('p', { className: 'hint', textContent: T.secret }),
    friends.length > 0 && h('b', { textContent: T.others }),
    friends.length > 0 && h('ul', { className: 'riders', id: 'friendsleft' }, ...friends.map(r => h('li', { style: `border-left-color:${riderColour(r)}` }, h('span', { className: 'who', textContent: riderName(r) }),
      h('span', { className: 'tail', textContent: T.points(r.points) }), h('span', { className: 'tail state', textContent: r.gone ? T.gone : r.away ? T.isAway : cup.picked.includes(r.id) ? `✓ ${T.hasPicked}` : T.choosingNow })))),
    leaveButton());
  tick();
}
function tick() { // the pick's clock
  if (screen === 'pick' && $('secs')) $('secs').textContent = T.secs(Math.max(0, Math.ceil(deadline - now())));
}

// ---- countdown and race ----
function horseName(e, i) { return e.human ? e.name || T.defaultName : session.cup ? T.rivals[+e.id.slice(2)] : T.horses[i]; }
function beginRace(m) {
  const roster = session.roster, mine = { index: session.index, colour: roster[session.index].colour || 0 };
  view.begin(m.course, roster.map((e, index) => ({ index, name: horseName(e, index), colour: e.colour, human: e.human })).filter(e => e.human && e.index !== mine.index), mine,
    { time: session.time = m.time, final: session.final, names: roster.map((e, i) => horseName(e, i)) });
  session.course = COURSES[m.course]; session.key = m.course; session.mode = m.mode;
  controls.reset(session.me); run = { off: false, finishedAt: 0, banner: 0, stage: '', whips: 3, said: '' };
  const style = roster[session.index].style; coach = m.mode === 'normal' ? new Coach(style, { goodRuns: goodRuns(style) }) : null; session.style = style;
  note(''); keepAwake(); document.activeElement?.blur(); raceFrame(now(), 0);
}
// How many good races this phone has had with a style: the coach says less once the lesson is learnt.
const goodRuns = style => +stored(localStorage, `hv-good-${style}`) || 0;
function entryList() {
  return h('ol', { className: 'list', id: 'entries' }, ...session.roster.map((e, i) => h('li', { className: `${e.human ? 'rider' : ''} ${i === session.index ? 'mine' : ''}`, style: e.human ? `background:${RIDER_COLOURS[e.colour]};border-left-color:${RIDER_COLOURS[e.colour]}` : `border-left-color:${SILKS[i][0]}` },
    h('b', { textContent: i + 1 }), h('span', { className: 'who', textContent: horseName(e, i) }), h('span', { className: 'tail', textContent: T.styles[e.style][0] }), session.cup && h('span', { className: 'tail pts', textContent: T.points(session.cup.points[e.id]) }))));
}
function banner(text, secondsUp = 1.6, sub = '') { $('banner').replaceChildren(text, ...(sub ? [h('small', { textContent: sub })] : [])); $('banner').style.opacity = 1; run.banner = secondsUp; }
// The horse's speech bubble: the coach's line, or else one of the five things a horse says. Empty means no bubble.
function bubble(text) { if (text !== run.said) { run.said = text; $('bubble').textContent = text; } }
// The places of the two horses waiting for a photo.
function waiting(race) {
  const photo = race.finished >= 4 && contested(homeOrder(race.horses.map((q, i) => ({ done: q.done, person: session.roster[i].human }))));
  return photo ? { [photo.first]: true, [photo.second]: true } : null;
}
function raceFrame(t, dt) {
  const { race, me } = session.frame(t, dt), wait = session.goAt - t, course = session.course, speed = session.speed || 1;
  if (wait > 3 / speed) { // four seconds to read the field
    if (run.stage !== 'entries') {
      run.stage = 'entries';
      show('countdown', h('h2', { textContent: session.cup ? T.raceOf(session.cup.race + 1, session.cup.of) : T.entries }), coach && h('p', { id: 'job' }, h('b', { textContent: T.coach[`job.${session.style}`] }), h('br'), T.coach[session.key]),
        courseCard(session.key, 'mini', session.time), h('p', { className: 'hint', id: 'modeline', textContent: `${T.modes[session.mode][0]} · ${T.modes[session.mode][1]}` }), entryList());
      view.hero(session.key, [session.index], { time: session.time, final: session.final }); // your own horse in front
    }
    return;
  }
  if (screen !== 'race') { show('race'); view.size(); view.snap = true; run.said = null; }
  if (wait > 0) { $('banner').textContent = Math.ceil(wait * speed); $('banner').style.opacity = 1; run.banner = 0.2; run.stage = 'count'; }
  else if (!run.off) { run.off = true; if (wait > -1.5) { banner(T.go, 1.2); sound.gate(); } }
  if (run.off) {
    if (me.whips < run.whips) sound.whip();
    run.whips = me.whips;
    if (!run.passed && course.len - me.s <= course.sprint) { run.passed = true; banner(T.sprint, 2.2, me.heart >= 70 ? T.bigHeart : me.heart >= 35 ? T.heartReady : T.letsGo); }
    if (me.done && !run.finishedAt) { run.finishedAt = t; }
    sound.race(race, me, course);
  }
  if (run.banner > 0 && (run.banner -= dt) <= 0) $('banner').style.opacity = 0;
  const held = waiting(race);
  if (me.done && !run.cheered) { run.cheered = true; banner(held?.[me.i] ? T.photo : me.rank === 1 ? T.winner : T.ord(me.rank)); }
  const key = coach && run.off ? coach.look(race, me, dt * speed) : null;
  bubble(me.done ? '' : key ? coachLine(key, coach.side, session.style) : run.off ? mood(me, course) : '');
  run.key = key;
  controls.show(me); view.draw(race, me, dt, held);
  if (session.result && run.finishedAt && t - run.finishedAt > 1.2 / speed || session.result && t - (session.resultAt ||= t) > 2.5 / speed) finishUp(race, me);
}
function finishUp(race, me) {
  letSleep(); controls.release(); session.last = { race, me };
  // The coach's report, and one more good race for the style if the horse did its job.
  if (coach) { const place = session.result.findIndex(o => o.i === session.index) + 1; session.report = coach.report(place); if (session.report.good) store(localStorage, `hv-good-${session.style}`, String(goodRuns(session.style) + 1)); coach = null; }
  const order = session.result.map(o => ({ ...o, person: session.roster[o.i].human })), shot = contested(order);
  if (shot && !view.dead) return startReplay(order, shot, race);
  showResult();
}

// ---- after a close finish: the replay from the stands in slow motion, then the photo ----
function startReplay(order, shot, race) {
  photo = null; show('replay'); view.size();
  photo = { order, shot, race, start: now(), last: now(), phase: 'replay' };
  $('photoword').textContent = T.replay; $('photomargin').textContent = ''; $('photoskip').textContent = T.skip;
  if (!session.tape.covers(shot)) return showPhoto();
  photoFrame(now());
}
function photoFrame(t) {
  const p = photo; if (!p) return;
  const dt = Math.min(0.1, t - p.last); p.last = t;
  if (p.phase === 'replay') {
    const at_ = replayTime(p.shot, (t - p.start) * (session.speed || 1));
    if (at_ === null) return showPhoto();
    const horses = session.tape.at(at_, session.course.len, p.order); horses.forEach((q, i) => { q.i = i; });
    view.replay(horses, at_, p.shot.first, dt * 0.25); sound.hear(0.45);
  } else if (t - p.start >= PHOTO_SECONDS / (session.speed || 1)) endPhoto();
}
const raceDay = () => { const d = new Date(), two = n => String(n).padStart(2, '0'); return `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`; };
function showPhoto() {
  const p = photo, keep = p, course = session.course, place = TEXT.en.places2[course.place], both = `${place.toUpperCase()}  ${TEXT.zh.places2[course.place]}`;
  keep.phase = 'photo'; keep.start = now();
  show('photo'); photo = keep; view.size();
  const horses = session.roster.map((_, i) => { const q = p.race.horses[i], done = p.order.find(o => o.i === i)?.time; return done && session.tape.tape.length > 1 ? { ...session.tape.raw(done, i), i } : { ...q, i }; });
  p.data = { order: p.order, photo: p.shot, horses, title: [both, `${session.cup ? session.cup.race + 1 : 1}   ${raceDay()}`] };
  view.onShot = drawPhoto; drawPhoto(); sound.hear(0.6);
}
function drawPhoto() {
  const p = photo; if (!p || p.phase !== 'photo') return;
  const out = view.photo(p.data); if (!out) return;
  const { box, line } = out, wire = $('wire'), tag = $('phototag'), winner = p.shot.first;
  p.line = line; p.box = box;
  wire.style.left = `${box.x + line * box.w}px`; wire.style.top = `${box.y}px`; wire.style.height = `${box.h}px`;
  wire.classList.remove('in'); wire.offsetWidth; wire.classList.add('in');
  $('tagword').textContent = T.photoFor[p.shot.place - 1]; view.crest($('crest'));
  // the crest and the words stay clear of the horses: beside the line, at the top, or lower down if a horse ahead is up there
  const low = out.list.some(o => o.d < -0.5);
  tag.style.left = `${box.x + 8}px`; tag.style.top = low ? `${box.y + box.h - tag.offsetHeight - 8}px` : `${box.y + box.h * 0.16}px`; // under the board
  $('photoword').textContent = ''; $('photomargin').textContent = T.by(horseName(session.roster[winner], winner), T.margins[p.shot.margin]); $('photoskip').textContent = T.skip;
}
function endPhoto() { if (screen === 'photo') showResult(); }
$('stage').addEventListener('click', e => {
  if (screen === 'replay') { e.preventDefault(); showPhoto(); }
  else if (screen === 'photo') { e.preventDefault(); if (now() - photo.start > 0.25) endPhoto(); }
  else if (screen === 'podium' && podium && now() - podium.start > 1) { e.preventDefault(); showFinal(); }
});

// ---- result ----
// Three lines from the coach: the best moment, Heart at the sprint point, and one thing to try.
function report() {
  const r = session.report; if (!r) return null;
  const [key, n] = r.best;
  return h('ul', { id: 'report', className: 'report' }, ...[typeof T.report[key] === 'function' ? T.report[key](n) : T.report[key], T.report.heart(r.heart), T.report[r.next[0]]].map(text => h('li', { textContent: text })));
}
function showResult() {
  const { race, me } = session.last, order = session.result, place = order.findIndex(o => o.i === session.index) + 1;
  const inCup = !!session.cup;
  const list = h('ol', { className: 'list', id: 'order' }, ...order.map((o, k) => {
    const e = session.roster[o.i];
    return h('li', { 'data-i': o.i, className: `${e.human ? 'rider' : ''} ${o.i === session.index ? 'mine' : ''}`, style: e.human ? `background:${RIDER_COLOURS[e.colour]};border-left-color:${RIDER_COLOURS[e.colour]}` : `border-left-color:${SILKS[o.i][0]}` },
      h('b', { textContent: k + 1 }), h('span', { className: 'who', textContent: horseName(e, o.i) }),
      h('span', { className: 'tail time', textContent: o.time ? T.seconds(o.time) : '' }), inCup && h('span', { className: 'tail pts', textContent: T.gained(o.points) }));
  }));
  const buttons = inCup ? [button(T.seeStandings, 'main', showTable, { id: 'tostandings' })]
    : [button(T.again, 'main', () => net.send({ k: 'again' }), { id: 'again' }), button(T.home, 'btn', () => home(), { id: 'back' })];
  show('result', h('h2', { textContent: place === 1 ? T.won : T.placed(T.ord(place)) }), report(), list, h('div', { className: 'row' }, ...buttons));
  session.shown = now(); leaders = order.map(o => o.i);
  showBackdrop([session.key, session.time, session.final]); // the same course, with the first horses home in front
}

// ---- the cup: table, podium and the last table ----
function standingsList(order, prev, gained) {
  const rows = order.map((id, k) => {
    const r = cup.riders.find(q => q.id === id);
    return h('li', { 'data-id': String(id), className: `${r.person ? 'rider' : ''} ${id === cup.you ? 'mine' : ''}`, style: r.person ? `background:${riderColour(r)};border-left-color:${riderColour(r)}` : `border-left-color:${riderColour(r)}` },
      h('b', { textContent: k + 1 }), h('span', { className: 'who', textContent: riderName(r) }), r.person && (r.gone || r.away) && h('span', { className: 'tail', textContent: r.gone ? T.gone : T.isAway }),
      gained && h('span', { className: 'tail gained', textContent: T.gained(gained[id] ?? 0) }), h('span', { className: 'tail pts', textContent: T.points(r.points) }));
  });
  return h('ol', { className: 'list standings', id: 'table' }, ...rows);
}
function showTable() {
  if (!cup) return;
  if (cup.phase === 'podium') return showPodium();
  if (cup.phase !== 'table') return;
  const fresh = screen !== 'table', over = cup.race >= cup.of, tapped = cup.tapped.includes(cup.you);
  const list = standingsList(cup.order, cup.prev, cup.gained);
  show('table', h('h2', { textContent: T.standings }), h('p', {}, h('b', { textContent: T.raceOf(cup.race, cup.of) })), list,
    button(tapped ? T.waiting : over ? T.toPodium : T.nextRace, tapped ? 'btn dark' : 'main', () => net.send({ k: 'next' }), { id: 'nextrace', disabled: tapped }), leaveButton());
  if (!fresh || !cup.prev) return;
  const rows = [...list.children], height = rows.length > 1 ? rows[1].offsetTop - rows[0].offsetTop : 0;
  const move = rows.map((li, k) => { const was = cup.prev.map(String).indexOf(li.dataset.id); return was < 0 ? 0 : (was - k) * height; });
  rows.forEach((li, k) => { li.style.transform = `translateY(${move[k]}px)`; });
  list.offsetHeight; // draw the old order first
  setTimeout(() => rows.forEach(li => { li.style.transition = 'transform 1.2s ease'; li.style.transform = ''; }), 500);
}
function showPodium() {
  session = null; letSleep();
  const top = cup.order.slice(0, 3).map(id => cup.riders.find(r => r.id === id)), mine = cup.order.indexOf(cup.you) + 1;
  if (view.dead) return showFinal();
  show('podium', mine > 3 && h('p', { id: 'yourplace' }, h('b', { textContent: T.yourPlace(T.ord(mine)) })), h('p', { className: 'hint', textContent: T.tapOn }));
  view.setCourse(cup.courses.at(-1), { time: 'night', final: true }); view.size(); view.startPodium(top.map(r => ({ colour: riderColour(r) })));
  const tags = top.map((r, k) => h('div', { className: 'ptag', 'data-place': String(k + 1), style: `background:${riderColour(r)}` }, h('small', { textContent: T.places[k] }), h('b', { textContent: riderName(r) }), h('span', { textContent: T.points(0) })));
  $('podiumtags').replaceChildren(...tags); podium = { start: now(), top, tags, cheered: false };
  podiumFrame(now());
}
function podiumFrame(t) {
  const p = podium, e = t - p.start, spots = view.drawPodium(e); if (!spots) return;
  p.tags.forEach((tag, k) => {
    const q = spots[k], u = Math.max(0, Math.min(1, (e - RISE[k] - 1.2) / 1.2)), half = tag.offsetWidth / 2;
    tag.style.display = q.up >= 0.6 ? '' : 'none'; tag.style.left = Math.max(half + 4, Math.min(view.w - half - 4, q.x)) + 'px'; tag.style.top = Math.max(tag.offsetHeight + 4, q.y) + 'px';
    tag.lastChild.textContent = T.points(Math.round(p.top[k].points * u));
  });
  // long names on a narrow screen: the champion's tag moves up, clear of the other two
  const [first, ...others] = p.tags; let bottom = parseFloat(first.style.top);
  for (const o of others) if (o.style.display !== 'none' && Math.abs(parseFloat(o.style.left) - parseFloat(first.style.left)) < (o.offsetWidth + first.offsetWidth) / 2 + 4) bottom = Math.min(bottom, parseFloat(o.style.top) - o.offsetHeight - 4);
  first.style.top = Math.max(first.offsetHeight + 4, bottom) + 'px';
  if (!p.cheered && e > RISE[0] + 1.8) { p.cheered = true; sound.gate(); }
  sound.hear(e > RISE[0] + 1.8 ? 0.7 : 0.15);
  if (e >= PODIUM_TIME) showFinal();
}
function showFinal() {
  if (!cup) return;
  sound.quiet();
  const mine = cup.order.indexOf(cup.you) + 1;
  show('final', h('h2', { textContent: T.finalTable }), h('p', { id: 'yourplace' }, h('b', { textContent: T.yourPlace(T.ord(mine)) })), standingsList(cup.order, null, null),
    h('div', { className: 'row' }, button(T.anotherCup, 'main', () => net.send({ k: 'again' }), { id: 'another' }), button(T.toLobby, 'btn', () => net.send({ k: 'lobby' }), { id: 'tolobby' })),
    button(T.home, 'btn', () => home(), { id: 'back' }));
  showBackdrop(cupRace(cup.of - 1));
}

const heroMoves = new URLSearchParams(location.search).has('hero'); // the browser tests keep the picture still, unless they ask
view.heroAlways = heroMoves;
function loop(ms) {
  requestAnimationFrame(loop);
  const t = now(), dt = Math.min(0.5, (ms - last) / 1000 || 0.016); last = ms;
  if (document.hidden) return;
  if (big) return big.frame(t, dt);
  if (solo()) net.frame(dt);
  if (screen === 'countdown' || screen === 'race') { if (session) raceFrame(t, dt); }
  else if (screen === 'replay' || screen === 'photo') photoFrame(t);
  else if (screen === 'result') { if (session?.cup && cup && t - session.shown > 9 / (session.speed || 1) ) showTable(); }
  else if (screen === 'podium') podiumFrame(t);
  else if (screen === 'opening') { if (t >= openingEnds) showPick(); }
  else if (screen === 'pick') tick();
  if (screen !== 'race' && (!testing || heroMoves)) view.moveHero(dt);
}

// ---- staying awake, leaving and coming back ----
async function keepAwake() { try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
function letSleep() { try { wake?.release(); } catch {} wake = null; }
document.addEventListener('visibilitychange', () => {
  if (big) return;
  const racing = screen === 'race' || screen === 'countdown';
  if (document.hidden) { controls.release(); if (racing && !solo()) net?.send({ k: 'away' }); return; }
  last = performance.now();
  if (racing) keepAwake();
  if (net && !solo()) { if (racing) session?.resync(); if (net.ws) net.ping(); else net.open(); }
});
addEventListener('pagehide', () => controls.release());

// ---- start ----
(async () => {
  await Promise.race([document.fonts.load('20px "Titan One"'), new Promise(r => setTimeout(r, 1000))]).catch(() => {});
  const room = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  const watching = (new URLSearchParams(location.search).get('screen') || '').toUpperCase(), said = stored(sessionStorage, 'hv-say'); store(sessionStorage, 'hv-say', '');
  const begin = () => { if (CODE_RE.test(watching)) return watchRoom(watching, { link: true }, false); home(said); if (CODE_RE.test(room)) enter(room, { link: true }); }; // a shared link goes straight to the lobby; a reload during a race comes back to the same horse
  const chosen = stored(localStorage, 'hv-lang');
  speak(LANGUAGES[chosen] ? chosen : guessLanguage(navigator.languages));
  if (LANGUAGES[chosen] || CODE_RE.test(watching)) begin(); else setup(begin); // the first visit asks for a language and a name
  requestAnimationFrame(loop);
})();

if (testing) window.__hv = { // read-only game state for the browser tests, plus a way to cut the line
  state: () => ({ screen, solo: solo(), code: lobby?.code, you: lobby?.you, riders: lobby?.riders, racing: lobby?.racing, game: lobby?.game, lobbyCourse: lobby?.course, lobbyTime: lobby?.time, lobbyMode: lobby?.mode,
    index: session?.index, result: session?.result?.map(o => o.i), order: session?.result, raceT: session?.p?.race.t ?? session?.race?.t, course: session?.key, time: session?.time, mode: session?.p?.race.mode ?? session?.race?.mode, roster: session?.roster,
    me: session && (({ s, x, vx, effort, steer, whips, stamina, done, rank, heart, happy, near, tired, max }) => ({ s, x, vx, effort, steer, whips, stamina, done, rank, heart, happy, near, tired, max }))(session.me), info: view.info, size: { w: view.w, h: view.h },
    cup, photo: photo && { phase: photo.phase, pair: [photo.shot.first, photo.shot.second], place: photo.shot.place, margin: photo.shot.margin, line: photo.line, box: photo.box }, sound: sound.state(), bubble: run?.said ?? '', coach: coach ? run?.key ?? null : undefined, coaching: !!coach, report: session?.report, railGap: session && screen === 'race' && !view.dead ? view.railGap(session.me) : null }),
  cut: () => { if (net) { net.held = true; net.ws?.close(); net.ws = null; clearInterval(net.pinger); } },
  restore: () => { if (net) { net.held = false; net.since = 0; session?.resync?.(); net.open(); } },
  screen: () => big?.state(), big: () => big,
  send: m => (net ?? big?.net)?.send(m), // only a test server listens to {k: 'test'}
  renderPeak,
  arch: () => ({ course: view.world?.course?.key ?? view.key, time: view.world?.time, final: !!view.world?.final }), // what the 3D world is built as
  peak: () => { const p = view.peak; view.peak = { calls: 0, triangles: 0 }; return p; }, // the dearest frame since last asked
  // Draws the podium on its own, to count what it costs.
  podium: (course, t = PODIUM_TIME) => { show('budget'); view.setCourse(course, { time: 'night', final: true }); view.size(); view.startPodium(BOT_COLOURS.slice(0, 3).map(colour => ({ colour }))); view.drawPodium(t * 0.5); view.drawPodium(t); return view.info; },
};
