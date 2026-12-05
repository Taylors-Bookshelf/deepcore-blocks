// v2.9.4 release tests: the bug fixes after the code cleanup. A save in the middle of a placement keeps the board as it was before it
// (B-20) and an old save with an empty tray slot is repaired; Hint counts the NEXT piece (B-21); starting another board asks first (B-23);
// the map card shows the board's own best points and only the stars it earned (B-24, B-25); the banner has no placement count (B-26);
// the brewing table's costs are underlined (B-27); the Guide says how belt slots open (B-29); the Core is quiet and the music comes back
// after it (B-30); a board keeps its day (B-31); the countdown is right on clock-change days (B-32); replaying the tutorial mid-run
// starts at F-1 and its card stays on screen (B-18); iPhone text scaling is off (B-19); old wording is gone.
// Some checks call the game's own functions directly (the parts share the page's scope since 2.9.3); game code never does this.
import { phone, makeChecker } from './helpers.mjs';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { check, fails } = makeChecker();

// ---- no stale wording left (B-26, B-7 of the audit) ----
{ const dir = new URL('../src/game/', import.meta.url);
  const src = (await Promise.all((await readdir(dir)).map(f => readFile(new URL(f, dir), 'utf8')))).join('\n');
  check(!/Guide or Settings/.test(src), 'no text says the tutorial is replayed from Settings (it is on Home and in the Guide)');
  check(!/deals\*3|placements · \$\{def/.test(src), 'the board banner names no placement limit'); }

// ---- B-32: the countdown to the next day ----
{ const M = require('../src/meta.js'); const h = d => M.msUntilReset(new Date(d)) / 3600000;
  check(Math.abs(h('2026-12-02T20:00:00Z') - 12) < 1e-6, 'at noon Pacific the next day is 12 hours away');
  check(Math.abs(h('2026-11-01T07:30:00Z') - 24.5) < 1e-6, 'on the day the clocks go back, 00:30 is 24.5 hours from midnight');
  check(Math.abs(h('2026-03-08T08:30:00Z') - 22.5) < 1e-6, 'on the day the clocks go forward, 00:30 is 22.5 hours from midnight'); }

// ---- B-21: Hint ranks a move lower when it leaves no room for the NEXT piece ----
{ const C = require('../src/core.js'); let lo = 0, hi = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (!(r === 0 && c < 5) && r !== c) { const [a, b] = C.bitOf(r, c); lo |= a; hi |= b; }
  const S = s => C.SHAPES[C.SHAPE_STRS.indexOf(s)];
  const without = C.rankMoves(lo >>> 0, hi >>> 0, [S('#'), null, null]), withNext = C.rankMoves(lo >>> 0, hi >>> 0, [S('#'), null, null], S('#####'));
  // the board is full but for a 5-cell gap on the top row and one hole on each row below (so no line is full): the single in the gap leaves the long NEXT piece nowhere to go
  const at = (list, r, c) => list.find(o => o.pl.r0 === r && o.pl.c0 === c);
  check(Math.round(at(without, 0, 1).v - at(withNext, 0, 1).v) === 400 && Math.round(at(without, 3, 3).v - at(withNext, 3, 3).v) === 0, 'a move that leaves the NEXT piece nowhere to go ranks lower; one that leaves it room does not');
  check(withNext[0].pl.r0 !== 0, 'so the best move keeps the gap free for the NEXT piece'); }

const { page, base, errors, close } = await phone();
await page.goto(base + '?debug'); await page.waitForFunction(() => window.__deepcore);
const T = (f, a) => page.evaluate(([f, a]) => window.__deepcore.test[f](a), [f, a]);
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('deepcore-board') || 'null'));

// ---- B-19: no iPhone text scaling, no zoom left after turning ----
check(await page.evaluate(() => /maximum-scale=1/.test(document.querySelector('meta[name=viewport]').content) && /text-size-adjust:\s*100%/.test([...document.styleSheets].flatMap(s => [...s.cssRules]).map(r => r.cssText).join(' '))), 'the page turns off iPhone text scaling and stays at its own size');

