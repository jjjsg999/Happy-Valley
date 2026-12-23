// Screens: setup (first visit), home, lobby, countdown, race, result.
import '@fontsource/titan-one/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/800.css';
import './style.css';
import qrcode from 'qrcode-generator';
import { makeRace, step, TRACK } from '../shared/race.js';
import { makeField, STYLE_KEYS } from '../shared/field.js';
import { CODE_RE, makeCode, cleanName } from '../shared/protocol.js';
import { View, RIDER_COLOURS } from './view.js';
import { SILKS } from './scene.js';
import { makeControls, lockPage } from './controls.js';
import { Alone, Shared } from './sessions.js';
import { Net } from './net.js';
import { T, LANGUAGES, HTML_LANG, language, useLanguage, guessLanguage } from './text.js';

const $ = id => document.getElementById(id), now = () => performance.now() / 1000, panel = $('panel');
const testing = new URLSearchParams(location.search).has('test');
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'style') e.style.cssText = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); } e.append(...kids.filter(k => k !== null && k !== false)); return e; };
const stored = (box, k) => { try { return box.getItem(k) || ''; } catch { return ''; } }, store = (box, k, v) => { try { box.setItem(k, v); } catch {} };

let name = cleanName(stored(localStorage, 'hv-name')), style = STYLE_KEYS.includes(stored(localStorage, 'hv-style')) ? stored(localStorage, 'hv-style') : 'stalker';
let token = stored(sessionStorage, 'hv-token'); if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); store(sessionStorage, 'hv-token', token); }
let screen = 'home', net = null, lobby = null, session = null, solo = false, run = null, wake = null, last = 0;

const view = new View(), controls = makeControls(m => { if (!session || (screen !== 'race' && screen !== 'countdown')) return; session.input(now(), m); if (!solo) net?.send({ k: 'in', ...m }); });
lockPage();
// the picture behind the menus: a race some way down the track
const backdrop = makeRace(makeField([]).map(e => ({ ...e }))); for (let i = 0; i < 60 * 13; i++) step(backdrop, 1 / 60);
const showBackdrop = () => view.drawStill(backdrop, backdrop.horses[3]);

const note = text => { $('note').textContent = text || ''; };
function show(name_, ...kids) {
  screen = name_; document.body.dataset.screen = name_;
  document.body.classList.toggle('menu', name_ !== 'race'); panel.replaceChildren(...kids.filter(Boolean)); panel.scrollTop = 0; panel.className = name_;
  if (name_ !== 'race') $('banner').style.opacity = 0;
}
const button = (label, cls, onclick, props = {}) => h('button', { type: 'button', className: cls, textContent: label, onclick, ...props });

// ---- language and first visit ----
function speak(k) { // changes every label at once; the signs are drawn again when the letters have arrived
  useLanguage(k); document.documentElement.lang = HTML_LANG[language]; document.title = T.title; controls.relabel(); view.relabel();
  if (language === 'zh') document.fonts.load('400 92px "Happy Valley TC"', T.signSprint + T.signFinish).then(() => { if (language === 'zh') { view.relabel(); if (view.still) showBackdrop(); } }).catch(() => {});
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
  net?.leave(); net = null; lobby = null; session = null; solo = false; letSleep();
  history.replaceState(null, '', location.pathname + (testing ? '?test=1' : ''));
  const other = language === 'zh' ? 'en' : 'zh';
  const code = h('input', { id: 'code', maxLength: 4, placeholder: 'ABCD', autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, 'aria-label': T.codeLabel, style: 'text-transform:uppercase;letter-spacing:.2em;text-align:center', onkeydown: e => { if (e.key === 'Enter') joinTyped(); } });
  const joinTyped = () => { const c = code.value.trim().toUpperCase(); if (!CODE_RE.test(c)) return note(T.badCode); enter(c); };
  const joinRow = h('div', { className: 'row', id: 'joinrow', hidden: true }, code, button(T.joinGo, 'btn dark', joinTyped, { id: 'joingo' }));
  show('home', h('div', { className: 'top' }, h('h1', { textContent: T.title }), button(LANGUAGES[other], '', () => { speak(other); keepLanguage(); home(); }, { id: 'lang', lang: HTML_LANG[other] })), h('p', { textContent: T.tagline }),
    h('label', {}, h('b', { textContent: T.nameLabel }), nameInput()),
    button(T.create, 'main', () => enter(makeCode(), { create: true }), { id: 'create' }),
    h('div', { className: 'row' }, button(T.join, 'btn', () => { joinRow.hidden = false; code.focus(); }, { id: 'join' }), button(T.alone, 'btn', rideAlone, { id: 'alone' })),
    joinRow);
  note(message); showBackdrop();
}
function enter(code, how = {}) {
  net?.close(); solo = false; lobby = null; note(T.connecting);
  net = new Net(code, () => ({ name, style, token }), how, { // with no name, each phone shows "Rider" in its own language
    message: received,
    lost: () => note(T.lost),
    unreachable: () => { net = null; home(T.noServer); },
  });
  history.replaceState(null, '', `${location.pathname}?room=${code}${testing ? '&test=1' : ''}`);
  for (const b of panel.querySelectorAll('button:not(#alone)')) b.disabled = true;
}

