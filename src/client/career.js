// The jockey career on this phone: what it knows (a copy in its own storage, and the group's from the server), and the three screens that show it. The rules are in shared/career.js.
import { RANKS, TROPHIES, rankOf, blank, cleanLedger, add, sum, trophiesOf, topThree, wayOf, tryNext, monthOf, monthAfter, daysLeft } from '../shared/career.js';
import { STYLE_KEYS } from '../shared/field.js';
import { marginOf } from '../shared/photo.js';
import { GOLD, GOLD_JACKET, readyJacket, cleanJacket } from '../shared/stable.js';
import { person, badge } from './jackets.js';
import { trophy } from './trophies.js';
import { T } from './text.js';

const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const monthName = (month, t = T) => t.career.months[+month.slice(5) - 1];
// The names of a group's people, by their number. The server keeps none, so every phone and every big screen remembers whom it has met, for itself.
export const People = { all: read('hv-people') || {}, meet(riders) { let fresh = false; for (const r of riders) if (r.m && r.name && this.all[r.m] !== r.name) { this.all[r.m] = r.name; fresh = true; } if (fresh) write('hv-people', this.all = { ...read('hv-people'), ...this.all }); }, name(m) { return typeof this.all[m] === 'string' ? this.all[m] : ''; } };

export class Record {
  // ours: the group this phone belongs to, or null. Two people who share a phone each have their own career.
  constructor(ours) {
    this.me = ours?.person?.id ?? null; this.url = this.me ? `/career/${ours.code}/${this.me}` : null; this.at = this.me ? `hv-career-${ours.code.slice(2, 8)}-${this.me}` : 'hv-career'; this.last = null;
    const k = read(this.at) || {}; this.own = cleanLedger(k.own); this.g = cleanLedger(k.g); this.season = k.season?.rows && k.season.month ? k.season : null; this.jackets = k.jackets || {}; this.seen = k.seen?.t ? k.seen : null;
    if (!this.seen && !this.url) this.saw();
  }
  store() { write(this.at, { own: this.own, g: this.g, season: this.season, jackets: this.jackets, seen: this.seen }); }
  get total() { return sum(this.g, this.own); }
  get table() { return this.season?.month === monthOf(Date.now()) ? this.season : null; } // last month's table is not this month's
  get champion() { return !!this.me && this.table?.champion?.m === this.me ? this.table.champion.month : null; } // the month they are champion of
  place() { const k = this.table ? this.table.rows.findIndex(r => r.m === this.me) : -1; return k < 0 ? null : k + 1; }
  take(v) { this.g = cleanLedger(v.g); if (v.season?.rows) this.season = v.season; if (v.jackets) this.jackets = v.jackets; }
  // The server has the group's part, and gives back what this phone counted elsewhere if the phone has lost it. Without a line, the copy here does.
  async sync() {
    if (!this.url) return false; try { const r = await fetch(this.url, { method: 'POST', body: JSON.stringify(this.own) }); if (!r.ok) return false; const v = await r.json(), own = cleanLedger(v.own); this.take(v); if (own.n > this.own.n) this.own = own; } catch { return false; }
    if (!this.seen) this.saw(); else this.store(); return true;
  }
  // The room says what a race was worth. about: what the screen after it needs, from the race itself.
  hear(m, about) {
    const before = this.seen ? null : this.total; if (m.view) this.take(m.view); else if (this.own.last === m.fact.id) return; else { add(this.own, m.fact); this.sync(); }
    if (before) { const t = this.total; this.seen = { p: Math.max(0, t.p - m.fact.points), t: t.n > 1 ? trophiesOf(t) : [], place: null, month: '' }; } // a new phone: only this race is news
    this.last = { ...about, points: m.fact.points }; this.store();
  }
  // What has happened since it was last shown, or null.
  news() {
    const t = this.total, s = this.seen; if (!s) return null; const gained = t.p - s.p, trophies = trophiesOf(t).filter(k => !s.t.includes(k)); if (gained <= 0 && !trophies.length) return null;
    const rank = rankOf(t.p); return { gained, before: s.p, points: t.p, trophies, have: trophiesOf(t).length, rank: rank > rankOf(s.p) ? rank : null, was: s.month === this.table?.month ? s.place : null, place: this.place() };
  }
  saw() { const t = this.total; this.seen = { p: t.p, t: trophiesOf(t), place: this.place(), month: this.table?.month ?? '' }; this.store(); }
}

