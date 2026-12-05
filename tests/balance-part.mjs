// One slice of the balance test (tests/balance.mjs runs these side by side, I-38): prints one JSON line.
// Usage: DIFF=casual|challenging node tests/balance-part.mjs tries <layer> | haul <layer>
import { runBoard, cfg, D } from '../tools/simlib.mjs';
cfg.bot = 'mid'; const RUNS = 24;
const [what, zs] = process.argv.slice(2), zi = +zs;
const picks = zi => { const n = D.ZONES[zi].boards; return [...new Set([0, Math.floor(n / 3), Math.floor(2 * n / 3), n - 1])]; };
if (what === 'tries') {   // average tries per board for the typical player
  // 3.0.0: every board of the layer equally (the star lines are set that way, tools/experiments/tune3.mjs), 16 tries each
  let wins = 0, total = 0; const n = D.ZONES[zi].boards; for (let k = 0; k < n * 16; k++) { total++; if (runBoard(zi, k % n, 777 + zi * 1000 + k * 101).win) wins++; }
  console.log(JSON.stringify({ what, zi, tries: total / Math.max(1, wins) }));
} else {   // what a layer's 8 boards haul, each retried until won (up to 8 tries), over 12 passes
  const got = {}; let runs = 0;
  for (let k = 0; k < 12; k++) { runs++; for (let j = 0; j < D.ZONES[zi].boards; j++) { let r, t = 0; do { r = runBoard(zi, j, 5000 + zi * 777 + k * 31 + j + t * 997); t++; } while (!r.win && t < 8); Object.entries(r.got).forEach(([m, v]) => got[m] = (got[m] || 0) + v); } }
  console.log(JSON.stringify({ what, zi, got, runs }));
}
