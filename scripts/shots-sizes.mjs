// Screenshots of every screen on small and large phones, for review by eye: node scripts/shots-sizes.mjs
import { server, browser, phone, onScreen, shot, until, drive, createRace, fast, pick, toPick, errors } from '../tests/browser/lib.mjs';
const stop = await server(), b = await browser();
await Promise.all([['small', 320, 568], ['large', 390, 844], ['small-side', 844, 390], ['large-side', 932, 430]].map(async ([tag, width, height]) => {
  const p = await phone(b, tag, { width, height });
  await shot(p, `${tag}-1home`);
  await createRace(p, 'Wilhelmina W'); await shot(p, `${tag}-2lobby`); await p.click('#back'); await onScreen(p, 'home');
  await p.click('#alone'); await onScreen(p, 'lobby'); await p.click('#start'); await onScreen(p, 'countdown', 60000); await shot(p, `${tag}-3entries`);
  await onScreen(p, 'race', 60000); await drive(p, 2);
  await until(p, s => s.me.s > 720, 'home straight', 180000); await shot(p, `${tag}-4race`);
  await onScreen(p, 'result', 180000); await p.waitForTimeout(800); await shot(p, `${tag}-5result`);
}));
// The cup screens in both languages: one phone each, riding a cup of three alone, shown at four sizes. Its clock is stopped while it is photographed.
const SIZES = [[320, 568], [390, 844], [844, 390], [932, 430]];
for (const lang of ['en', 'zh']) {
  const p = await phone(b, `cup-${lang}`, { lang, fast: 1 });
  const all = async (name, speed = 4) => {
    await fast(p, 0);
    for (const [width, height] of SIZES) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(700); await shot(p, `size-${lang}-${name}-${width}`);
      const wide = await p.evaluate(() => { const e = document.querySelector('#panel'); return Math.max(document.documentElement.scrollWidth - innerWidth, e ? e.scrollWidth - e.clientWidth : 0); });
      if (wide > 0) console.log(`  sideways scroll: ${lang} ${name} ${width}, ${wide} px`);
    }
    await p.setViewportSize({ width: 390, height: 844 }); await fast(p, speed);
  };
  await p.click('#alone'); await onScreen(p, 'lobby'); await p.click('#games [data-v="3"]'); await all('1lobby', 1);
  await p.click('#start'); await onScreen(p, 'opening'); await all('2opening', 1); await toPick(p);
  for (let race = 0; race < 3; race++) {
    await onScreen(p, 'pick', 60000); if (race === 1) await all('3pick', 1);
    await pick(p); await onScreen(p, 'countdown', 60000); if (race === 1) await all('4reveal', 4);
    await fast(p, 4); await onScreen(p, 'race', 60000); await drive(p, 2);
    await onScreen(p, 'table', 240000); await fast(p, 1); await p.waitForTimeout(2500); if (race === 1) await all('5table', 1); await p.click('#nextrace');
  }
  await onScreen(p, 'podium', 30000); await p.waitForTimeout(7500); await all('6podium', 1);
  await onScreen(p, 'final', 30000); await all('7final', 1);
}
console.log('page errors:', errors); await b.close(); stop();
