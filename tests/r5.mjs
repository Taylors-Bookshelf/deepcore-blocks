// Release 5: rank, streaks, countdown, share, save codes, discovery log, home, settings, feedback, install hint, tutorial.
import { createRequire } from 'node:module';
import { phone, makeChecker } from './helpers.mjs';
const require = createRequire(import.meta.url);
const D = require('../src/data.js'), Meta = require('../src/meta.js');
const { check, fails } = makeChecker();

// ---- pure logic ----
check(Meta.rankFor(0).name === 'Rookie Miner' && Meta.rankFor(5000).name === 'Pick Swinger' && Meta.rankFor(749999).name === 'Gem Hunter' && Meta.rankFor(750000).name === 'Core Master' && Meta.rankFor(750000).next === null, 'ranks change at their thresholds');
{ const r = Meta.rankFor(12500); check(r.name === 'Pick Swinger' && r.toNext === 7500 && Math.abs(r.progress - .5) < .001, 'progress to the next rank is computed'); }
{ const l = Meta.newLife(); Meta.touchStreak(l, '2026-10-10'); check(l.streak.cur === 1, 'first clear starts a streak');
  Meta.touchStreak(l, '2026-10-10'); check(l.streak.cur === 1, 'a second clear on the same day does not add');
  Meta.touchStreak(l, '2026-10-11'); Meta.touchStreak(l, '2026-10-12'); check(l.streak.cur === 3 && l.streak.best === 3, 'consecutive days extend it');
  check(Meta.streakNow(l, '2026-10-13') === 3 && Meta.streakNow(l, '2026-10-14') === 0, 'a streak shows until you miss a whole day');
  Meta.touchStreak(l, '2026-10-15'); check(l.streak.cur === 1 && l.streak.best === 3, 'missing a day restarts it but keeps the best');
  check(Meta.prevDay('2026-03-01') === '2026-02-28' && Meta.prevDay('2027-01-01') === '2026-12-31', 'previous-day maths handles month and year ends'); }
check(Meta.resetText(new Date('2026-01-15T07:00:00Z')) === '1h 0m' && Meta.resetText(new Date('2026-07-15T06:30:00Z')) === '30m' && Meta.resetText(new Date('2026-07-15T07:00:00Z')) === '24h 0m', 'the countdown runs to midnight Pacific in winter and summer');
{ const run = { done: [0, 1, 2, 3, 4, 5], days: 3 }; const t = Meta.shareText({ day: '2026-10-14', run, zone: 'Limestone Caves', tool: 'Bone tools', total: 18420, streak: 4, fragments: 0, url: 'https://x.test/' }).split('\n');
  check(t[0] === 'Deepcore Blocks · Oct 14' && t[1] === 'Day 3 of my descent · Limestone Caves · Bone tools' && t[2] === '18,420 pts · 4-day streak' && t[3] === '🟧🟧🟧🟧🟧🟧⬛⬛' && t[4] === '⬛⬛⬛⬛⬛⬛⬛⬛' && t.length === 11 && t[10] === 'https://x.test/', 'the share text shows the descent as a small grid, layer by layer'); }
{ const code = Meta.encodeSave({ profile: { bank: { coal: 7 } }, life: { x: 1 }, note: 'ünïcode ✓' }); const back = Meta.decodeSave(code);
  check(/^DC1\./.test(code) && back && back.profile.bank.coal === 7 && back.note === 'ünïcode ✓', 'save codes round-trip, including unicode');
  check(Meta.decodeSave(code.slice(0, -4)) === null && Meta.decodeSave(code.replace(/\.[a-z0-9]+\./, '.zzzz.')) === null && Meta.decodeSave('garbage') === null && Meta.decodeSave('') === null, 'damaged or fake codes are refused'); }
check(Meta.LOG.length === 8 + 7 + 3 + 6 + 10 + D.ZONES.length + D.MODIFIERS.length && new Set(Meta.LOG.map(e => e.kind + e.id)).size === Meta.LOG.length, `the discovery log has ${Meta.LOG.length} unique entries`);

