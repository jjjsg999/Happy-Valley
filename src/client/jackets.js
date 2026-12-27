// What everybody wears: the colours and patterns of the jackets, the little picture of one, and who wears what. The rules for a jacket are in shared/stable.js.
const WHITE = '#ffffff', INK = '#2b1f3f';
export const MAIN = ['#c9342a', '#ff8a2a', '#ffc93c', '#17795a', '#1f63c4', '#6a4bd1', '#b23a7c', '#26303f'], CAP = [WHITE, '#c9342a', '#ff8a2a', '#ffc93c', '#17795a', '#1f63c4', '#b23a7c', '#26303f'];
export const PATTERN = ['plain', 'hoops', 'stripes', 'sash', 'chevron', 'spots', 'diamonds', 'quarters', 'stars', 'gold']; // the last four are earned (shared/career.js). The names of the colours and patterns are in text.js
export const COLOUR_NAMES = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'black'], CAP_NAMES = ['white', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'black'];
// The computer's jockeys, in the order of `rivals` in text.js.
const RIVALS = [['#1f63c4', '#ffd23f', 2], ['#ff8a2a', '#26303f', 4], ['#6a4bd1', '#ffb62e', 1], ['#7fc93f', '#6a4bd1', 4], ['#1aa6a6', '#ffc93c', 3], ['#26303f', '#ff8a2a', 1], ['#ef6fae', WHITE, 5], [WHITE, '#2f7fe0', 2], ['#9fd3f2', '#c9342a', 5]];

const dressed = (main, second, pattern, ink) => ({ main, second, pattern, ink });
export const person = j => dressed(MAIN[j[0]], CAP[j[1]], j[2], j[0] === 1 || j[0] === 2 ? INK : WHITE); // ink: what is written on the jacket's colour
export const rival = k => dressed(...RIVALS[k], RIVALS[k][0] === WHITE ? INK : WHITE);
// e: anyone the room tells us about: a runner { jacket, jockey }, a cup rider { jacket, bot }, someone in the waiting room { jacket }.
export const wears = e => e.jacket ? person(e.jacket) : rival(e.jockey ?? e.bot ?? 0);
// For the 3D: what each horse and rider look like, in gate order. gold: last month's champion, whose horse wears the gold number cloth.
export const field3d = roster => roster.map((e, i) => ({ ...wears(e), horse: e.horse ?? i, skin: (e.jockey ?? i) % 3, gold: !!e.gold }));
// Behind the menus, before there is a race: the usual rivals. The horse that leads the pictures carries this phone's own jacket.
export const usual = (own = null, leader = 4) => field3d(Array.from({ length: 10 }, (_, i) => ({ jacket: i === leader ? own : null, jockey: i % 9, horse: i })));

const star = (x, y, r) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('L')}Z"/>`;
// The mark of last month's champion, beside a name.
export const badge = () => `<svg class="badge" viewBox="0 0 48 48" aria-hidden="true"><g fill="#ffc21f" stroke="#0b1524" stroke-width="3" stroke-linejoin="round">${star(24, 26, 20)}</g></svg>`;
// The picture of a jacket, as in the mock-up. line: how thick its outline is. A string of SVG made here from numbers only.
let made = 0;
const SHAPE = { hoops: '<path d="M25 57h70v11H25zM25 79h70v11H25zM25 101h70v11H25z"/>', stripes: '<path d="M38 40h9v84h-9zM55.500 40h9v84h-9zM73 40h9v84h-9z"/>', sash: '<path d="M30 44H50L90 108V124H78Z"/>', chevron: '<path d="M28 56L60 84L92 56V74L60 102L28 74Z"/>',
  spots: [[46, 60], [74, 60], [60, 77], [44, 94], [76, 94], [60, 111]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join(''),
  diamonds: [[45, 58], [75, 58], [60, 76], [45, 94], [75, 94], [60, 112]].map(([x, y]) => `<path d="M${x} ${y - 11}L${x + 9} ${y}L${x} ${y + 11}L${x - 9} ${y}Z"/>`).join(''), quarters: '<path d="M25 40H60V81H25ZM60 81H95V126H60Z"/>', stars: star(60, 66, 13) + star(45, 96, 10) + star(75, 96, 10), gold: '<path d="M25 40H95V52H25ZM55 40H65V126H55Z"/>' };
export function icon({ main, second, pattern }, line = 3) {
  const id = `jk${++made}`, st = `stroke="#0b1524" stroke-width="${line}" stroke-linejoin="round"`, body = 'M42 42H78L89 54L85 122H35L31 54Z', p = SHAPE[PATTERN[pattern]];
  return `<svg class="jacket" viewBox="0 0 120 128" aria-hidden="true">${p ? `<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>` : ''}<path d="M42 42C28 44 20 55 13 92L30 98L37 66ZM78 42C92 44 100 55 107 92L90 98L83 66Z" fill="${main}" ${st}/><path d="M16 82L13 92L30 98L32 88ZM104 82L107 92L90 98L88 88Z" fill="${second}" ${st}/>`
    + `<path d="${body}" fill="${main}"/>${p ? `<g clip-path="url(#${id})" fill="${second}">${p}</g>` : ''}<path d="${body}" fill="none" ${st}/><path d="M37 32C37 12 47 4 60 4S83 12 83 32Q60 24 37 32ZM76 25Q94 24 99 33Q86 36 74 31Z" fill="${second}" ${st}/></svg>`;
}
