// Game-flow tests on a phone-sized browser: the unbanked "hand", losing it on a cave-in, banking it on a clear, wood, and the Potion of Luck.
import { phone, makeChecker } from './helpers.mjs';
const { check, fails } = makeChecker();
const { page, base, errors, close } = await phone();
await page.goto(base + '?debug'); await page.waitForTimeout(500);
const T = fn => page.evaluate(fn);
const st = () => T(() => { const s = window.__deepcore.test.state(); return { hand: s.hand, bank: s.bank, luck: s.luck, luckLive: s.luckLive, crafted: s.crafted, over: s.over, screen: s.screen, busy: s.busy, score: s.score }; });
const board = async idx => { await page.evaluate(i => window.__deepcore.test.start(i), idx); await page.waitForTimeout(2600); };
const rowSetup = (mats, bar) => page.evaluate(([mats, bar]) => { const t = window.__deepcore.test; for (let c = 0; c < 8; c++) t.setCell(7, c, null); mats.forEach((m, c) => { if (m) t.setCell(7, c, m); });
  t.setPieces([{ cells: [[0, 0], [0, 1]], h: 1, w: 2, mats: ['stone', 'stone'], sid: 1 }, null, null]); window.__deepcore.test.place(0, 7, mats.length); }, [mats, bar]);

// ---- mining goes to the hand, not the stash ----
await board(4);
await T(() => window.__deepcore.test.give({ coal: 3 }));
await rowSetup(['coal', 'coal', 'iron', 'copper', 'log', 'log']); await page.waitForTimeout(2500);
let s = await st();
check(s.hand.coal === 2 && s.hand.iron === 1 && s.hand.copper === 1 && s.hand.wood === 2, `mined ore and wood land in the hand (${JSON.stringify(s.hand)})`);
check(s.bank.coal === 3 && !s.bank.iron && !s.bank.wood, 'the stash did not change yet');
const shown = await T(() => [...document.querySelectorAll('.si')].map(e => e.dataset.k + ':' + e.querySelector('.n').textContent + e.querySelector('.pl').textContent).join(' '));
check(/coal:3\+2/.test(shown) && /wood:0\+2/.test(shown), `stash shows banked count and +haul (${shown})`);

// ---- a cave-in: the Lucky Dodge (once per board) trades half the haul for another go; the next cave-in spills it ----
await T(() => { const t = window.__deepcore.test; t.setPieces([{ cells: [[0, 0]], h: 1, w: 1, mats: ['stone'], sid: 0 }, null, null]); t.place(0, 0, 0); }); await page.waitForTimeout(600);
await T(() => window.__deepcore.test.gameOver()); await page.waitForTimeout(900);
s = await st();
check(await T(() => !document.getElementById('dodge').hidden) && Object.values(s.hand).reduce((a, b) => a + b, 0) === 6, `the cave-in offers a Lucky Dodge and holds the haul until you choose (${JSON.stringify(s.hand)})`);
await page.click('#dodge'); await page.waitForTimeout(2000);
s = await st();
check(!s.over && Object.values(s.hand).reduce((a, b) => a + b, 0) === 4 && s.hand.coal === 1 && s.hand.wood === 1, `the Lucky Dodge keeps you mining for half the haul (${JSON.stringify(s.hand)})`);
await T(() => window.__deepcore.test.gameOver()); await page.waitForTimeout(900);
s = await st();
check(await T(() => document.getElementById('dodge').hidden), 'no second Lucky Dodge on the same board');
check(Object.values(s.hand).every(v => !v), 'cave-in empties the hand');
check(s.bank.coal === 3 && !s.bank.iron, 'cave-in leaves the banked stash alone');
check(await T(() => window.DCA.buffer.some(e => e.event === 'board_fail' && e.properties.hand >= 4) && window.DCA.buffer.some(e => e.event === 'lucky_dodge')), 'analytics recorded the cave-ins and the dodge');
check(await T(() => !document.getElementById('over').hidden), 'cave-in screen is shown');
await page.waitForTimeout(1500);

