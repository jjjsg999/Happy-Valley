// Screens: setup (first visit), home, lobby, countdown, race, photo finish, result; and for a cup: opening, pick, table, podium.
import '@fontsource/titan-one/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/800.css';
import './style.css';
import qrcode from 'qrcode-generator';
import { makeRace, step, COURSES, MODES } from '../shared/race.js';
import { canRide, isTired, runsLeft, GATES } from '../shared/cup.js';
import { makeField, STYLE_KEYS } from '../shared/field.js';
import { CODE_RE, GAMES, makeCode, cleanName } from '../shared/protocol.js';
import { photoPair, margin, PHOTO_SPEED } from '../shared/photo.js';
import { View, RIDER_COLOURS, BOT_COLOURS, RISE, PODIUM_TIME, NOSE } from './view.js';
import { SILKS } from './scene.js';
import { courseCard } from './maps.js';
import { makeControls, lockPage } from './controls.js';
import { Local, Alone, Shared } from './sessions.js';
import { Net } from './net.js';
import { makeSound, renderPeak } from './sound.js';
import { T, LANGUAGES, HTML_LANG, language, useLanguage, guessLanguage } from './text.js';

const $ = id => document.getElementById(id), now = () => performance.now() / 1000, panel = $('panel');
const testing = new URLSearchParams(location.search).has('test');
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'style') e.style.cssText = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); } e.append(...kids.filter(k => k !== null && k !== false && k !== undefined)); return e; };
const stored = (box, k) => { try { return box.getItem(k) || ''; } catch { return ''; } }, store = (box, k, v) => { try { box.setItem(k, v); } catch {} };
const button = (label, cls, onclick, props = {}) => h('button', { type: 'button', className: cls, textContent: label, onclick, ...props });

let name = cleanName(stored(localStorage, 'hv-name')), style = STYLE_KEYS.includes(stored(localStorage, 'hv-style')) ? stored(localStorage, 'hv-style') : 'stalker';
let token = stored(sessionStorage, 'hv-token'); if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); store(sessionStorage, 'hv-token', token); }
// net is the line to the room: a Net to the server, or a Local room for Ride alone.
let screen = 'home', net = null, lobby = null, cup = null, session = null, run = null, photo = null, podium = null, wake = null, last = 0;
let choice = {}, openingEnds = 0, opened = false, sendPrefs = false, deadline = 0, tableFrom = '';
const solo = () => !!net?.local;
// what the host chose last time
const prefs = () => ({ game: GAMES.find(g => String(g) === stored(localStorage, 'hv-game')) ?? 'single', course: Object.hasOwn(COURSES, stored(localStorage, 'hv-course')) ? stored(localStorage, 'hv-course') : 'classic', mode: Object.hasOwn(MODES, stored(localStorage, 'hv-mode')) ? stored(localStorage, 'hv-mode') : 'normal' });

const sound = makeSound();
const view = new View(broken => { $('no3d').hidden = !broken; document.body.classList.toggle('broken', broken); });
const controls = makeControls(m => { if (!session || (screen !== 'race' && screen !== 'countdown')) return; session.input(now(), m); net?.send({ k: 'in', ...m }); });
lockPage();
// the picture behind the menus: a race some way down the track
const backdrop = makeRace(makeField([]).map(e => ({ ...e }))); for (let i = 0; i < 60 * 13; i++) step(backdrop, 1 / 60);
// Drawn behind the menus on the course that comes next, so that it is already built when its race starts.
const showBackdrop = (course = 'classic') => view.drawStill(course, backdrop, backdrop.horses[3]);
const nextCourse = () => cup ? cup.courses[Math.min(cup.race, cup.of - 1)] : !lobby ? 'classic' : lobby.game === 'single' ? lobby.course : programme(lobby.game)[0];