// ---- lobby ----
function received(m) {
  if (m.k === 'pong') { session?.p?.setRtt(m.rtt); return; }
  if (m.k === 'full') return home(T.full);
  if (m.k === 'none') return home(T.noRace);
  if (m.k === 'taken') { net.close(); return enter(makeCode(), { create: true }); }
  if (m.k === 'lobby') {
    lobby = m; note('');
    const pace = m.racing ? 500 : 4000; if (net.every !== pace) net.pace(pace);
    const mine = m.riders.find(r => r.id === m.you); if (mine) style = mine.style;
    if (screen === 'home' || screen === 'lobby') showLobby();
    else if (!m.racing && !session?.result && (screen === 'race' || screen === 'countdown')) { session = null; letSleep(); showLobby(); } // the race ended while we were away
    return;
  }
  if (m.k === 'start') { session = new Shared(m, net.rtt, now()); net.pace(500); return beginRace(); }
  if (m.k === 's') { if (session && !solo) session.snapshot(now(), m); return; }
  if (m.k === 'result') { if (session) session.result = m.order; return; }
  if (m.k === 'again') { session = null; if (screen === 'result') showLobby(); }
}
function stylePicker(onpick) {
  const box = h('div', { className: 'styles', role: 'group', 'aria-label': T.pick });
  for (const k of STYLE_KEYS) box.append(h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(k === style), onclick: () => { style = k; store(localStorage, 'hv-style', k); onpick(k); } }, h('b', { className: 'big', textContent: T.styles[k][0] }), T.styles[k][1]));
  return box;
}
function showLobby() {
  if (solo) return show('lobby', h('h2', { textContent: T.aloneLobby }), h('b', { textContent: T.pick }), stylePicker(showLobby),
    button(T.start, 'main', () => { session = new Alone(name, style, now()); beginRace(); }, { id: 'start' }), button(T.home, 'btn', () => home(), { id: 'back' }));
  if (!lobby) return;
  const me = lobby.riders.find(r => r.id === lobby.you); if (!me) return;
  const top = panel.scrollTop, again = screen === 'lobby' && panel.dataset.code === lobby.code && $('riders');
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
      h('span', { className: 'tail', textContent: T.styles[r.style][0] }), h('span', { className: 'tail', textContent: r.away ? T.isAway : r.racing ? T.isRacing : r.ready ? `✓ ${T.isReady}` : T.choosing })));
  }
  const all = lobby.riders.every(r => r.ready);
  const actions = lobby.racing ? [h('p', { id: 'running' }, h('b', { textContent: T.running }))] : [
    stylePicker(k => net.send({ k: 'style', style: k })),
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
  panel.dataset.code = lobby.code; panel.scrollTop = top; showBackdrop();
}
function rideAlone() { net?.leave(); net = null; solo = true; note(''); showLobby(); showBackdrop(); }