// ---- restarting the board starts from an empty hand; clearing banks it ----
await board(4); s = await st(); check(Object.values(s.hand).every(v => !v), 'a restarted board starts with an empty hand');
await T(() => window.__deepcore.test.giveHand({ coal: 5, iron: 2 })); await T(() => window.__deepcore.test.complete()); await page.waitForTimeout(2300);
s = await st(); check(s.bank.coal === 8 && s.bank.iron === 2 && Object.values(s.hand).every(v => !v), `clearing the board banks the hand (${JSON.stringify(s.bank)})`);
check(s.screen === 'map', 'clearing returns to the map');

// ---- Potion of Fortune (the Potion of Luck until 3.0.0; id luck): brewed in Craft on the map, carried on the belt ----
await T(() => { const t = window.__deepcore.test; t.give({ ruby: 4, bone: 12, iron: 6, gold: 4 }); t.workshop('table'); t.openMap(); }); await page.waitForTimeout(1200);
await page.click('#mapCraft'); await page.waitForTimeout(300); await page.click('#craftBody .csec[data-sec="potion"]'); await page.waitForTimeout(200);
const names = await page.$$eval('#craftBody .ci', e => e.map(x => x.dataset.id)); check(names.slice(-4).join() === 'rescue,luck,sight,gravity', 'Craft lists the four potions in their section once the brewing table is built (3.0.0): ' + names);
await page.click('#craftBody .ci[data-id="luck"]'); await page.waitForTimeout(150); await page.click('#askYes'); await page.waitForTimeout(150);
s = await st(); check(s.crafted.luck === 1 && s.bank.ruby === 2 && s.bank.bone === 6 && s.bank.iron === 3 && s.bank.gold === 2, 'Potion of Fortune brewed for 6 bone, 3 iron, 2 gold, 2 ruby');
check(await T(() => document.querySelectorAll('#mapBeltSlots .tool.potion').length) === 1, 'the Potion of Fortune sits on the belt, shown on the map');
await page.click('#craftClose'); await board(4);
await page.tap('.tool[data-m="luck"]'); await page.waitForTimeout(1400);
s = await st(); check(s.luck === 15, "drinking starts 15 lucky placements");
check(await T(() => !document.getElementById('luckBadge').hidden && document.querySelectorAll('#luckBadge .pips i.on').length === 5), "luck badge shows 5 lit pips");
await T(() => window.__deepcore.test.tickPotions(1)); s = await st(); check(s.luck === 14 && s.luckLive, 'each placement uses one lucky placement');
await T(() => window.__deepcore.test.tickPotions(13)); s = await st(); check(s.luck === 1 && s.luckLive, 'one lucky placement left');
check(await T(() => document.getElementById('luckTxt').textContent) === "Last fortunate placement", "badge says it is the last fortunate placement");
await T(() => window.__deepcore.test.tickPotions(1)); s = await st(); check(!s.luckLive && await T(() => document.getElementById('luckBadge').hidden), 'luck expires with a clear indicator going away');

// ---- real counts, one resource order everywhere (v2.6.1) ----
await T(() => { const t = window.__deepcore.test; t.setBank({ coal: 1234, iron: 512, copper: 99 }); });
check(await T(() => document.querySelector('.si[data-k="coal"] .n').textContent === '1234' && document.querySelector('.si[data-k="iron"] .n').textContent === '512'), 'the stash shows real counts, no 99+ or 999+ cap');
await board(9); await T(() => { const t = window.__deepcore.test; t.giveHand({ iron: 2, coal: 3, copper: 1 }); t.setScore(t.def().starAt[0]); t.leave(); }); await page.waitForTimeout(1300);
check(await T(() => [...document.querySelectorAll('.shHaul span')].map(e => e.title).join() === 'Coal,Copper,Iron'), 'the results card lists the haul in the stash strip\'s order');
check(errors.length === 0, 'no page errors ' + errors.join(' | '));
await close();
console.log(fails.length ? `FLOW TESTS FAILED (${fails.length})` : 'FLOW TESTS PASSED'); if (fails.length) process.exitCode = 1;
