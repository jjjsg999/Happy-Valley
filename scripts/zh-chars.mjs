// Prints every Chinese character and full-width mark that the game can show in its display letters.
import { TEXT, LANGUAGES, SIGNS } from '../src/client/text.js';
const numbers = [1, 2, 3, 10, 55, 0], out = [];
const walk = v => { if (typeof v === 'string') out.push(v); else if (typeof v === 'function') for (const a of numbers) for (const b of [0, 5, 60]) for (const c of [1, 9]) { try { out.push(String(v(a, b, c))); } catch {} } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
walk(TEXT.zh); walk(SIGNS); out.push(LANGUAGES.zh, 'Language 語言');
export const zhChars = [...new Set(out.join(''))].filter(c => /[\u2026\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(c)).sort().join('');
if (process.argv[1]?.endsWith('zh-chars.mjs')) process.stdout.write(zhChars);
