import { server, browser, phone, onScreen, shot, until, errors, drive } from '../tests/browser/lib.mjs';
const stop = await server(), b = await browser();
for (const [tag, width, height, at] of [['portrait', 390, 760, 410], ['landscape', 844, 390, 740]]) {
  const p = await phone(b, tag, { width, height });
  await shot(p, `home-${tag}`);
  await p.click('#alone'); await onScreen(p, 'lobby'); await shot(p, `alone-lobby-${tag}`);
  await p.click('#start'); await onScreen(p, 'countdown'); await shot(p, `alone-entries-${tag}`);
  await onScreen(p, 'race', 30000); await drive(p, 2);
  const s = await until(p, s => s.me.s > at, 'part way', 90000); await shot(p, `alone-race-${tag}`); console.log(tag, JSON.stringify(s.info), s.me.s.toFixed(0));
  await onScreen(p, 'result', 120000); await shot(p, `alone-result-${tag}`);
}
console.log('errors', errors); await b.close(); stop();
