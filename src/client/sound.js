// Every sound is made here in code with Web Audio: hooves, crowd, starting bell and clang, whip. No sound files.
let noise = null;
function noiseBuffer(ctx) {
  if (noise?.sampleRate !== ctx.sampleRate) { noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); let r = 12345; for (let i = 0; i < d.length; i++) { r = (r * 48271) % 2147483647; d[i] = r / 1073741824 - 1; } }
  return noise;
}
function env(ctx, out, t, peak, decay) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + decay); g.connect(out); return g; }
function burst(ctx, out, t, type, freq, peak, decay, q = 1) {
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(); src.buffer = noiseBuffer(ctx); filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
  src.connect(filter); filter.connect(env(ctx, out, t, peak, decay)); src.start(t, (t * 7.3) % 1); src.stop(t + decay + 0.05);
}
function tone(ctx, out, t, type, from, to, peak, decay) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + decay);
  o.connect(env(ctx, out, t, peak, decay)); o.start(t); o.stop(t + decay + 0.05);
}
export const SOUNDS = {
  hoof(ctx, out, t, loud = 1) { tone(ctx, out, t, 'sine', 130, 55, 0.45 * loud, 0.09); burst(ctx, out, t, 'lowpass', 900, 0.4 * loud, 0.05); },
  bell(ctx, out, t) { for (let k = 0; k < 7; k++) for (const [f, g] of [[1180, 0.2], [1790, 0.12], [2950, 0.06]]) tone(ctx, out, t + k * 0.075, 'sine', f, f * 0.995, g, 0.22); },
  clang(ctx, out, t) { for (const [f, g] of [[212, 0.2], [347, 0.14], [561, 0.1], [903, 0.07]]) tone(ctx, out, t, 'triangle', f, f * 0.97, g, 0.6); burst(ctx, out, t, 'highpass', 1800, 0.3, 0.12); },
  crack(ctx, out, t) { burst(ctx, out, t, 'highpass', 2500, 0.8, 0.045); burst(ctx, out, t + 0.012, 'bandpass', 4200, 0.5, 0.09, 2); },
  crowd(ctx, out, t, level = 0.3) { // a murmur of many voices; returns the volume control
    const g = ctx.createGain(); g.gain.value = level; g.connect(out);
    for (const [freq, q, v, rate] of [[420, 0.8, 0.9, 0.9], [900, 1.2, 0.6, 1.07], [1900, 1.5, 0.22, 1.21]]) {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), part = ctx.createGain(); src.buffer = noiseBuffer(ctx); src.loop = true; src.playbackRate.value = rate;
      filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q; part.gain.value = v; src.connect(filter); filter.connect(part); part.connect(g); src.start(t);
    }
    return g;
  },
};
// Renders one sound without speakers, for the test: returns its loudest sample (0 is silent, 1 or more clips).
export async function renderPeak(name, level) {
  const ctx = new OfflineAudioContext(1, 44100, 44100); SOUNDS[name](ctx, ctx.destination, 0.01, level);
  const d = (await ctx.startRendering()).getChannelData(0); let peak = 0; for (const v of d) peak = Math.max(peak, Math.abs(v)); return peak;
}

export function makeSound() {
  let on = true; try { on = localStorage.getItem('hv-sound') !== '0'; } catch {}
  let ctx = null, out = null, under = null, dipped = false, crowd = null, tapped = false, hushed = false; // hushed: a big screen in the room makes the sound instead
  const played = { hoof: 0, bell: 0, clang: 0, crack: 0 };
  const beats = new Map(); // horse index -> last quarter of its stride heard
  function wake() { // phones allow sound only after a tap
    tapped = true; if (!on || document.hidden) return;
    try {
      if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.connect(ctx.destination); out = ctx.createGain(); out.gain.value = 0.9; out.connect(limit); under = ctx.createGain(); under.gain.value = 1; under.connect(out); }
      if (ctx.state !== 'running') ctx.resume();
    } catch {}
  }
  const ready = () => on && !hushed && ctx && ctx.state === 'running' && !document.hidden;
  const play = (name, loud, pan = 0) => { if (!ready()) return; let to = name === 'bell' || name === 'clang' ? out : under; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(to); to = p; } SOUNDS[name](ctx, to, ctx.currentTime + 0.01, loud); played[name]++; };
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else if (tapped) wake(); });
  const quiet = () => { if (crowd) { try { crowd.gain.setTargetAtTime(0, ctx.currentTime, 0.2); const c = crowd; setTimeout(() => c.disconnect(), 1500); } catch {} crowd = null; } };
  const hear = level => { if (!ready()) return; crowd ||= SOUNDS.crowd(ctx, under, ctx.currentTime, 0.001); crowd.gain.setTargetAtTime(level, ctx.currentTime, 0.25); };
  return {
    get on() { return on; },
    set(v) { on = v; try { localStorage.setItem('hv-sound', v ? '1' : '0'); } catch {} if (on) wake(); else { quiet(); ctx?.suspend(); } },
    get tapped() { return tapped && ctx?.state === 'running'; },
    get line() { return ready() ? { ctx, out } : null; }, // for the race caller's recorded voice, which the crowd makes room for
    dip(v) { if (dipped === v || !under) return; dipped = v; under.gain.setTargetAtTime(v ? 0.5 : 1, ctx.currentTime, v ? 0.06 : 0.4); }, // the crowd and the hooves make room for the race caller, and come back slowly: his pauses are short
    hush(v) { if (hushed === v) return; hushed = v; if (v) quiet(); },
    state: () => ({ on, tapped, hushed, context: ctx?.state ?? 'none', played: { ...played }, crowd: crowd ? crowd.gain.value : 0, under: under ? under.gain.value : 1 }),
    gate() { play('bell', 1); play('clang', 1); },
    whip() { play('crack', 1); },
    quiet, hear,
    // Called each frame of a race: your own hooves in time with your horse's legs, the nearest three quieter and to their side.
    race(race, me, course) {
      const near = race.horses.filter(h => h !== me && Math.abs(h.s - me.s) < 14).sort((a, b) => Math.hypot(a.s - me.s, a.x - me.x) - Math.hypot(b.s - me.s, b.x - me.x)).slice(0, 3);
      for (const h of [me, ...near]) {
        const q = Math.floor(h.ph * 4) , last = beats.get(h.i);
        if (last !== q && h.v > 6 && q % 4 !== 3) play('hoof', h === me ? 0.9 : 0.3, h === me ? 0 : Math.max(-0.9, Math.min(0.9, (me.x - h.x) / 3)));
        beats.set(h.i, q);
      }
      const left = course.len - me.s; hear(me.done ? 0.75 : 0.05 + 0.3 * Math.max(0, Math.min(1, (400 - left) / 400)));
      if (me.kick > 0 && me.effort === 3 && me.heart > 0 && left <= course.sprint && !me.done) { const q = Math.floor(me.ph * 4 + 0.5); if (beats.get('kick') !== q && q % 4 === 1) play('hoof', 0.6 * me.kick); beats.set('kick', q); } // a stronger gallop
    },
  };
}
