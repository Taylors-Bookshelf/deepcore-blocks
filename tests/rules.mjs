// Rules and dealer tests (no browser): piece variety and symmetry, Potion of Luck effect, recipes and economy tables.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../src/data.js'), C = require('../src/core.js');
const { prefill, bitsOf } = await import('../tools/simlib.mjs');
let fails = 0; const check = (c, m) => { if (!c) { fails++; console.error('FAIL:', m); } else console.log('ok  :', m); };

// ---- shapes ----
const strs = C.SHAPE_STRS;
check(strs.includes('#../.#./..#') && strs.includes('..#/.#./#..'), 'both 3-block diagonals exist');
check(strs.includes('#./.#') && strs.includes('.#/#.'), 'both 2-block diagonals exist');
check(C.SHAPES.every(s => C.FAMSIZE[s.fam] >= 1), 'every shape belongs to a family');

// ---- dealing from many different boards ----
const rnd = D.rng(4242);
const boards = []; for (let i = 0; i < 40; i++) { const zi = i % 5; const def = D.boardParams(zi, i % 4, 1); const g = prefill(def, rnd); boards.push({ def, bits: bitsOf(g) }); }
const counts = {}, famCount = {}; let pieces = 0, lShare = 0; const N = 2400;
for (let k = 0; k < N; k++) { const b = boards[k % boards.length]; const set = C.chooseSet(b.bits[0], b.bits[1], b.def.d, { rnd });
  set.forEach(s => { counts[s.id] = (counts[s.id] || 0) + 1; famCount[s.fam] = (famCount[s.fam] || 0) + 1; pieces++; if (['#../#../###','..#/..#/###','###/#../#..','###/..#/..#'].includes(strs[s.id])) lShare++; }); }
// mirror/rotation variants of the same piece should appear about equally often
let worst = 0, worstName = '';
for (const fam of Object.keys(C.FAMSIZE)) { const members = C.SHAPES.filter(s => s.fam === fam); if (members.length < 2) continue;
  const cs = members.map(s => counts[s.id] || 0); const tot = cs.reduce((a, b) => a + b, 0); if (tot < 60) continue;
  const ratio = Math.max(...cs) / Math.max(1, Math.min(...cs)); if (ratio > worst) { worst = ratio; worstName = members.map(m => strs[m.id]).join(' '); } }
check(worst < 1.9, `orientation variants are balanced (worst max/min ratio ${worst.toFixed(2)} for ${worstName})`);
const diagTotal = (counts[strs.indexOf('#./.#')] || 0) + (counts[strs.indexOf('.#/#.')] || 0), diag3 = (counts[strs.indexOf('#../.#./..#')] || 0) + (counts[strs.indexOf('..#/.#./#..')] || 0);
const dr = (a, b) => Math.max(a, b) / Math.max(1, Math.min(a, b));
check(dr(counts[strs.indexOf('#./.#')] || 0, counts[strs.indexOf('.#/#.')] || 0) < 1.8, '2-block diagonals appear on both diagonals about equally');
check(dr(counts[strs.indexOf('#../.#./..#')] || 0, counts[strs.indexOf('..#/.#./#..')] || 0) < 1.8, '3-block diagonals appear on both diagonals about equally');
check(diagTotal > 0 && diag3 > 0, `diagonals are dealt (${diagTotal} two-block, ${diag3} three-block of ${pieces} pieces)`);
check(lShare / pieces < 0.1, `big 3x3 L pieces are not over-represented (${(100 * lShare / pieces).toFixed(1)}% of pieces)`);
const noDupFam = (() => { let dup = 0, sets = 0; for (let k = 0; k < 300; k++) { const b = boards[k % boards.length]; const set = C.chooseSet(b.bits[0], b.bits[1], b.def.d, { rnd }); sets++; if (new Set(set.map(s => s.fam)).size < 3) dup++; } return dup / sets; })();
check(noDupFam < 0.2, `three pieces of one set are rarely the same family (${(100 * noDupFam).toFixed(0)}% of sets repeat a family)`);

// ---- every dealt set is solvable (a cave-in is always the player's fault) ----
let unsolvable = 0; for (let k = 0; k < 200; k++) { const b = boards[k % boards.length]; const set = C.chooseSet(b.bits[0], b.bits[1], b.def.d, { rnd }); if (!C.solveCount(b.bits[0], b.bits[1], set, 1, 40000, false, false).count) unsolvable++; }
check(unsolvable === 0, `all 200 dealt sets can be placed (${unsolvable} unsolvable)`);