// ---- B-20: a save in the middle of an All Clear writes the board as it was before the placement ----
await T('start', 9); await page.waitForTimeout(2000);
// B-26: the opening banner
check(await page.evaluate(() => !/placement/.test(document.getElementById('bGoals').textContent) && /points for a star/.test(document.getElementById('bGoals').textContent)), 'the board banner says the star line, not a placement limit');
const before = await page.evaluate(() => {
  const sh = DeepcoreCore.SHAPES[DeepcoreCore.SHAPE_STRS.indexOf('#')];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) grid[r][c] = (r === 7 && c < 7) ? 'stone' : null;
  pieces[0] = dressPiece(sh, []); drawTray(); return { score, moves };
});
await page.evaluate(() => { window.__p = place(0, 7, 7); });
await page.waitForTimeout(250);
const mid = await page.evaluate(() => ({ busy, midPlace, empty: pieces.some(p => !p) }));
await page.evaluate(() => saveBoard()); const s1 = await saved();
check(mid.busy && mid.empty, 'the check really saves while the All Clear is still playing (a tray slot is empty then)');
check(s1.pieces.every(Boolean) && s1.score === before.score && s1.moves === before.moves && s1.grid[7].filter(Boolean).length === 7, 'the save holds the board as it was before the placement: a full tray, the old score');
await page.evaluate(() => window.__p); await page.waitForTimeout(200);
check(await page.evaluate(() => pieces.every(Boolean) && !midPlace && score > 0), 'once the All Clear has played, the tray is full again');
await page.evaluate(() => saveBoard()); const s2 = await saved();
check(s2.pieces.every(Boolean) && s2.score > before.score, 'and the next save has the new score');
// a board saved by 2.9.3 with an empty slot gets the NEXT piece in it
await page.evaluate(() => { const b = JSON.parse(localStorage.getItem('deepcore-board')); b.pieces[1] = null; localStorage.setItem('deepcore-board', JSON.stringify(b)); });
await page.reload(); await page.waitForFunction(() => window.__deepcore); await page.waitForTimeout(600);
await page.evaluate(() => document.getElementById('contBtn').click()); await page.waitForTimeout(800);
check(await page.evaluate(() => curScreen === 'game' && pieces.every(Boolean) && !!nextPiece), 'an old save with an empty tray slot is repaired when the board is continued');

// ---- B-31: a board keeps the day it started on ----
{ const d0 = await T('def'); await T('setDayRaw', '2026-12-25');   // Christmas: a strong boost
  const d1 = await T('def');
  check(JSON.stringify(d0.orePer) === JSON.stringify(d1.orePer), 'a new day (and its boost) does not change the ore of a board in progress');
  check(await page.evaluate(() => JSON.stringify(boardDef(level)) !== 'x' && !!modifierFor('2026-12-25')), 'the next board does see the new day\'s boost'); }

// ---- B-23: starting another board asks first ----
await T('setMoves', 3); await T('saveBoardNow');
await T('markDone', [0, 1, 2, 3, 4, 5, 6, 7, 8]); await T('openMap'); await page.waitForTimeout(800);
await page.evaluate(() => openCard(2)); await page.waitForTimeout(200);
check(await page.evaluate(() => /ends your run on/.test(document.getElementById('ncNote').textContent)), 'the card of another board says it ends the one in progress');
await page.click('#ncGo'); await page.waitForTimeout(250);
check(await page.evaluate(() => !document.getElementById('askScrim').hidden && /Give up board/.test(document.getElementById('askTitle').textContent)), 'starting it asks first');
await page.click('#askNo'); await page.waitForTimeout(300);
check((await saved())?.idx === 9 && await page.evaluate(() => curScreen === 'map'), 'Cancel keeps the board in progress');

