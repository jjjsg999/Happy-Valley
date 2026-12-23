// Screenshots of every screen on small and large phones, for review by eye: node scripts/shots-sizes.mjs
import { server, browser, phone, onScreen, shot, until, drive, createRace, errors } from '../tests/browser/lib.mjs';
const stop = await server(), b = await browser();
await Promise.all([['small', 320, 568], ['large', 430, 932], ['small-side', 667, 375], ['large-side', 932, 430]].map(async ([tag, width, height]) => {
  const p = await phone(b, tag, { width, height });
  await shot(p, `${tag}-1home`);
  await createRace(p, 'Wilhelmina W'); await shot(p, `${tag}-2lobby`); await p.click('#back'); await onScreen(p, 'home');
  await p.click('#alone'); await onScreen(p, 'lobby'); await p.click('#start'); await onScreen(p, 'countdown', 60000); await shot(p, `${tag}-3entries`);
  await onScreen(p, 'race', 60000); await drive(p, 2);
  await until(p, s => s.me.s > 720, 'home straight', 180000); await shot(p, `${tag}-4race`);
  await onScreen(p, 'result', 180000); await p.waitForTimeout(800); await shot(p, `${tag}-5result`);
}));
console.log('page errors:', errors); await b.close(); stop();
