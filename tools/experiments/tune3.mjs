// 3.0.0 tuning (I-56, Game Design topics 4 and 6): sets the star lines from the typical player (the "mid" bot) on the real dealer.
// Each board is played until it caves in (the bot never leaves), recording points and ore mined after every placement. Then:
//   1-star line: the points a typical player reaches before caving in on the target share of boards (Casual 92% in the Forest down to
//                55% in the Crust); Challenging shares the lines, and its rate (target 70% down to 30%) is reported to tune its dealer.
//   3-star line: the points at which a board has mined 1.5x what it had at the 1-star line (the median over boards that get there).
// Usage: node tools/experiments/tune3.mjs [--runs 60]     (one process per layer and difficulty, side by side)
//        node tools/experiments/tune3.mjs --part casual 3 60   (one slice; prints JSON)
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { D, cfg, LEAVE, runBoard, args } from '../simlib.mjs';
const T1C = [.92, .86, .79, .73, .67, .61, .55], T1H = [.70, .63, .57, .50, .43, .37, .30];
if (args.part) {
  const [diff, zs, rs] = process.argv.slice(process.argv.indexOf('--part') + 1); const zi = +zs, runs = +rs;
  cfg.bot = process.env.BOT || 'mid'; cfg.diff = diff; LEAVE.at = 99; LEAVE.after = 9999;   // BOT=planner: a strong player
  if (process.env.EASE) D.DIFFS.challenging.ease = process.env.EASE.split(',').map(Number);   // try another easing: EASE=0,0,.1,...
  if (process.env.LINES) D.STAR_LINES.splice(0, 7, ...JSON.parse(process.env.LINES));
  const boards = [];
  for (let k = 0; k < runs; k++) { const j = k % D.ZONES[zi].boards; cfg.trace = []; const r = runBoard(zi, j, 4242 + zi * 10007 + k * 131); boards.push({ max: r.score, tr: cfg.trace }); }
  process.stdout.write(JSON.stringify({ diff, zi, boards }) + '\n');   // no process.exit: it can cut a long write to a pipe short
} else {
const RUNS = +(args.runs || 60), layers = D.ZONES.map((z, i) => i).filter(i => !D.ZONES[i].core);
const jobs = ['casual', 'challenging'].flatMap(diff => layers.map(zi => ({ diff, zi })));
const run = j => new Promise((res, rej) => { let out = ''; const p = spawn(process.execPath, [new URL(import.meta.url).pathname, '--part', j.diff, String(j.zi), String(RUNS)]);
  p.stdout.on('data', d => out += d); p.on('close', code => code === 0 ? res(JSON.parse(out.trim().split('\n').pop())) : rej(new Error(j.diff + ' ' + j.zi))); });
const queue = [...jobs].sort((a, b) => b.zi - a.zi), R = []; const NP = Math.max(2, cpus().length - 1);
await Promise.all(Array.from({ length: Math.min(NP, queue.length) }, async () => { while (queue.length) R.push(await run(queue.shift())); }));
const get = (diff, zi) => R.find(r => r.diff === diff && r.zi === zi).boards;
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * s.length)))]; };
const r50 = v => Math.round(v / 50) * 50, med = a => q(a, .5);
const lines = [];
for (const zi of layers) {
  const B = get('casual', zi), L1 = r50(q(B.map(b => b.max), 1 - T1C[zi]));
  // ore mined grows about linearly with points: fit ore = k*points + b over every placement of every board, then find the points
  // where a board has mined 1.5x what it had at the 1-star line (few boards last long enough to measure it one by one)
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; for (const b of B) for (const [s, o] of b.tr) { n++; sx += s; sy += o; sxx += s * s; sxy += s * o; }
  const k = (n * sxy - sx * sy) / (n * sxx - sx * sx), b0 = (sy - k * sx) / n, ore1 = k * L1 + b0;
  const L3 = r50(Math.max(L1 + 600, (1.5 * ore1 - b0) / k)), L2 = r50((L1 + L3) / 2), s3 = [];
  const H = get('challenging', zi), rateH = H.filter(b => b.max >= L1).length / H.length, rateC = B.filter(b => b.max >= L1).length / B.length;
  const r3C = B.filter(b => b.max >= L3).length / B.length;
  lines.push([L1, L2, L3]);
  const cur = D.STAR_LINES[zi], reach = (bs, v) => Math.round(100 * bs.filter(b => b.max >= v).length / bs.length);
  console.log(`   data.js lines ${cur.join('/')}: casual reaches ${cur.map(v => reach(B, v) + '%').join(' / ')}, challenging ${cur.map(v => reach(H, v) + '%').join(' / ')}`);
  console.log(`${D.ZONES[zi].name.padEnd(16)} lines ${[L1, L2, L3].join('/').padEnd(16)} casual 1★ ${(rateC * 100).toFixed(0)}% (target ${T1C[zi] * 100}%)  3★ ${(r3C * 100).toFixed(0)}%   challenging 1★ ${(rateH * 100).toFixed(0)}% (target ${(T1H[zi] * 100).toFixed(0)}%)   ore at 1★ ${ore1.toFixed(1)}, at 3★ ${(k * L3 + b0).toFixed(1)}`);
}
console.log('STAR_LINES=' + JSON.stringify([...lines, []]));
}