// ---- the screens ----
// kit: { h, show, button, picture, bigName, fit } from main.js. my: () => ({ name, jacket }).
export function makeCareerScreens({ h, show, button, picture, bigName, my }) {
  const svg = (cls, html) => { const e = h('span', { className: cls }); e.innerHTML = html; return e; }; // drawn by us
  const rich = (tag, text, props = {}) => h(tag, props, ...text.split('*').map((s, i) => i % 2 ? h('b', { textContent: s }) : s).filter(Boolean)); // *bold*
  const star = () => svg('star', badge()), C = () => T.career, bar = (...parts) => h('div', { className: 'track' }, ...parts.map(([share, cls]) => h('i', { className: cls, style: `width:${Math.max(0, Math.min(100, 100 * share)).toFixed(1)}%` })));
  const head = (title, right) => h('div', { className: 'top' }, h('h2', { textContent: title }), right && h('b', { textContent: right }));
  // How far along the present step of the ladder these points are, 0 to 1.
  const along = p => { const k = rankOf(p), a = RANKS[k].from, b = RANKS[k + 1]?.from; return b ? (p - a) / (b - a) : 1; };
  const gift = (k, jacket) => RANKS[k].gift === GOLD ? person(GOLD_JACKET) : { ...person(jacket), ...(RANKS[k].gift === null ? {} : { pattern: RANKS[k].gift }) };
  const jacketOf = (rec, r) => r.m === rec.me ? my().jacket : cleanJacket(r.j) ?? readyJacket(r.m - 1), nameOf = (rec, m) => m === rec.me ? my().name || T.defaultName : People.name(m) || `${T.defaultName} ${m}`;
  function seasonRow(rec, r, k, tail) { const look = person(jacketOf(rec, r)); return h('li', { className: `rider${r.m === rec.me ? ' mine' : ''}`, 'data-m': String(r.m), style: `background:${look.main};color:${look.ink}` }, h('b', { className: 'num', textContent: String(k + 1) }), picture(look), h('span', { className: 'names' }, bigName(nameOf(rec, r.m))), rec.table.champion?.m === r.m && star(), tail && h('span', { className: 'tail', textContent: tail }), h('b', { className: 'big pts', textContent: String(r.p) })); }

  // The career page. back(), change(): where its two buttons lead.
  function page(rec, back, change) {
    const c = C(), L = rec.total, { name, jacket } = my(), k = rankOf(L.p), next = RANKS[k + 1], won = trophiesOf(L), way = c.ways[wayOf(L) ?? 'start'], table = rec.table, champ = rec.champion, most = Math.max(1, ...STYLE_KEYS.map(s => L.ride[s]));
    const how = h('p', { id: 'how', role: 'status', textContent: c.tapOne }), shelf = [...TROPHIES].sort((a, b) => won.includes(b) - won.includes(a)), rivals = Object.entries(L.vs).map(([m, [n, a]]) => ({ m: +m, n, a, j: rec.jackets[m] })).sort((a, b) => b.n - a.n);
    show('career', h('header', {}, h('div', { className: 'top' }, button(c.back, 'btn', back, { id: 'back' }), button(T.changeJacket, 'btn', change, { id: 'dress' })), picture(person(jacket), 3, 'worn'), h('h1', { id: 'whose' }, bigName(name || T.defaultName), champ && star()), champ && h('p', { id: 'champion' }, h('b', { textContent: c.champion(monthName(champ)) }))),
      h('div', { className: 'sheet' },
        h('section', { id: 'ladder' }, head(c.ranks[k], c.points(L.p)), bar([along(L.p), 'orange']),
          h('div', { className: 'nextup' }, picture(gift(next ? k + 1 : k, jacket), 3, 'jacketpic'), !L.n ? h('p', { textContent: c.begin }) : next ? rich('p', c.toNext(next.from - L.p, c.ranks[k + 1], c.opens[k])) : h('p', { textContent: c.top })),
          h('dl', { className: 'three' }, ...[[L.n, c.races], [L.pl[0], c.wins], [`${topThree(L)}%`, c.topThree]].map(([n, label]) => h('div', {}, h('dd', { className: 'big', textContent: String(n) }), h('dt', { textContent: label }))))),
        rec.me && h('section', { id: 'season' }, head(c.season(monthName(monthOf(Date.now()))), c.left(daysLeft(Date.now()))), table?.rows.length ? h('ol', { className: 'riders' }, ...table.rows.map((r, i) => seasonRow(rec, r, i))) : h('p', { textContent: c.seasonOpen }), table?.rows.length > 0 && h('p', { textContent: c.rule(monthName(monthAfter(table.month))) })),
        h('section', { id: 'trophies' }, head(c.trophies, c.ofAll(won.length, TROPHIES.length)), h('div', { className: 'shelf' }, ...shelf.map(t => { const b = button('', won.includes(t) ? 'won' : 'open', () => { how.textContent = c.how[t]; for (const q of b.parentNode.children) q.setAttribute('aria-pressed', String(q === b)); }, { 'data-t': t, 'aria-pressed': 'false' }); b.append(svg('pic', trophy(t)), h('span', { textContent: c.trophy[t] })); return b; })), how),
        h('section', { id: 'way' }, h('h2', { textContent: way[0] }), h('p', { textContent: way[1] }), L.n >= 3 && L.passed >= 5 && h('p', { textContent: c.passed(L.passed) }),
          L.n > 0 && h('div', { className: 'styles3' }, ...STYLE_KEYS.map(s => h('div', {}, h('b', { textContent: T.styles[s][0] }), bar([L.ride[s] / most, 'ink']), h('span', { textContent: c.racesN(L.ride[s]) })))), L.n > 0 && rich('p', c.tryNext[tryNext(L)])),
        rec.me && rivals.length > 0 && h('section', { id: 'rivals' }, h('h2', { textContent: c.family }), ...rivals.map(r => { const look = person(jacketOf(rec, r)); return h('div', { className: 'rivalry', 'data-m': String(r.m) }, picture(look, 4, 'jacketpic'), h('div', {}, h('div', { className: 'top' }, h('b', { textContent: nameOf(rec, r.m) }), h('span', { textContent: c.ahead(r.a, r.n) })), h('div', { className: 'track', style: `background:${look.main}` }, h('i', { style: `width:${(100 * r.a / r.n).toFixed(1)}%;background:${person(jacket).main}` })))); }))));
  }

  // After a race, or a cup: what it was worth. news: rec.news(). go(): the button that moves on, and its label. Calls it seen.
  function after(rec, news, { career, go, label }) {
    const c = C(), about = rec.last ?? {}, { name, jacket } = my(), k = rankOf(news.points), next = RANKS[k + 1], table = rec.table, i = news.place ? news.place - 1 : -1, rows = table?.rows, one = news.trophies[0], fresh = news.rank === null && news.before < news.points ? along(news.before) : 0;
    const up = i > 0 ? (n => i === 1 ? c.toLead(n) : c.toPlace(n, T.ord(i)))(rows[i - 1].p - rows[i].p + 1) : i === 0 ? rows[1] ? rows[0].p > rows[1].p ? c.leadBy(rows[0].p - rows[1].p) : c.level : c.leader : '';
    show('after', h('header', {}, picture(person(jacket), 3, 'worn'), h('div', {}, h('h1', { textContent: about.place ? T.ord(about.place) : c.points(news.points) }), about.horse ? rich('p', c.on((name || T.defaultName).replaceAll('*', '＊'), about.horse)) : h('p', {}, h('b', { textContent: about.cup ? T.cupTitle : name || T.defaultName })), about.margin && h('p', { textContent: c.by(T.margins[about.margin]) }))),
      h('div', { className: 'sheet' },
        one && h('section', { className: 'prize', id: 'prize' }, svg('pic', trophy(one)), h('div', {}, h('b', { textContent: c.newTrophy }), h('h2', { textContent: news.trophies.map(t => c.trophy[t]).join(T.comma) }), h('p', { textContent: c.trophyNo(news.have, TROPHIES.length) }))),
        h('section', { id: 'gain' }, h('div', { className: 'top' }, h('h2', { textContent: c.yours }), h('b', { className: 'big plus', textContent: `+${news.gained}` })), bar([fresh, 'orange'], [along(news.points) - fresh, 'green']), h('p', { textContent: c.then(c.points(news.points) + T.stop, next ? c.short(next.from - news.points, c.ranks[k + 1]) : c.top) })),
        i >= 0 && h('section', { id: 'season' }, h('h2', { textContent: c.season(monthName(table.month)) }), h('ol', { className: 'riders' }, ...(i ? [i - 1, i] : [0, 1]).filter(q => rows[q]).map(q => seasonRow(rec, rows[q], q, q === i && news.was > news.place ? c.upFrom(T.ord(news.was)) : ''))), h('p', { textContent: c.then(up, c.left(daysLeft(Date.now())) + T.stop) })),
        h('div', { className: 'row' }, button(c.mine, 'btn', career, { id: 'career' }), button(label, 'main', go, { id: 'on' }))));
    rec.saw();
  }

  // A new rank. wear(jacket): put the new pattern on. go(): on without it.
  function moveUp(rank, wear, go) {
    const c = C(), { name, jacket } = my(), look = gift(rank, jacket);
    show('moveup', h('header', {}, picture(look, 3, 'worn'), h('p', {}, h('b', { textContent: c.movesUp(name || T.defaultName) })), h('h1', { textContent: c.ranks[rank] }), rich('p', c.fresh[rank - 1])),
      h('div', { className: 'sheet' }, h('ol', { className: 'steps' }, ...RANKS.map((r, i) => h('li', { className: i < rank ? 'past' : i === rank ? 'now' : 'next' }, picture(gift(i, jacket), 4, 'jacketpic'), h('span', {}, h('b', { textContent: c.ranks[i] }), h('small', { textContent: c.gifts[i] })), h('b', { className: 'big', textContent: String(r.from) })))),
        h('div', { className: 'row' }, button(c.notNow, 'btn', go, { id: 'notnow' }), button(c.wear, 'main', () => wear(RANKS[rank].gift === GOLD ? GOLD_JACKET.slice() : cleanJacket([jacket[0], jacket[1], RANKS[rank].gift])), { id: 'wear' }))));
  }
  return { page, after, moveUp };
}
// How far in front the winner was, if it was close enough to have a name.
export const wonBy = order => order[0]?.time && order[1]?.time ? marginOf(order[1].time - order[0].time) : null;
