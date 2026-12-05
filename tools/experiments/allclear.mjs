// 3.0.0 (I-57): how often All Clears come within reach, per layer and difficulty, for a player who watches NEXT (simlib --acbot):
// All Clears per board for a bot that pushes for three stars. Target (Game Design topic 2, I-57): deep down about one every 2-3 boards on
// Casual, one every 5-10 on Challenging. Usage: node tools/experiments/allclear.mjs [--runs 80]
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { D, cfg, LEAVE, runBoard, args } from '../simlib.mjs';
if (args.part) {
  const [diff, zs, rs] = process.argv.slice(process.argv.indexOf('--part') + 1), zi = +zs, runs = +rs; cfg.bot = 'mid'; cfg.diff = diff; LEAVE.at = 3; LEAVE.after = 9999;
  let ac = 0; for (let k = 0; k < runs; k++) ac += runBoard(zi, k % D.ZONES[zi].boards, 9001 + zi * 313 + k * 71).allClears;
  process.stdout.write(JSON.stringify({ diff, zi, per: ac / runs }) + '\n');
} else {
  const RUNS = +(args.runs || 80), layers = D.ZONES.map((z, i) => i).filter(i => !D.ZONES[i].core), jobs = ['casual', 'challenging'].flatMap(diff => layers.map(zi => ({ diff, zi })));
  const run = j => new Promise((res, rej) => { let out = ''; const p = spawn(process.execPath, [new URL(import.meta.url).pathname, '--part', j.diff, String(j.zi), String(RUNS), '--acbot']);
    p.stdout.on('data', d => out += d); p.on('close', code => code === 0 ? res(JSON.parse(out.trim().split('\n').pop())) : rej(new Error(j.diff + j.zi))); });
  const queue = [...jobs].sort((a, b) => b.zi - a.zi), R = []; const NP = Math.max(2, cpus().length - 1);
  await Promise.all(Array.from({ length: Math.min(NP, queue.length) }, async () => { while (queue.length) R.push(await run(queue.shift())); }));
  for (const diff of ['casual', 'challenging']) console.log(diff.padEnd(12), layers.map(zi => { const p = R.find(r => r.diff === diff && r.zi === zi).per; return `${D.ZONES[zi].name.replace('The ', '').slice(0, 9)} ${p ? '1 in ' + (1 / p).toFixed(1) : 'none'}`; }).join(' | '));
}
