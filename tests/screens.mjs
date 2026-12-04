// Reference screenshots of every screen (safety net before the code cleanup, Dec 2026), in reference/screens/<name>.png.
// The date and the dealt pieces are fixed, and CSS animations are stopped, so a screen looks the same on every run.
//   node tests/screens.mjs           checks every screen still looks as recorded (fails if more than a sliver of it changed)
//   UPDATE=1 node tests/screens.mjs  takes the screenshots again (only when a screen was changed on purpose)
//   ONLY=map,craft                   limits a run to some screens
import { phone, makeChecker, skipTour } from './helpers.mjs';
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const { check, fails } = makeChecker();
const DIR = fileURLToPath(new URL('../reference/screens/', import.meta.url));
const UPDATE = !!process.env.UPDATE, ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
// a pixel counts as changed when a colour channel moves by more than 40 (of 255); a screen fails past this share of changed pixels.
// Repeat runs match pixel for pixel; a tiny share is allowed for font smoothing.
const PIX = 8, SHARE = .001, ALLOW = { core: .02, 'board-tutorial': .01 };   // the Core's lava sparks and the tutorial's glowing hint never stop moving

const { ctx, page, base, errors, close } = await phone({ realtime: true });
await ctx.clock.setFixedTime(new Date('2026-12-02T20:00:00Z'));   // a Wednesday, noon in the Pacific: no daily boost
await ctx.addInitScript(() => {
  let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__seed = n => { s = n; };
  localStorage.setItem('deepcore-settings', JSON.stringify({ sfxVol: 70, musicVol: 50, music: false, reduce: false, large: false, diff: 'casual' }));
});
await page.goto(base + '?debug'); await page.waitForFunction(() => window.__deepcore); await page.waitForTimeout(800);
const T = (f, ...a) => page.evaluate(([f, a]) => { window.__seed(99); return window.__deepcore.test[f](...a); }, [f, a]);
const click = sel => page.evaluate(sel => { window.__seed(99); document.querySelector(sel).click(); }, sel);
const hide = (...ids) => page.evaluate(ids => ids.forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; }), ids);

const shots = [];
async function shot(name, setup, wait = 900) {
  if (ONLY && !ONLY.includes(name)) return;
  try { await setup(); await page.waitForTimeout(wait);
    shots.push({ name, png: await page.screenshot({ animations: 'disabled', caret: 'hide' }) }); }
  catch (e) { check(false, `${name}: could not open the screen (${e.message.split('\n')[0]})`); }
}

await shot('home-new', async () => {});
await shot('settings', () => click('#settingsBtn'));
await shot('feedback', () => click('#feedbackBtn'));
await hide('feedback');
await shot('home-sound', async () => { await T('showHome'); await click('#homeSound'); }, 500);
await hide('soundPop');
await shot('profile', async () => { await T('showHome'); await click('#profileBtn'); });
await hide('profile');
await shot('map-tour', async () => { await page.evaluate(() => { window.__deepcore.test.life().tips.tour = 0; }); await T('openMap'); }, 1500);
await skipTour(page);
await shot('map', async () => { await T('openMap'); }, 1200);
await shot('map-zone', async () => { await T('openMap'); await page.evaluate(() => { window.__seed(99); window.__deepcore.test.zonePop(0); }); }, 600);
await shot('craft', async () => { await T('openMap'); await T('openCraft'); });
await hide('craftPanel');
await shot('board-tutorial', async () => { await page.evaluate(() => { window.__deepcore.test.life().tutorialDone = false; }); await T('start', 0); }, 3500);
await page.evaluate(() => { const l = window.__deepcore.test.life(); l.tutorialDone = true; });
await shot('board', () => T('start', 17), 3000);
await shot('home-continue', async () => { await T('setMoves', 3); await T('saveBoardNow'); await T('showHome'); }, 600);
await shot('board-pause', async () => { await T('start', 17); await page.waitForTimeout(1500); await click('#pauseBtn'); }, 600);
await page.evaluate(() => document.getElementById('pauseResume')?.click());
await shot('board-guide', () => click('#infoBtn'), 600);
await hide('info');
await shot('board-hint-ask', () => click('#hintBtn'), 500);
await page.evaluate(() => document.getElementById('askNo')?.click());
await shot('board-result', async () => { await T('setScore', 5200); await T('bar'); await T('reach'); }, 3000);
await hide('sheetScrim');
await shot('board-cave-in', async () => { await T('start', 17); await page.waitForTimeout(1500); await T('gameOver'); }, 2000);
await shot('forge-moment', async () => { await T('openMap'); await T('forgeMoment', 1); }, 2500);
await hide('forgeMoment');
await shot('map-progress', async () => { await T('markDone', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); await T('setTool', 2); await T('openMap'); }, 1500);
await shot('core', () => T('openCore'), 2500);
await hide('core', 'credits');
await shot('home-large', async () => { await T('showHome'); await page.evaluate(() => { window.__deepcore.test.settings().large = true; document.documentElement.classList.add('large'); }); }, 500);
await shot('board-large', () => T('start', 17), 3000);
await page.evaluate(() => { window.__deepcore.test.settings().large = false; document.documentElement.classList.remove('large'); });
await page.setViewportSize({ width: 844, height: 390 });
await shot('board-wide', () => T('start', 17), 3000);
await shot('map-wide', () => T('openMap'), 1200);

// compare two screenshots in the page: the share of pixels where some colour channel moved by more than PIX
const diff = (a, b) => page.evaluate(async ([a, b, PIX]) => {
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + src; });
  const [x, y] = await Promise.all([load(a), load(b)]); if (x.width !== y.width || x.height !== y.height) return { size: `${y.width}x${y.height} vs ${x.width}x${x.height}` };
  const px = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const p = px(x), q = px(y); let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) > PIX || Math.abs(p[i + 1] - q[i + 1]) > PIX || Math.abs(p[i + 2] - q[i + 2]) > PIX) n++;
  return { share: n / (p.length / 4) };
}, [a.toString('base64'), b.toString('base64'), PIX]);

if (UPDATE) {
  await mkdir(DIR, { recursive: true });
  for (const s of shots) await writeFile(DIR + s.name + '.png', s.png);
  console.log(`saved ${shots.length} screens into reference/screens/`);
} else {
  const have = new Set((await readdir(DIR).catch(() => [])).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)));
  for (const s of shots) {
    if (!have.has(s.name)) { check(false, `${s.name}: no reference screenshot (a new screen? take it with UPDATE=1)`); continue; }
    const d = await diff(await readFile(DIR + s.name + '.png'), s.png);
    if (d.size) check(false, `${s.name}: size changed (${d.size})`);
    else check(d.share <= (ALLOW[s.name] || SHARE), `${s.name} looks as recorded (${(d.share * 100).toFixed(2)}% of pixels changed)`);
    if (d.size || d.share > (ALLOW[s.name] || SHARE)) await writeFile(DIR + s.name + '.now.png', s.png);   // the new look, next to the reference, to compare by eye
  }
}
check(errors.filter(e => !/404/.test(e)).length === 0, 'no page errors ' + errors.join(' | '));
await close();
if (fails.length) { console.error(`SCREEN TESTS FAILED (${fails.length})`); process.exit(1); }
console.log('SCREEN TESTS PASSED');