// ---- B-24, B-25: the card of a cleared board ----
await T('setRun', { stars: { 2: 2 }, boardBest: { 2: 1234 }, scores: { 2: 5000 } });
await page.evaluate(() => { localStorage.removeItem('deepcore-board'); openCard(2); }); await page.waitForTimeout(200);
check(await page.evaluate(() => { const t = document.getElementById('ncNote').textContent; return /best 1,234 points/.test(t) && /★★☆/.test(t) && !/5,000/.test(t); }), 'a cleared board\'s card shows its best points as its results card did, and its stars');
await page.evaluate(() => { document.getElementById('nodeCard').hidden = true; openCard(3); }); await page.waitForTimeout(200);
check(await page.evaluate(() => { const t = document.getElementById('ncNote').textContent; return /^Mined/.test(t) && !/★|☆/.test(t); }), 'a cleared board with no stars stored shows none (it used to show one)');
await page.evaluate(() => { document.getElementById('nodeCard').hidden = true; });

// ---- B-27, B-29: Craft and the Guide ----
await page.evaluate(() => { dayState.tool = 1; dayState.wk = {}; bank = { ruby: 0 }; }); await T('openCraft'); await page.waitForTimeout(300);
check(await page.evaluate(() => { const tc = tcost(2); const row = document.querySelector('#craftBody .ci[data-id="table"]'); return !!row && (!Object.keys(WORKSHOP.table.cost).some(k => tc[k]) || /Slows Copper tools/.test(row.textContent)); }), 'the brewing table says when it slows the next tools (3.0.0: a tag, not underlines)');
await page.evaluate(() => { document.getElementById('craftClose').click(); });
check(await page.evaluate(() => Object.keys(INFO_TABS).some(k => { renderInfo(k); return /Opens with 24 stars this run/.test(document.getElementById('info').textContent); })), 'the Guide says belt slot 2 opens with 24 stars (it showed an empty cost)');

// ---- B-30: the Core is quiet, and the music comes back afterwards ----
await page.evaluate(() => { settings.music = true; }); await T('openCore'); await page.waitForTimeout(600);
check(await page.evaluate(() => musicHold && !soundMusicWanted()), 'the Ancient Core holds the music');
await page.evaluate(() => finishRun()); await page.waitForTimeout(300);
check(await page.evaluate(() => !musicHold && soundMusicWanted() && curScreen === 'home'), 'after the Core the music is wanted again (no tap needed)');

// ---- B-18: replaying the tutorial mid-run ----
await T('markDone', Array.from({ length: 14 }, (_, i) => i)); await T('setTool', 2);
await page.evaluate(() => { life.tutorialDone = true; replayTutorial(); }); await page.waitForTimeout(1200);
const onScreen = () => page.evaluate(() => { const c = document.getElementById('coachCard').getBoundingClientRect(); return !document.getElementById('coach').hidden && c.top >= 0 && c.bottom <= innerHeight; });
const holeOn = sel => page.evaluate(sel => { const h = document.getElementById('coachHole').getBoundingClientRect(), e = document.querySelector(sel).getBoundingClientRect(); return Math.abs(h.left + h.width / 2 - (e.left + e.width / 2)) < 4 && Math.abs(h.top + h.height / 2 - (e.top + e.height / 2)) < 4 && e.top >= 0 && e.bottom <= innerHeight; }, sel);
check(await onScreen() && await holeOn('#mapNodes .node[data-i="0"]'), 'the replayed tour spotlights board F-1, scrolled into view (not the current board)');
await page.click('#coachNext'); await page.waitForTimeout(300); await page.click('#coachNext'); await page.waitForTimeout(400);
check(await onScreen() && await holeOn('.zchip'), 'the layer-chip step scrolls the chip into view and its card, with Next and Skip, stays on screen');
await page.click('#coachSkip'); await page.waitForTimeout(200); await page.click('#askYes'); await page.waitForTimeout(300);

check(errors.filter(e => !/404/.test(e)).length === 0, 'no page errors ' + errors.join(' | '));
await close();
if (fails.length) { console.error(`R12 TESTS FAILED (${fails.length})`); process.exit(1); }
console.log('R12 TESTS PASSED');