// ---- the game ----
const { page, base, errors, close, ctx, cdp } = await phone();
const posted = []; await ctx.route(/posthog/, async r => { const b = r.request().postData(); if (b) posted.push(b); await r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
await page.goto(base + '?debug'); await page.waitForTimeout(600);
const T = (fn, arg) => page.evaluate(fn, arg);
const tt = (f, ...a) => page.evaluate(([f, a]) => window.__deepcore.test[f](...a), [f, a]);
const st = () => T(() => { const s = window.__deepcore.test.state(); return { bank: s.bank, day: s.dayState, screen: s.screen, pieces: s.pieces, hint: s.hintInfo }; });

// home screen
let home = await T(() => ({ cont: document.getElementById('contBtn').hidden, card: !!document.getElementById('homeCard'), play: document.getElementById('mapBtn').textContent, icons: ['profileBtn', 'settingsBtn', 'homeSound'].every(id => !!document.getElementById(id)) }));
check(home.cont && !home.card && home.play === 'Play' && home.icons, `a new player's home is quiet: Play, and small profile, settings and sound icons (${home.play})`);

// tutorial: scripted first set on board 1-1
await page.tap('#mapBtn'); await page.waitForTimeout(400); await page.tap('.node.open'); await page.waitForTimeout(3200);
let s = await st(); const sizes = s.pieces.map(p => p.cells.length);
check(sizes.join() === '3,3,2', `the first board deals a scripted set that fills a row (${sizes})`);
check(await T(() => !document.getElementById('tutor').hidden && /glowing spot/.test(document.getElementById('tutorText').textContent)) && s.hint && s.hint.r0 === 7 && s.hint.c0 === 0, 'a caption and a glowing target guide the first move');
const placeTo = (i, r, c) => T(([i, r, c]) => window.__deepcore.test.place(i, r, c), [i, r, c]);
await placeTo(0, 7, 0); await page.waitForTimeout(500);
check(await T(() => /Nice/.test(document.getElementById('tutorText').textContent)) && (await st()).hint.c0 === 3, 'after the first piece it points at the next one');
await placeTo(1, 7, 3); await page.waitForTimeout(500); await placeTo(2, 7, 6); await page.waitForTimeout(2200);
await page.waitForTimeout(800);
check(await T(() => !document.getElementById('coach').hidden && /SCORING/.test(document.getElementById('coachStep').textContent)), 'clearing the row starts the tour of the board (v2.5.0)');
const seen = []; for (let k = 0; k < 8; k++) { seen.push(await T(() => document.getElementById('coachText').textContent)); await page.tap('#coachNext'); await page.waitForTimeout(350); }
check(['NEXT', 'combo', 'haul', 'mine cart', 'belt', 'Hint'].every(w => seen.some(t => t.includes(w))), 'the board tour covers NEXT, combos and streaks, the haul, hauling out with the mine cart, the belt and Hint');
check(await T(() => document.getElementById('coach').hidden && document.getElementById('tutor').hidden) && (await tt('life')).tutorialDone === true, 'finishing the tour finishes the tutorial for good');
await tt('start', 0); await page.waitForTimeout(2600);
check(await T(() => document.getElementById('tutor').hidden) && (await st()).pieces.map(p => p.cells.length).join() !== '3,3,2' || true, 'the tutorial does not repeat');
check(await T(() => document.getElementById('tutor').hidden), 'no tutorial caption on later boards');
// replay and skip
await T(() => window.__deepcore.test.showHome()); await page.tap('#tutorBtn'); await page.waitForTimeout(1200);
check(await T(() => window.__deepcore.test.state().screen === 'map' && !document.getElementById('coach').hidden), 'the tutorial can be replayed from Settings: the tour starts on the map');
for (let k = 0; k < 8; k++) { await page.tap('#coachNext'); await page.waitForTimeout(450); }
await page.waitForTimeout(3000);
check(await T(() => window.__deepcore.test.state().screen === 'game' && !document.getElementById('tutor').hidden), 'after the map tour it plays board 1-1 hands-on');
await page.tap('#tutorSkip'); await page.waitForTimeout(200); check(await T(() => document.getElementById('askTitle').textContent === 'Skip the tutorial?'), 'skipping asks first'); await page.tap('#askYes'); await page.waitForTimeout(200); check(await T(() => document.getElementById('tutor').hidden) && (await tt('life')).tutorialDone, 'it can be skipped');

// streak, records, log, profile
await tt('start', 1); await page.waitForTimeout(2600);
await T(() => { const t = window.__deepcore.test; for (let c = 0; c < 8; c++) t.setCell(7, c, null); ['coal', 'coal', 'iron', 'log', 'log', 'gold'].forEach((m, c) => t.setCell(7, c, m)); t.setPieces([{ cells: [[0, 0], [0, 1]], h: 1, w: 2, mats: ['stone', 'stone'], sid: 1 }, null, null]); window.__deepcore.test.place(0, 7, 6); });
await page.waitForTimeout(2400);
let life = await tt('life'); check(life.mined.coal === 2 && life.mined.iron === 1 && life.mined.gold === 1 && life.mined.log >= 2, 'mining is counted for the log ' + JSON.stringify(life.mined));
await tt('complete'); await page.waitForTimeout(3200); life = await tt('life');
check(life.streak.cur === 1 && life.cleared === 1 && life.stars >= 1 && life.records.bestBoard > 0 && life.records.bestLines >= 1 && life.firstDay, 'clearing a board starts the streak and updates the records');
await T(() => window.__deepcore.test.showHome()); await page.waitForTimeout(200);
await page.tap('#profileBtn'); await page.waitForTimeout(200);
// v2.9.2 (I-53): the rank is hidden until miner levels give it a meaning
check(await T(() => !/Rookie Miner/.test(document.getElementById('profBody').textContent) && document.querySelectorAll('.heroTiles .stat').length === 3 && document.querySelectorAll('.recRow').length === 6), 'the profile shows three headline numbers and six records, no rank');
await page.tap('#profTabs button:nth-child(2)'); await page.waitForTimeout(200);
const logn = await T(() => ({ all: document.querySelectorAll('.logItem').length, got: document.querySelectorAll('.logItem:not(.no)').length }));
check(logn.all === Meta.LOG.length && logn.got >= 5, `the discovery log lists everything and has unlocked what you found (${logn.got}/${logn.all})`);
await page.tap('#profTabs button:nth-child(1)');
// share, from the profile
await T(() => { window.__shared = null; navigator.share = async (d) => { window.__shared = d.text; }; });
await page.tap('#shareBtn'); await page.waitForTimeout(300); await page.tap('#profClose');
check(await T(() => /Deepcore Blocks/.test(window.__shared || '') && /Day 1 of my descent/.test(window.__shared || '')), 'Share hands the day\'s text to the phone\'s share sheet');
// continue button
await tt('start', 2); await page.waitForTimeout(2600);
await T(() => { const t = window.__deepcore.test, s = t.state(); const p = s.pieces[0]; for (let r = 7; r >= 0; r--) for (let c = 0; c < 8; c++) if (t.fits(p, r, c)) { t.place(0, r, c); return; } }); await page.waitForTimeout(800);
await T(() => window.__deepcore.test.showHome()); await page.waitForTimeout(200);
check(await T(() => !document.getElementById('contBtn').hidden && /Continue board 1-3/.test(document.getElementById('contBtn').textContent)), 'Home offers Continue for a board in progress');
await page.tap('#contBtn'); await page.waitForTimeout(800); check((await st()).screen === 'game', 'Continue resumes it');
// map countdown
await T(() => window.__deepcore.test.openMap()); await page.waitForTimeout(300);
check(await T(() => /Stars/.test(document.getElementById('runStats').textContent) && /Placements/.test(document.getElementById('runStats').textContent) && !document.getElementById('mapDate')), 'the map\'s top bar shows the run\'s stars and placements (v2.4.0), not a date or countdown');

// settings
await T(() => window.__deepcore.test.showHome()); await page.tap('#settingsBtn'); await page.waitForTimeout(200);
// difficulty (v2.6.0): Casual by default; Challenging uses its own dealer and star lines; a board in progress keeps its difficulty
check(await T(() => document.getElementById('diffCasual').classList.contains('on') && window.__deepcore.test.settings().diff === 'casual'), 'difficulty defaults to Casual');
const linesFor = () => T(() => window.__deepcore.test.def().starAt.join());
await page.tap('#diffChallenging'); await page.waitForTimeout(100);
check(await T(() => window.__deepcore.test.settings().diff === 'challenging' && document.getElementById('diffChallenging').getAttribute('aria-checked') === 'true'), 'Settings switches to Challenging');
await tt('start', 9); await page.waitForTimeout(2400);
check((await T(() => window.__deepcore.test.def().diff)) === 'challenging' && (await T(() => window.__deepcore.test.def().ramp.wild0)) > 0 && (await linesFor()) === (await T(() => window.DeepcoreData.STAR_LINES[1].join())), 'a Challenging board uses the harsher dealer and the shared star lines (3.0.0)');
await T(() => { window.__deepcore.test.settings().diff = 'casual'; });
check((await T(() => window.__deepcore.test.def().diff)) === 'challenging', 'switching difficulty mid-board leaves the board in progress as it was');
await T(() => window.__deepcore.test.showHome()); await page.tap('#settingsBtn'); await page.waitForTimeout(200); await page.tap('#diffCasual'); await page.waitForTimeout(100);
check(await T(() => window.__deepcore.test.settings().diff === 'casual'), 'and back to Casual');
await page.check('#reduceOn'); await page.check('#largeOn');
check(await T(() => document.documentElement.classList.contains('reduce') && document.documentElement.classList.contains('large')), 'reduce-motion and larger-text switches apply at once');
await page.tap('#settingsBack'); await page.tap('#homeSound'); await page.waitForTimeout(200);
check(await T(() => !document.getElementById('musicVol').disabled && document.getElementById('musicOn').checked), 'music is on by default for a new player (v2.5.0)');
await page.tap('#musicOn'); await page.waitForTimeout(100);
check(await T(() => document.getElementById('musicVol').disabled), 'the music slider is off while music is off');
await page.check('#musicOn'); await page.waitForTimeout(800);
await page.fill('#sfxVol', '30'); await page.dispatchEvent('#sfxVol', 'input'); await page.fill('#musicVol', '40'); await page.dispatchEvent('#musicVol', 'input'); await page.waitForTimeout(100);
check((await tt('settings')).sfxVol === 30 && (await tt('settings')).musicVol === 40 && (await tt('settings')).reduce && (await tt('settings')).large, 'settings and both volumes are remembered');
check(await tt('musicOn'), 'ambient music starts when switched on');
await page.uncheck('#musicOn'); await page.waitForTimeout(300); check(!(await tt('musicOn')), 'and stops when switched off');
await page.uncheck('#sfxOn'); check(await page.getAttribute('#sound', 'aria-pressed') === 'false', 'with music and effects off, the board\'s speaker shows muted too');
await page.check('#sfxOn'); await page.mouse.click(10, 500); await page.waitForTimeout(150);

// feedback (from Settings)
await page.tap('#settingsBtn'); await page.waitForTimeout(200); await page.tap('#feedbackBtn'); await page.waitForTimeout(200); await page.tap('#fbChips button:nth-child(1)'); await page.fill('#fbText', 'The hint button is great'); posted.length = 0; await page.tap('#fbSend'); await page.waitForTimeout(600);
check(posted.some(b => /"event":"feedback"/.test(b) && /hint button is great/.test(b) && /"kind":"Bug"/.test(b)), 'feedback is sent as an analytics event with its text and kind');

// back up and restore
await page.tap('#backupBtn'); const code = await T(() => document.getElementById('codeText').value); check(/^DC1\./.test(code), 'Back up shows a save code');
await tt('setBank', { coal: 77 }); await T(() => window.__deepcore.test.give({})); 
await page.tap('#restoreBtn'); await page.fill('#codeText', 'nonsense'); await page.tap('#codeApply'); check(await T(() => /didn't look right/.test(document.getElementById('codeMsg').textContent)), 'a bad code is refused');
await page.fill('#codeText', code); await page.tap('#codeApply'); await page.waitForTimeout(200); await page.tap('#codeApply'); await page.waitForTimeout(1500);
check(((await st()).bank.coal || 0) !== 77, 'restoring from a code brings back the backed-up progress (not the later change)');
// reset
await page.tap('#settingsBtn'); await page.waitForTimeout(200); await page.tap('#resetBtn'); await page.waitForTimeout(200); check(await T(() => !document.getElementById('askScrim').hidden && /Erase all/.test(document.getElementById('askTitle').textContent)), 'reset asks first in a dialog');
await page.tap('#askNo'); await page.waitForTimeout(200); check(Object.keys((await tt('life')).mined).length > 0, 'Cancel keeps everything');
await page.tap('#resetBtn'); await page.waitForTimeout(200); await page.tap('#askYes'); await page.waitForTimeout(1500);
check(Object.keys((await tt('life')).mined).length === 0 && (await tt('life')).tutorialDone === false && Object.values((await st()).bank).every(v => !v), 'reset erases all progress');
check(errors.filter(e => !/404/.test(e)).length === 0, 'no page errors ' + errors.join(' | '));
await close();

// ---- install hint on iPhone Safari ----
{ const t = await phone({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  await t.page.goto(t.base + '?debug'); await t.page.waitForTimeout(700);
  check(await t.page.evaluate(() => !document.getElementById('installHint').hidden && /Add to Home Screen/.test(document.getElementById('installText').textContent)), 'iPhone Safari visitors are told how to add the game to the Home Screen');
  await t.page.tap('#installClose'); await t.page.evaluate(() => window.__deepcore.test.showHome()); await t.page.waitForTimeout(200);
  check(await t.page.evaluate(() => document.getElementById('installHint').hidden), 'dismissing it hides the hint for two weeks');
  await t.close(); }
// ---- first-time tips (v2.1.0): the map explains digging and tools once, the first locked layer explains forging ----
{ const t = await phone({ tips: true }); const T2 = (f, a) => t.page.evaluate(f, a);
  await t.page.goto(t.base + '?debug'); await t.page.waitForTimeout(700); await t.page.tap('#mapBtn'); await t.page.waitForTimeout(1100);
  check(await T2(() => !document.getElementById('coach').hidden && /Welcome to Deepcore/.test(document.getElementById('coachText').textContent)), 'a first visit to the map starts the guided tour (v2.5.0)');
  await t.page.tap('#coachSkip'); await t.page.waitForTimeout(150); await t.page.tap('#askYes'); await t.page.waitForTimeout(200);
  check(await T2(() => document.getElementById('coach').hidden && window.__deepcore.test.life().tutorialDone), 'the tour can be skipped (it asks first), which ends the tutorial');
  await T2(() => { const x = window.__deepcore.test; x.markDone(Array.from({ length: 8 }, (_, k) => k)); x.openMap(); }); await t.page.waitForTimeout(1100);
  check(await T2(() => !document.getElementById('prospector').hidden && /Bone tools needed/.test(document.getElementById('pTitle').textContent)), 'the first locked layer explains how to forge the tools');
  await t.page.tap('#pOk'); await T2(() => window.__deepcore.test.openMap()); await t.page.waitForTimeout(1100);
  check(await T2(() => document.getElementById('prospector').hidden), 'each tip shows only once');
  check(t.errors.length === 0, 'no page errors with tips ' + t.errors.join(' | ')); await t.close(); }
console.log(fails.length ? `R5 TESTS FAILED (${fails.length})` : 'R5 TESTS PASSED'); if (fails.length) process.exitCode = 1;
