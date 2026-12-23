// By touch, portrait and landscape: steer and change effort at once, whip, finish a solo race. Nothing scrolls sideways at 360 px.
import assert from 'node:assert/strict';
import { server, browser, phone, state, until, onScreen, shot, errors, createRace } from './lib.mjs';

const noSideScroll = async (p, where) => {
  const r = await p.evaluate(() => {
    const W = innerWidth, out = [];
    if (document.documentElement.scrollWidth > W || document.body.scrollWidth > W) out.push('page');
    const panel = document.querySelector('#panel'); if (panel.scrollWidth > panel.clientWidth) out.push('panel');
    for (const e of document.querySelectorAll('#panel *, #pad *, #friends, #place, #radar')) { const b = e.getBoundingClientRect(); if (b.width && (b.right > W + 0.5 || b.left < -0.5)) out.push(e.id || e.tagName + '.' + e.className); }
    return { W, out };
  });
  assert.deepEqual(r.out, [], `${where} at ${r.W}px sticks out sideways`);
};

async function ride(b, tag, width, height) {
  const p = await phone(b, tag, { width, height }), cdp = await p.context().newCDPSession(p);
  const centre = async (sel, i = 0) => { const r = await p.locator(sel).nth(i).boundingBox(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; };
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const tap = async sel => { await p.locator(sel).tap({ timeout: 60000 }); };
  await tap('#alone'); await onScreen(p, 'lobby'); await tap('[data-k="closer"]'); await tap('#start'); await onScreen(p, 'race', 60000);
  const start = await until(p, s => s.me.s > 25 && s.me.x > 0, 'the off', 60000);
  // one thumb holds right, the other sets the effort
  const right = { ...await centre('#R'), id: 1 }, drive = { ...await centre('#eff span', 0), id: 2 }, settle = { ...await centre('#eff span', 2), id: 2 };
  await touch('touchStart', right); await touch('touchStart', right, drive);
  const both = await until(p, s => s.me.steer === 1 && s.me.effort === 3, 'steering and driving at once');
  await touch('touchMove', right, settle);
  await until(p, s => s.me.steer === 1 && s.me.effort === 1, 'sliding the effort while still steering');
  await until(p, s => s.me.x > both.me.x + 0.5 || s.me.x > 13, 'the horse moving right');
  await shot(p, `controls-${tag}`);
  await noSideScroll(p, 'race');
  await touch('touchEnd');
  await until(p, s => s.me.steer === 0, 'letting go');
  const left = { ...await centre('#L'), id: 1 }; await touch('touchStart', left); await until(p, s => s.me.steer === -1, 'left'); await touch('touchEnd'); await until(p, s => s.me.steer === 0, 'letting go');
  await until(p, s => s.me.s > 700, 'the sprint', 120000);
  const d = { ...await centre('#eff span', 0), id: 3 }; await touch('touchStart', d); await touch('touchEnd');
  await tap('#wh'); await until(p, s => s.me.whips === 2, 'the whip'); assert.match(await p.locator('#wh small').textContent(), /2 left/);
  const end = await onScreen(p, 'result', 150000);
  assert.equal(end.result.length, 10); assert.ok(end.me.done > 0); console.log(`  ${tag} ${width}x${height}: finished in ${end.me.done.toFixed(2)} s; steer+effort together, whip, result shown`);
  assert.equal(await p.evaluate(() => [scrollX, scrollY, visualViewport.scale].join()), '0,0,1', 'no scroll or zoom');
  await p.context().close();
}

const stop = await server(), b = await browser();
try {
  await Promise.all([ride(b, 'portrait', 390, 844), ride(b, 'landscape', 844, 390)]);
  // 360 px wide: every screen
  const p = await phone(b, 'narrow', { width: 360, height: 640 });
  await noSideScroll(p, 'home'); await p.click('#join'); await noSideScroll(p, 'home with code');
  await p.click('#alone'); await noSideScroll(p, 'solo lobby'); await p.click('#back');
  await createRace(p, 'WWWWWWWWWWWW'); await noSideScroll(p, 'lobby'); await shot(p, 'narrow-lobby');
  await p.click('#ready'); await p.waitForFunction(() => !document.querySelector('#start').disabled); await p.click('#start');
  await onScreen(p, 'countdown'); await noSideScroll(p, 'entries'); await onScreen(p, 'race', 40000); await noSideScroll(p, 'race'); await shot(p, 'narrow-race');
  await onScreen(p, 'result', 150000); await noSideScroll(p, 'result'); await shot(p, 'narrow-result');
  console.log('  no sideways scroll at 360 px on any screen');
  assert.deepEqual(errors, []);
} finally { await b.close(); stop(); }