const note = text => { $('note').textContent = text || ''; };
function show(name_, ...kids) {
  const same = screen === name_, top = panel.scrollTop;
  screen = name_; document.body.dataset.screen = name_;
  document.body.classList.toggle('menu', name_ !== 'race'); panel.replaceChildren(...kids.filter(Boolean)); panel.scrollTop = same ? top : 0; panel.className = name_;
  if (name_ !== 'race') { $('banner').style.opacity = 0; $('streaks').style.opacity = 0; }
  if (name_ !== 'podium') { $('podiumtags').replaceChildren(); podium = null; view.endPodium?.(); }
  if (name_ !== 'photo') { photo = null; document.body.classList.remove('frozen'); }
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
  if (language === 'zh') document.fonts.load('400 92px "Happy Valley TC"', T.signSprint + T.signFinish).then(() => { if (language === 'zh') { view.relabel?.(); if (view.still && !session) showBackdrop(nextCourse()); } }).catch(() => {});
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
  net?.leave(); net = null; lobby = null; cup = null; session = null; letSleep(); sound.quiet();
  history.replaceState(null, '', location.pathname + (testing ? '?test=1' : ''));
  const other = language === 'zh' ? 'en' : 'zh';
  const code = h('input', { id: 'code', maxLength: 4, placeholder: 'ABCD', autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, 'aria-label': T.codeLabel, style: 'text-transform:uppercase;letter-spacing:.2em;text-align:center', onkeydown: e => { if (e.key === 'Enter') joinTyped(); } });
  const joinTyped = () => { const c = code.value.trim().toUpperCase(); if (!CODE_RE.test(c)) return note(T.badCode); enter(c); };
  const joinRow = h('div', { className: 'row', id: 'joinrow', hidden: true }, code, button(T.joinGo, 'btn dark', joinTyped, { id: 'joingo' }));
  show('home', h('div', { className: 'top' }, h('h1', { textContent: T.title }), button(LANGUAGES[other], '', () => { speak(other); keepLanguage(); home(); }, { id: 'lang', lang: HTML_LANG[other] })), h('p', { textContent: T.tagline }),
    h('label', {}, h('b', { textContent: T.nameLabel }), nameInput()),
    button(T.create, 'main', () => enter(makeCode(), { create: true }), { id: 'create' }),
    h('div', { className: 'row' }, button(T.join, 'btn', () => { joinRow.hidden = false; code.focus(); }, { id: 'join' }), button(T.alone, 'btn', rideAlone, { id: 'alone' })),
    joinRow, button('', 'quiet', flipSound, { id: 'sound' }));
  soundButtons(); note(message); showBackdrop();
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
  if (m.k === 'start') { opened = true; cup = null; const at_ = now(); session = solo() ? new Alone(m, net.room.race, at_) : new Shared(m, net.rtt, at_); session.cup = m.cup; net.pace(500); return beginRace(m); }
  if (m.k === 's') { if (session && !solo()) session.snapshot(now(), m); return; }
  if (m.k === 'result') { if (session) session.result = m.order; return; }
  if (m.k === 'cup') return cupNews(m);
  if (m.k === 'again') { session = null; cup = null; opened = false; sound.quiet(); if (screen !== 'home' && screen !== 'lobby') showLobby(); }
}
function lobbyNews(m) {
  const first = !lobby; lobby = m; note('');
  const pace = m.racing && session ? 500 : 4000; if (net.every !== pace) net.pace(pace);
  const mine = m.riders.find(r => r.id === m.you); if (mine) style = mine.style;
  if (sendPrefs && mine?.host) { sendPrefs = false; net.send({ k: 'setup', ...prefs() }); }
  if (cup && !m.cup) cup = null;
  if (screen === 'home' || screen === 'lobby') showLobby();
  else if (!m.racing && !session?.result && (screen === 'race' || screen === 'countdown' || screen === 'pick' || screen === 'opening' || screen === 'table')) { session = null; letSleep(); showLobby(); } // it ended while we were away
  if (screen === 'lobby' && view.key !== nextCourse()) showBackdrop(nextCourse());
}
const viewingRace = () => session && ['countdown', 'race', 'photo', 'result'].includes(screen);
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
  const s = { game: lobby.game, course: lobby.course, mode: lobby.mode };
  const set = change => { const v = { ...s, ...change }; store(localStorage, 'hv-game', String(v.game)); store(localStorage, 'hv-course', v.course); store(localStorage, 'hv-mode', v.mode); net.send({ k: 'setup', ...v }); };
  const single = s.game === 'single';
  return h('div', { id: 'choices', 'data-game': String(s.game), 'data-course': s.course, 'data-mode': s.mode },
    host ? segments(T.gameLabel, 'games', GAMES, s.game, k => T.games[k], game => set({ game })) : h('b', { className: 'big', textContent: T.games[s.game] }),
    host && single && segments(T.courseLabel, 'courses', Object.keys(COURSES), s.course, k => T.courses[k][0], course => set({ course })),
    single ? courseCard(s.course) : h('div', { className: 'courses' }, ...programme(s.game).map(k => courseCard(k, 'mini'))),
    host ? segments(T.modeLabel, 'modes', Object.keys(MODES), s.mode, k => T.modes[k][0], mode => set({ mode })) : h('b', { textContent: T.modes[s.mode][0] }),
    h('p', { className: 'hint', id: 'modeline', textContent: T.modes[s.mode][1] }));
}
const programme = n => n === 3 ? ['dash', 'hill', 'long'] : ['classic', 'dash', 'hill', 'long', 'classic'];
function showLobby() {
  if (!lobby) return;
  const me = lobby.riders.find(r => r.id === lobby.you); if (!me) return;
  sound.quiet();
  if (solo()) {
    show('lobby', h('h2', { textContent: T.aloneLobby }), h('div', { id: 'actions' }, choices(true), lobby.game === 'single' && h('b', { textContent: T.pick }), lobby.game === 'single' && stylePicker(k => net.send({ k: 'style', style: k })),
      button(T.start, 'main', () => { net.send({ k: 'ready', ready: true }); net.send({ k: 'start' }); }, { id: 'start' })), button(T.home, 'btn', () => home(), { id: 'back' }));
    return showBackdrop(nextCourse());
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
  if (again) { // only the parts that change are redrawn, so a name being typed is not interrupted
    $('riders').replaceWith(riders); $('actions').replaceChildren(...actions.filter(Boolean)); return;
  }
  // someone who came straight in by link has not been asked for a name yet
  const nameBox = !name && h('label', { id: 'namebox' }, h('b', { textContent: T.nameLabel }), nameInput(() => net.send({ k: 'name', name })));
  show('lobby', h('div', { className: 'share' }, h('div', {}, h('div', { className: 'code', id: 'roomcode', textContent: lobby.code }), h('p', { className: 'hint', textContent: T.shareHint }), h('div', { className: 'row' }, copy, button(T.home, 'btn', () => home(), { id: 'back' }))), qrBox),
    nameBox, riders, h('div', { id: 'actions' }, ...actions.filter(Boolean)));
  panel.dataset.code = lobby.code; showBackdrop(nextCourse());
}

// ---- the cup: names and colours ----
const riderName = r => r.person ? r.name || T.defaultName : T.rivals[r.bot];
const riderColour = r => r.person ? RIDER_COLOURS[r.colour] : BOT_COLOURS[r.bot];

// ---- the cup: opening and pick ----
const leaveButton = () => button(T.home, 'quiet', () => home(), { id: 'back' }); // the AI rides on for a rider who leaves
function showOpening() {
  openingEnds = now() + Math.max(0, cup.left - 30); // the opening takes the time in front of the first pick
  deadline = now() + cup.left;
  show('opening', h('h2', { textContent: T.cupTitle }), h('div', { className: 'courses', id: 'programme' }, ...cup.courses.map(k => courseCard(k, 'mini'))),
    h('ul', { className: 'lines' }, ...T.opening.map(text => h('li', { textContent: text }))), h('p', { className: 'hint' }, h('b', { textContent: `${T.modes[cup.mode][0]} · ${T.finalDouble}` })),
    button(T.toPick, 'main', () => { opened = true; showPick(); }, { id: 'topick' }));
  showBackdrop();
}
function showPick() {
  opened = true;
  if (!cup || cup.phase !== 'pick') return;
  if (view.key !== cup.courses[cup.race] || screen !== 'pick') showBackdrop(cup.courses[cup.race]);
  const me = cup.riders.find(r => r.id === cup.you), key = cup.courses[cup.race], course = COURSES[key], final = cup.race === cup.of - 1;
  const left = runsLeft({ races: cup.of }, me);
  if (choice.style && !canRide({ races: cup.of }, me, choice.style)) delete choice.style;
  const horses = h('div', { className: 'styles horses', role: 'group', 'aria-label': T.pick }, ...STYLE_KEYS.map(k => {
    const can = canRide({ races: cup.of }, me, k), tags = [course.best === k && ['suits', T.suits], can && isTired(me, k) && ['tired', T.tired], !can && ['ran', T.ran]].filter(Boolean);
    return h('button', { type: 'button', 'data-k': k, disabled: !can, 'data-left': String(left[k]), 'aria-pressed': String(choice.style === k), onclick: () => { choice.style = k; showPick(); } },
      h('b', { className: 'big', textContent: T.styles[k][0] }), h('span', { textContent: T.styles[k][1] }), ...tags.map(([c, text]) => h('em', { className: c, textContent: text })));
  }));
  const picked = cup.mine && cup.mine.style === choice.style && cup.mine.gate === choice.gate;
  const friends = cup.riders.filter(r => r.person && r.id !== cup.you);
  show('pick', h('div', { className: 'top' }, h('h2', { textContent: T.pick }), h('b', { id: 'secs', textContent: '' })),
    h('p', {}, h('b', { textContent: `${T.raceOf(cup.race + 1, cup.of)}${final ? ` · ${T.finalDouble}` : ''} · ${T.modes[cup.mode][0]}` })),
    courseCard(key), horses,
    h('div', { className: 'gates' }, h('b', { textContent: T.gateLabel }), segments(T.gateLabel, 'gates', ['any', ...Object.keys(GATES)], choice.gate ?? 'any', k => T.gates[k], g => { choice.gate = g === 'any' ? undefined : g; showPick(); })),
    button(picked ? T.rideOn : T.ride, picked ? 'btn dark' : 'main', () => net.send({ k: 'pick', style: choice.style, gate: choice.gate }), { id: 'ride', disabled: !choice.style }),
    h('p', { className: 'hint', textContent: T.secret }),
    friends.length > 0 && h('b', { textContent: T.others }),
    friends.length > 0 && h('ul', { className: 'riders', id: 'friendsleft' }, ...friends.map(r => h('li', { style: `border-left-color:${riderColour(r)}` }, h('span', { className: 'who', textContent: riderName(r) }),
      h('span', { className: 'tail', textContent: STYLE_KEYS.filter(k => canRide({ races: cup.of }, r, k)).map(k => T.styles[k][0]).join(T.comma) || T.none }),
      h('span', { className: 'tail state', textContent: r.gone ? T.gone : r.away ? T.isAway : cup.picked.includes(r.id) ? `✓ ${T.hasPicked}` : T.choosingNow })))),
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
  view.begin(m.course, roster.map((e, index) => ({ index, name: horseName(e, index), colour: e.colour, human: e.human })).filter(e => e.human && e.index !== mine.index), mine);
  session.course = COURSES[m.course]; session.key = m.course; session.mode = m.mode; session.lastX = [];
  controls.reset(session.me); run = { happy: 0, t: 0, passed: false, off: false, finishedAt: 0, banner: 0, stage: '', whips: 3, soon: 0, heart: null };
  note(''); keepAwake(); document.activeElement?.blur(); raceFrame(now(), 0);
}
function entryList() {
  return h('ol', { className: 'list', id: 'entries' }, ...session.roster.map((e, i) => h('li', { className: `${e.human ? 'rider' : ''} ${i === session.index ? 'mine' : ''}`, style: e.human ? `background:${RIDER_COLOURS[e.colour]};border-left-color:${RIDER_COLOURS[e.colour]}` : `border-left-color:${SILKS[i][0]}` },
    h('b', { textContent: i + 1 }), h('span', { className: 'who', textContent: horseName(e, i) }), h('span', { className: 'tail', textContent: T.styles[e.style][0] }), session.cup && h('span', { className: 'tail pts', textContent: T.points(session.cup.points[e.id]) }))));
}
function banner(text, secondsUp = 1.6, sub = '') { $('banner').replaceChildren(text, ...(sub ? [h('small', { textContent: sub })] : [])); $('banner').style.opacity = 1; run.banner = secondsUp; }
function raceFrame(t, dt) {
  const { race, me } = session.frame(t, dt), wait = session.goAt - t, course = session.course, speed = session.speed || 1;
  race.horses.forEach((q, i) => { const left = course.len - q.s; if (left >= 0 && left < 30) session.lastX[i] = q.x; });
  if (wait > 3 / speed) { // four seconds to read the field
    if (run.stage !== 'entries') {
      run.stage = 'entries';
      show('countdown', h('h2', { textContent: session.cup ? T.raceOf(session.cup.race + 1, session.cup.of) : T.entries }), courseCard(session.key, 'mini'), h('p', { className: 'hint', id: 'modeline', textContent: `${T.modes[session.mode][0]} · ${T.modes[session.mode][1]}` }), entryList());
      view.drawStill(session.key, race, me);
    }
    return;
  }
  if (screen !== 'race') { show('race'); view.size(); view.snap = true; }
  if (wait > 0) { $('banner').textContent = Math.ceil(wait * speed); $('banner').style.opacity = 1; run.banner = 0.2; run.stage = 'count'; }
  else if (!run.off) { run.off = true; if (wait > -1.5) { banner(T.go, 1.2); sound.gate(); } }
  if (run.off) {
    if (me.s < course.len - course.sprint) { run.t += dt; if (me.happy) run.happy += dt; }
    if (me.whips < run.whips) { sound.whip(); if (course.len - me.s > course.sprint) run.soon += run.whips - me.whips; }
    run.whips = me.whips;
    if (!run.passed && course.len - me.s <= course.sprint) { run.passed = true; run.heart = Math.round(me.heart); banner(T.sprint, 2.2, me.heart >= 70 ? T.bigHeart : me.heart >= 35 ? T.someHeart : T.littleHeart); }
    if (me.done && !run.finishedAt) { run.finishedAt = t; banner(me.rank === 1 ? T.winner : T.ord(me.rank)); }
    sound.race(race, me, course);
  }
  if (run.banner > 0 && (run.banner -= dt) <= 0) $('banner').style.opacity = 0;
  controls.show(me); view.draw(race, me, dt);
  if (session.result && t - (run.finishedAt || (run.finishedAt = t)) > 1.5 / speed) finishUp(race, me);
}
function finishUp(race, me) {
  letSleep(); controls.release(); session.last = { race, me };
  const order = session.result, pair = photoPair(order, session.roster.map((e, i) => e.human ? i : -1).filter(i => i >= 0));
  if (pair && !view.dead) return startPhoto(pair);
  showResult();
}

// ---- photo finish: the last 20 m at quarter speed from beside the line, then a freeze as the first nose touches it ----
const PHOTO_LEAD = 20, PHOTO_HOLD = 1.3;
function startPhoto(pair) {
  show('photo'); document.body.dataset.screen = 'photo';
  const [a, b] = pair, winner = horseName(session.roster[a.i], a.i), name_ = margin(b.time - a.time);
  $('photoword').textContent = T.photo; $('photomargin').textContent = ''; $('photoskip').textContent = T.skip;
  photo = { start: now(), pair, t1: a.time, words: T.by(winner, T.margins[name_]), margin: name_, frozen: false };
  view.size(); photoFrame(now());
}
function photoFrame(t) {
  const p = photo, len = session.course.len, run_ = PHOTO_LEAD / PHOTO_SPEED / 0.25, e = t - p.start;
  const tau = p.t1 - PHOTO_LEAD / PHOTO_SPEED + Math.min(e, run_) * 0.25, ph = 0.25 + (tau - p.t1) * PHOTO_SPEED / 7.4;
  const horses = session.roster.map((_, i) => { const o = session.result.find(q => q.i === i), T_ = o.time || p.t1 + 3; return { s: len - NOSE - PHOTO_SPEED * (T_ - tau), x: session.lastX[i] ?? 1.2 + i * 1.2, ph }; });
  p.horses = horses;
  if (e >= run_ && !p.frozen) { p.frozen = true; document.body.classList.add('frozen'); $('photomargin').textContent = p.words; }
  view.photo(horses, (horses[p.pair[0].i].x + horses[p.pair[1].i].x) / 2); sound.hear(0.5);
  if (e >= run_ + PHOTO_HOLD) endPhoto();
}
function endPhoto() { if (screen === 'photo') showResult(); }
$('stage').addEventListener('click', e => {
  if (screen === 'photo') { e.preventDefault(); endPhoto(); }
  else if (screen === 'podium' && podium && now() - podium.start > 1) { e.preventDefault(); showFinal(); }
});

// ---- result ----
function normalTip(place, pct, me) { // something done well first, then one tip
  const praise = pct >= 45 ? T.praise.happy(pct) : run.heart >= 70 ? T.praise.heart(run.heart) : place <= 3 ? T.praise.top() : !run.soon && me.whips < 3 ? T.praise.whip() : T.praise.home();
  const advice = run.soon ? 'soon' : pct < 45 ? 'happy' : session.course.hills.length && place > 5 ? 'hills' : me.stamina > 14 ? 'early' : me.stamina < 1 && place > 3 ? 'spent' : 'other';
  return `${praise} ${T.advice[advice]}`;
}
function showResult() {
  const { race, me } = session.last, order = session.result, place = order.findIndex(o => o.i === session.index) + 1, pct = Math.round(100 * run.happy / Math.max(1, run.t));
  const inCup = !!session.cup;
  const list = h('ol', { className: 'list', id: 'order' }, ...order.map((o, k) => {
    const e = session.roster[o.i];
    return h('li', { 'data-i': o.i, className: `${e.human ? 'rider' : ''} ${o.i === session.index ? 'mine' : ''}`, style: e.human ? `background:${RIDER_COLOURS[e.colour]};border-left-color:${RIDER_COLOURS[e.colour]}` : `border-left-color:${SILKS[o.i][0]}` },
      h('b', { textContent: k + 1 }), h('span', { className: 'who', textContent: horseName(e, o.i) }),
      e.human && o.heart !== null && h('span', { className: 'tail heart', textContent: T.heartWas(o.heart) }),
      h('span', { className: 'tail time', textContent: o.time ? T.seconds(o.time) : T.noTime }), inCup && h('span', { className: 'tail pts', textContent: T.gained(o.points) }));
  }));
  const buttons = inCup ? [button(T.seeStandings, 'main', showTable, { id: 'tostandings' })]
    : [button(T.again, 'main', () => net.send({ k: 'again' }), { id: 'again' }), button(T.home, 'btn', () => home(), { id: 'back' })];
  show('result', h('h2', { textContent: place === 1 ? T.won : T.placed(T.ord(place)) }),
    h('p', { id: 'tip', textContent: session.mode === 'normal' ? normalTip(place, pct, me) : T.tip(pct, Math.round(me.stamina), place) }), list, h('div', { className: 'row' }, ...buttons));
  session.shown = now();
  view.drawStill(session.key, race, me);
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
  view.setCourse(cup.courses.at(-1)); view.size(); view.startPodium(top.map(r => ({ colour: riderColour(r) })));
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
  showBackdrop();
}

function loop(ms) {
  requestAnimationFrame(loop);
  const t = now(), dt = Math.min(0.5, (ms - last) / 1000 || 0.016); last = ms;
  if (document.hidden) return;
  if (solo()) net.frame(dt);
  if (screen === 'countdown' || screen === 'race') { if (session) raceFrame(t, dt); }
  else if (screen === 'photo') photoFrame(t);
  else if (screen === 'result') { if (session?.cup && cup && t - session.shown > 6 / (session.speed || 1) ) showTable(); }
  else if (screen === 'podium') podiumFrame(t);
  else if (screen === 'opening') { if (t >= openingEnds) showPick(); }
  else if (screen === 'pick') tick();
}

// ---- staying awake, leaving and coming back ----
async function keepAwake() { try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
function letSleep() { try { wake?.release(); } catch {} wake = null; }
document.addEventListener('visibilitychange', () => {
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
  const begin = () => { home(); if (CODE_RE.test(room)) enter(room, { link: true }); }; // a shared link goes straight to the lobby; a reload during a race comes back to the same horse
  const chosen = stored(localStorage, 'hv-lang');
  speak(LANGUAGES[chosen] ? chosen : guessLanguage(navigator.languages));
  if (LANGUAGES[chosen]) begin(); else setup(begin); // the first visit asks for a language and a name
  requestAnimationFrame(loop);
})();

if (testing) window.__hv = { // read-only game state for the browser tests, plus a way to cut the line
  state: () => ({ screen, solo: solo(), code: lobby?.code, you: lobby?.you, riders: lobby?.riders, racing: lobby?.racing, game: lobby?.game, lobbyCourse: lobby?.course, lobbyMode: lobby?.mode,
    index: session?.index, result: session?.result?.map(o => o.i), order: session?.result, raceT: session?.p?.race.t ?? session?.race?.t, course: session?.key, mode: session?.p?.race.mode ?? session?.race?.mode, roster: session?.roster,
    me: session && (({ s, x, vx, effort, steer, whips, stamina, done, rank, heart, happy, near, tired, max }) => ({ s, x, vx, effort, steer, whips, stamina, done, rank, heart, happy, near, tired, max }))(session.me), info: view.info, size: { w: view.w, h: view.h },
    cup, photo: photo && { frozen: photo.frozen, pair: photo.pair.map(o => o.i), margin: photo.margin, horses: photo.horses }, sound: sound.state() }),
  cut: () => { if (net) { net.held = true; net.ws?.close(); net.ws = null; clearInterval(net.pinger); } },
  restore: () => { if (net) { net.held = false; net.since = 0; session?.resync?.(); net.open(); } },
  send: m => net?.send(m), // only a test server listens to {k: 'test'}
  renderPeak,
  // Draws the podium on its own, to count what it costs.
  podium: (course, t = PODIUM_TIME) => { show('budget'); view.setCourse(course); view.size(); view.startPodium(BOT_COLOURS.slice(0, 3).map(colour => ({ colour }))); view.drawPodium(t * 0.5); view.drawPodium(t); return view.info; },
};