// ---- countdown and race ----
const horseName = (e, i) => e.human ? e.name || T.defaultName : T.horses[i];
function beginRace() {
  const roster = session.roster, mine = { index: session.index, colour: roster[session.index].colour || 0 };
  view.begin(roster.map((e, index) => ({ index, name: horseName(e, index), colour: e.colour, human: e.human })).filter(e => e.human && e.index !== mine.index), mine);
  controls.reset(session.me); run = { happy: 0, t: 0, passed: false, off: false, finishedAt: 0, banner: 0, stage: '' };
  note(''); keepAwake(); document.activeElement?.blur();
}
function entryList() {
  return h('ol', { className: 'list', id: 'entries' }, ...session.roster.map((e, i) => h('li', { className: `${e.human ? 'rider' : ''} ${i === session.index ? 'mine' : ''}`, style: e.human ? `background:${RIDER_COLOURS[e.colour]};border-left-color:${RIDER_COLOURS[e.colour]}` : `border-left-color:${SILKS[i][0]}` },
    h('b', { textContent: i + 1 }), h('span', { className: 'who', textContent: horseName(e, i) }), h('span', { className: 'tail', textContent: T.styles[e.style][0] }))));
}
function banner(text, secondsUp = 1.6) { $('banner').textContent = text; $('banner').style.opacity = 1; run.banner = secondsUp; }
function raceFrame(t, dt) {
  const { race, me } = session.frame(t, dt), wait = session.goAt - t;
  if (wait > 3) { // four seconds to read the field
    if (run.stage !== 'entries') { run.stage = 'entries'; show('countdown', h('h2', { textContent: T.entries }), entryList()); view.drawStill(race, me); }
    return;
  }
  if (screen !== 'race') { show('race'); view.size(); view.snap = true; }
  if (wait > 0) { $('banner').textContent = Math.ceil(wait); $('banner').style.opacity = 1; run.banner = 0.2; run.stage = 'count'; }
  else if (!run.off) { run.off = true; if (wait > -1.5) banner(T.go, 1.2); }
  if (run.off) {
    if (me.s < TRACK.len - TRACK.sprint) { run.t += dt; if (me.happy) run.happy += dt; }
    if (!run.passed && TRACK.len - me.s <= TRACK.sprint) { run.passed = true; banner(T.sprint); }
    if (me.done && !run.finishedAt) { run.finishedAt = t; banner(me.rank === 1 ? T.winner : T.ord(me.rank)); }
  }
  if (run.banner > 0 && (run.banner -= dt) <= 0) $('banner').style.opacity = 0;
  controls.show(me); view.draw(race, me, dt);
  if (session.result && t - (run.finishedAt || (run.finishedAt = t)) > 1.5) showResult(race, me);
}
function showResult(race, me) {
  letSleep(); controls.release();
  const order = session.result, place = order.findIndex(o => o.i === session.index) + 1, pct = Math.round(100 * run.happy / Math.max(1, run.t));
  const list = h('ol', { className: 'list', id: 'order' }, ...order.map((o, k) => {
    const e = session.roster[o.i];
    return h('li', { 'data-i': o.i, className: `${e.human ? 'rider' : ''} ${o.i === session.index ? 'mine' : ''}`, style: e.human ? `background:${RIDER_COLOURS[e.colour]};border-left-color:${RIDER_COLOURS[e.colour]}` : `border-left-color:${SILKS[o.i][0]}` },
      h('b', { textContent: k + 1 }), h('span', { className: 'who', textContent: horseName(e, o.i) }), h('span', { className: 'tail', textContent: o.time ? T.seconds(o.time) : T.noTime }));
  }));
  show('result', h('h2', { textContent: place === 1 ? T.won : T.placed(T.ord(place)) }), h('p', { id: 'tip', textContent: T.tip(pct, Math.round(me.stamina), place) }), list,
    h('div', { className: 'row' }, button(T.again, 'main', () => { if (solo) { session = null; showLobby(); showBackdrop(); } else { net.send({ k: 'again' }); } }, { id: 'again' }), button(T.home, 'btn', () => home(), { id: 'back' })));
  view.drawStill(race, me);
}
function loop(ms) {
  requestAnimationFrame(loop);
  const t = now(), dt = Math.min(0.5, (ms - last) / 1000 || 0.016); last = ms;
  if (document.hidden || !session || screen === 'result') return;
  raceFrame(t, dt);
}

// ---- staying awake, leaving and coming back ----
async function keepAwake() { try { wake = await navigator.wakeLock?.request('screen'); } catch {} }
function letSleep() { try { wake?.release(); } catch {} wake = null; }
document.addEventListener('visibilitychange', () => {
  const racing = screen === 'race' || screen === 'countdown';
  if (document.hidden) { controls.release(); if (racing && !solo) net?.send({ k: 'away' }); return; }
  last = performance.now();
  if (racing) keepAwake();
  if (net && !solo) { if (racing) session?.resync(); if (net.ws) net.ping(); else net.open(); }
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
  state: () => ({ screen, solo, code: lobby?.code, you: lobby?.you, riders: lobby?.riders, racing: lobby?.racing, index: session?.index, result: session?.result?.map(o => o.i), raceT: session?.p?.race.t ?? session?.race?.t,
    me: session && (({ s, x, vx, effort, steer, whips, stamina, done, rank }) => ({ s, x, vx, effort, steer, whips, stamina, done, rank }))(session.me), info: view.info, size: { w: view.w, h: view.h } }),
  cut: () => { if (net) { net.held = true; net.ws?.close(); net.ws = null; clearInterval(net.pinger); } },
  restore: () => { if (net) { net.held = false; net.since = 0; session?.resync?.(); net.open(); } },
};