// ---- Potion of Luck: on a half-built board, sets lean toward clearing lines ----
const midBoards = []; for (let i = 0; i < 40; i++) { const g = Array(64).fill(null);
  for (let n = 0; n < 3; n++) { const r = Math.floor(rnd() * 8); let put = 0; for (let c = 0; c < 8 && put < 5 + (n % 2); c++) { const cc = Math.floor(rnd() * 8); if (!g[r * 8 + cc]) { g[r * 8 + cc] = 'stone'; put++; } } }
  for (let n = 0; n < 8; n++) g[Math.floor(rnd() * 64)] = 'stone';
  const [lo, hi] = bitsOf(g); if (!C.hasLockedHole(lo, hi)) midBoards.push({ def: { ...D.boardParams(4, 1, 1), d: .85 }, bits: [lo, hi] }); }
const quality = (b, set) => { const r = C.solveCount(b.bits[0], b.bits[1], set, 60, 12000, false, false); return r.maxLines + (r.allClear ? 3 : 0); };
let normal = 0, lucky = 0; const M = 240;
for (let k = 0; k < M; k++) { const b = midBoards[k % midBoards.length]; normal += quality(b, C.chooseSet(b.bits[0], b.bits[1], b.def.d, { rnd })); lucky += quality(b, C.chooseSet(b.bits[0], b.bits[1], b.def.d, { rnd, luck: 1 })); }
check(lucky >= normal * 1.1, `Potion of Luck sets offer bigger clears (average ${(lucky / M).toFixed(2)} vs ${(normal / M).toFixed(2)} without)`);

// ---- recipes and economy tables ----
const rc = Object.fromEntries(D.RECIPES.map(r => [r.m, r.cost]));
check(rc.rescue.bone === 6 && rc.rescue.copper === 5 && Object.keys(rc.rescue).length === 2, 'Potion of Protection costs 6 bone + 5 copper (3.0.0, the Resources tab)');
check(rc.luck && rc.luck.bone === 6 && rc.luck.iron === 3 && rc.luck.gold === 2 && rc.luck.ruby === 2 && rc.sight && rc.gravity && rc.gravity.prismore && rc.extractor, 'Potion of Fortune costs 6 bone, 3 iron, 2 gold, 2 ruby; Sight, Gravity (with prism ore) and the Matter Extractor are craftable (3.0.0)');
check(D.ZONES.every((z, i) => i <= 1 || !z.ores.includes('bone')) && D.ZONES[1].ores.includes('bone'), 'bone is mined in the Forest and Limestone only (3.0.0); deeper it comes from Fossils');
{ const n = new Set(); for (let k = 0; k < 400; k++) { const h = D.specialHaul('fossil', 3); if (h.k !== 'bone' || h.pts !== 0) n.add('bad'); n.add(h.n); } check(!n.has('bad') && [6, 7, 8, 9, 10].every(v => n.has(v)) && n.size === 5, `a Fossil gives 6 to 10 bone and no points at any depth (3.0.0) (${[...n].sort()})`); }
check(!D.RECIPES.some(r => r.cost.lapis || r.cost.quartz) && !D.ORES.lapis && !D.ORES.quartz, 'lapis and quartz are gone');
check(D.STASH_KEYS[0] === 'wood', 'wood is a stash resource');
check(Object.keys(D.SPECIAL_MIX).join() === 'fossil,treasure', 'the random specials are Fossil and Buried Treasure (the Geode is gone)');
{ const per = (t, k) => D.SPECIAL_RATE[t] * D.SPECIAL_MIX[k] / Object.values(D.SPECIAL_MIX).reduce((a, b) => a + b, 0);
  check([['Medium', .01], ['Hard', .02], ['Expert', .03]].every(([t, old]) => Math.abs(per(t, 'fossil') - old * .32) < 1e-9 && Math.abs(per(t, 'treasure') - old * .28) < 1e-9), 'Fossil and Buried Treasure keep their v2.0.1 per-piece rates (random specials 40% rarer overall)'); }
