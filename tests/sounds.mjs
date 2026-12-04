// Reference recordings of every sound (safety net before the code cleanup, Dec 2026).
// Each sound is rendered offline, straight from the game's own sound code, into reference/sounds/<name>.wav, plus 30 seconds of
// the ambient music. Randomness is seeded before every sound, so a recording is exact and repeatable.
//   node tests/sounds.mjs          checks the game still makes exactly the recorded sounds (fails on any change)
//   UPDATE=1 node tests/sounds.mjs records them again (only when a sound was changed on purpose)
// The recordings are also the listening library: open any .wav to hear what the game sounds like today.
import { phone, makeChecker } from './helpers.mjs';
import { mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const { check, fails } = makeChecker();
const DIR = fileURLToPath(new URL('../reference/sounds/', import.meta.url));
const UPDATE = !!process.env.UPDATE;
const SR = 48000, SLOT = 6;

// every sound the game makes: each SND entry (with the arguments that change it), plus the older sounds kept from before v2.9.0
// that are still played directly (the line-clear notes, ore and special ticks, the Blast Charge fuse and boom, tool mending)
const VARIANTS = { combo: [2, 3, 4], callout: [3, 5, 8, 12], coal: [0, 3, 6] };
const KEPT = {
  'line-1': [[392, .12, 'triangle', .06, 0]],
  'line-2': [392, 494].map((f, j) => [f, .12, 'triangle', .06, j * .06]),
  'line-3': [392, 494, 587].map((f, j) => [f, .12, 'triangle', .06, j * .06]),
  'line-streak4': [392, 494].map((f, j) => [f * 1.24, .12, 'triangle', .06, j * .06]),
  'ore-tick': [[1030, .05, 'sine', .035, 0]],
  'special-tick': [0, 1, 2, 3].map(q => [1200 + q * 120, .08, 'sine', .05, q * .08]),
  'blast-fuse': [[1400, .05, 'square', .04, 0], [1600, .05, 'square', .04, .12], [1900, .05, 'square', .05, .24]],
  'blast-special': [[60, .7, 'sawtooth', .1, 0], [45, .8, 'square', .07, .05]],
  'tools-mended': [659, 880, 1175].map((f, j) => [f, .12, 'triangle', .06, j * .07]),
};

const { ctx, page, base, errors, close } = await phone({ realtime: true });
await ctx.addInitScript(([SR, SLOT]) => {
  // a seeded random, re-seeded before each sound so jittered sounds come out the same every time
  let s = 1; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Math.random = rnd;
  // the game's audio context is an offline one: always "running", with a clock we move to each sound's slot
  const off = new OfflineAudioContext(1, SR * SLOT * 64, SR); let T = 1e6;   // idle: anything the game plays on its own lands past the end
  const proxy = new Proxy(off, { get(t, k) { if (k === 'state') return 'running'; if (k === 'currentTime') return T;
    if (k === 'resume' || k === 'suspend' || k === 'close') return () => Promise.resolve(); const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  window.AudioContext = window.webkitAudioContext = function () { return proxy; };
  window.__rec = { off, at: (slot, seed) => { T = slot * SLOT; s = seed; }, idle: () => { T = 1e6; } };
  localStorage.setItem('deepcore-settings', JSON.stringify({ sfxVol: 70, musicVol: 50, music: false, reduce: false, large: false, diff: 'casual' }));
  localStorage.setItem('deepcore-sound', 'on');
}, [SR, SLOT]);
await page.goto(base + '?debug'); await page.waitForFunction(() => window.__deepcore);
await page.waitForTimeout(500);

const keys = await page.evaluate(() => window.__deepcore.test.sndKeys());
const plan = [];
for (const k of keys) for (const a of VARIANTS[k] || [undefined]) plan.push({ name: a === undefined ? k : `${k}-${a}`, k, a });
for (const [name, blips] of Object.entries(KEPT)) plan.push({ name, blips });
check(plan.length <= 64, `${plan.length} sounds fit the recording`);

// play each into its own slot, then render the whole tape once and cut it up
const wavs = await page.evaluate(async ({ plan, SR, SLOT }) => {
  const T = window.__deepcore.test, off = window.__rec.off;
  // each sound is made at its slot's moment with the rendering paused there, as it would be live (nodes made long ahead of time
  // behave differently: a waveshaper's resting offset leaks out until its envelope starts)
  T.blip(440, .01, 'sine', 0);   // sets up the game's audio buses before rendering starts (silent, and far past the end)
  plan.forEach((p, i) => off.suspend(i * SLOT).then(() => { window.__rec.at(i, 1000 + i); if (p.blips) p.blips.forEach(b => T.blip(...b)); else T.snd(p.k, p.a ?? 0); window.__rec.idle(); off.resume(); }));
  const buf = await off.startRendering(), d = buf.getChannelData(0);
  const toWav = x => { const n = x.length, b = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, SR, true); b.setUint32(28, SR * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), true);
    let s = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  return plan.map((p, i) => { const x = d.subarray(i * SLOT * SR, (i + 1) * SLOT * SR); let end = x.length; while (end > 0 && Math.abs(x[end - 1]) < 1e-4) end--;
    const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0); return { name: p.name, wav: toWav(x.subarray(0, Math.min(x.length, end + SR / 20))), peak }; });
}, { plan, SR, SLOT });

// 30 seconds of the ambient music, rendered offline from the music engine (its own output, before the volume and the master)
const music = await page.evaluate(async ({ SR }) => {
  const off = new OfflineAudioContext(1, SR * 30, SR); let T = 0, plan = null;
  const proxy = new Proxy(off, { get(t, k) { if (k === 'currentTime') return T; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  const st = window.setTimeout; window.setTimeout = f => { plan = f; return 1; }; window.__rec.at(0, 4242);
  const m = window.DeepcoreMeta.createMusic(proxy, off.destination); m.start();
  for (T = .9; T < 30; T += .9) plan();
  window.setTimeout = st;
  const d = (await off.startRendering()).getChannelData(0), n = d.length, b = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, SR, true); b.setUint32(28, SR * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(d[i] * 32767))), true);
  let s = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return { name: 'music-30s', wav: btoa(s), peak: d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) };
}, { SR });
wavs.push(music);

for (const w of wavs) check(w.peak > .001, `${w.name} makes a sound (peak ${w.peak.toFixed(3)})`);
// a recording differs if any sample moves by more than 2 steps of 16-bit audio, or its length changes
const differs = (a, b) => { if (a.length !== b.length) return `length ${b.length} vs ${a.length} bytes`;
  let n = 0; for (let i = 44; i < a.length; i += 2) if (Math.abs(a.readInt16LE(i) - b.readInt16LE(i)) > 2) n++; return n ? `${n} samples differ` : ''; };
if (UPDATE) {
  await mkdir(DIR, { recursive: true });
  for (const f of await readdir(DIR)) if (f.endsWith('.wav')) await unlink(DIR + f);
  for (const w of wavs) await writeFile(DIR + w.name + '.wav', Buffer.from(w.wav, 'base64'));
  console.log(`recorded ${wavs.length} sounds into reference/sounds/`);
} else {
  const have = new Set((await readdir(DIR).catch(() => [])).filter(f => f.endsWith('.wav')).map(f => f.slice(0, -4)));
  for (const w of wavs) {
    if (!have.has(w.name)) { check(false, `${w.name}: no reference recording (a new sound? record with UPDATE=1)`); continue; }
    const d = differs(await readFile(DIR + w.name + '.wav'), Buffer.from(w.wav, 'base64')); have.delete(w.name);
    check(!d, `${w.name} sounds exactly as recorded` + (d ? ` (${d})` : ''));
  }
  for (const gone of have) check(false, `${gone}: recorded, but the game no longer makes it`);
}
check(errors.filter(e => !/404/.test(e)).length === 0, 'no page errors ' + errors.join(' | '));
await close();
if (fails.length) { console.error(`SOUND TESTS FAILED (${fails.length})`); process.exit(1); }
console.log('SOUND TESTS PASSED');
