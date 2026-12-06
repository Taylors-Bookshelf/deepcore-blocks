// I-57 (Taylor's rule, Dec 5): All Clears reward planning, never chance. All Clears per board, per layer, for a careless player (the mid bot)
// and a planner (--plan: keeps the blocks in few lines and looks up to four placements ahead, tray plus NEXT). Target: the planner a couple
// a board early on, once or twice from Slate down; the careless player almost never. Usage: node tools/experiments/allclear.mjs [--runs 40]
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { D, cfg, LEAVE, runBoard, args } from '../simlib.mjs';
if (args.part) {
  const [diff, zs, rs] = process.argv.slice(process.argv.indexOf('--part') + 1), zi = +zs, runs = +rs; cfg.bot = 'mid'; cfg.diff = diff; LEAVE.at = 3; LEAVE.after = 9999;
  let ac = 0; for (let k = 0; k < runs; k++) ac += runBoard(zi, k % D.ZONES[zi].boards, 9001 + zi * 313 + k * 71).allClears;
  process.stdout.write(JSON.stringify({ diff: args.plan ? 'planner' : 'careless', zi, per: ac / runs }) + '\n');
} else {
  const RUNS = +(args.runs || 40), layers = D.ZONES.map((z, i) => i).filter(i => !D.ZONES[i].core), jobs = ['careless', 'planner'].flatMap(diff => layers.map(zi => ({ diff, zi })));
  const run = j => new Promise((res, rej) => { let out = ''; const p = spawn(process.execPath, [new URL(import.meta.url).pathname, '--part', 'casual', String(j.zi), String(RUNS), ...(j.diff === 'planner' ? ['--plan'] : [])]);
    p.stdout.on('data', d => out += d); p.on('close', code => code === 0 ? res(JSON.parse(out.trim().split('\n').pop())) : rej(new Error(j.diff + j.zi))); });
  const queue = [...jobs].sort((a, b) => b.zi - a.zi), R = []; const NP = Math.max(2, cpus().length - 1);
  await Promise.all(Array.from({ length: Math.min(NP, queue.length) }, async () => { while (queue.length) R.push(await run(queue.shift())); }));
  for (const diff of ['careless', 'planner']) console.log(diff.padEnd(12), layers.map(zi => { const p = R.find(r => r.diff === diff && r.zi === zi).per; return `${D.ZONES[zi].name.replace('The ', '').slice(0, 9)} ${p.toFixed(2)}/board`; }).join(' | '));
}