check(D.specialHaul('treasure', 5).pts === 0, 'random specials pay resources only, never points');
check(D.SPECIAL_RATE.Easy > 0 && D.SPECIAL_RATE.Easy < D.SPECIAL_RATE.Medium, 'random specials turn up in the Forest too, less often than below it');
{ const r = D.rng(7), ks = new Set(); for (let k = 0; k < 400; k++) ks.add(D.specialHaul('treasure', 0, r).k); check(['iron', 'gold', 'emerald', 'diamond'].every(k => ks.has(k)), 'a Forest Buried Treasure can hold iron, gold or gems, like anywhere else'); }
// ---- the rolling tray (v2.3.0): the tray plus the next piece can always all be placed, the next one after a tray piece ----
{ const r = D.rng(11); let ok = 0, n = 0, bad = 0, big = 0;
  for (let k = 0; k < 60; k++) { const zi = k % 7, def = D.boardParams(zi, k % 8); let [lo, hi] = bitsOf(prefill(def, r));
    for (let m = 0; m < 6; m++) { lo = (lo | (C.SHAPES[2].pl[Math.floor(r() * C.SHAPES[2].pl.length)].lo)) >>> 0; }   // crowd it a little
    if (C.hasLockedHole(lo, hi)) continue;
    const tray = C.chooseTray(lo, hi, 3, def.d, { rnd: r }); if (C.solveCount(lo, hi, tray, 1, 50000, false, false).count === 0) continue;
    const next = C.chooseNext(lo, hi, tray, def.d, { rnd: r }); n++;
    if (C.solveCount(lo, hi, [...tray, next], 1, 200000, false, false, 3).count > 0) ok++; else bad++; }
  check(n >= 40 && bad === 0, `a solvable tray plus its next piece can always be placed, next piece not first (${ok}/${n})`);
  for (let k = 0; k < 20; k++) { const s = C.chooseNext(0, 0, [C.SHAPES[0]], .3, { rnd: r, big: true }); if (C.BIG_IDS.some(o => o.includes(s.id))) big++; }
  check(big >= 18, `after an All Clear the next pieces are the big ones (${big}/20)`);
  check(C.solveCount(0, 0, [C.SHAPES[C.SHAPE_STRS.indexOf('###/###/###')], C.SHAPES[0]], 5, 1e5, false, false, 0).count > 0 && C.solveCount(0xFFFFFFFF >>> 0, 0x00FFFFFF, [C.SHAPES[0], C.SHAPES[0]], 1, 1e5, false, false, 1).count >= 0, 'solveCount takes a piece that may not go first'); }
// endless boards (v2.4.0): the promise holds through the grace; after it the dealer sometimes deals an awkward piece that still fits
{ const r = D.rng(21), def = D.boardParams(3, 2);
  const g = Math.round(def.grace * C.RAMP.graceMul);
  check(C.wildOf(0, def.grace) === C.RAMP.wild0 && C.wildOf(g, def.grace) === C.RAMP.wild0 && C.rampD(def.d, g, def.grace) === def.d, `during the grace (${g} placements in Granite Halls) only the base share of pieces is unpromised (${C.RAMP.wild0})`);
  check(C.wildOf(g + 5, def.grace) > C.RAMP.wild0 && C.wildOf(def.grace + 500, def.grace) === C.RAMP.wildMax && C.rampD(def.d, def.grace + 500, def.grace) <= C.RAMP.max, 'after it the awkward-piece chance and the difficulty climb, up to their caps');
  let fit = 0, n = 0, awkward = 0;
  for (let k = 0; k < 80; k++) { let [lo, hi] = bitsOf(prefill(def, r)); for (let m = 0; m < 10; m++) lo = (lo | (C.SHAPES[3].pl[Math.floor(r() * C.SHAPES[3].pl.length)].lo)) >>> 0;
    const held = C.chooseTray(lo, hi, 3, def.d, { rnd: r }), s = C.chooseNext(lo, hi, held, .9, { rnd: r, wild: 1 }); n++;
    if (s.pl.some(p => !(lo & p.lo) && !(hi & p.hi))) fit++;
    const room = q => q.pl.filter(p => !(lo & p.lo) && !(hi & p.hi)).length, fitting = C.SHAPES.filter(q => q.n >= 3 && room(q) > 0).map(room).sort((a, b) => a - b);
    if (room(s) <= fitting[Math.min(fitting.length - 1, C.RAMP.awk - 1)]) awkward++; }
  check(fit === n && awkward === n, `a late "wild" piece always fits somewhere and is one of the most awkward shapes (${fit}/${n} fit, ${awkward}/${n} awkward)`); }
console.log(fails ? `RULES TESTS FAILED (${fails})` : 'RULES TESTS PASSED'); if (fails) process.exitCode = 1;
