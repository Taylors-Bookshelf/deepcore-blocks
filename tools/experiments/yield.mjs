// 3.0.0 (I-58): what a cleared board hauls, per layer, for the typical player (the "mid" bot, hauling out at the first star), against the
// per-board targets in the Resources tab (Casual; Challenging +20%). Prints the haul, the target, and an ORE_BUDGET scaled to match
// (budget x target / haul; resources found only in Fossils and Buried Treasure are not in the budget and are only reported).
// Usage: node tools/experiments/yield.mjs [--runs 120]      DIFF=challenging checks the other difficulty
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { D, cfg, runBoard, args } from '../simlib.mjs';
const TGT = [
  { wood: 15.5, bone: 2.6, coal: 2, iron: .3, gold: .1 },
  { bone: 1, coal: 6.8, copper: 4, gold: .2, ruby: 1, emerald: .1 },
  { bone: .5, coal: 6.8, copper: 4, iron: 3.6, gold: .1, ruby: 2, emerald: .5 },
  { bone: .8, coal: 6, copper: 3, iron: 3.8, gold: .7, ruby: 2.2, emerald: .8, diamond: .5 },
  { bone: .9, coal: 5.5, copper: 2, iron: 3.8, gold: .7, meteorite: 1.5, ruby: 1.8, emerald: 1, diamond: .8 },
  { bone: .4, coal: 4.2, copper: 2, iron: 2.6, gold: 1, meteorite: 2, prismore: .7, ruby: 1.5, emerald: 1, diamond: 1 },
  { bone: 1.9, coal: 4, copper: 2, iron: 2, gold: 1, meteorite: 2, prismore: .7, ruby: 1, emerald: 1, diamond: 1 },
];
if (args.part) {
  const [zs, rs] = process.argv.slice(process.argv.indexOf('--part') + 1), zi = +zs, runs = +rs; cfg.bot = 'mid';
  const got = {}; let wins = 0;
  for (let k = 0; k < runs; k++) { const r = runBoard(zi, k % D.ZONES[zi].boards, 31337 + zi * 7777 + k * 97); if (!r.win) continue; wins++; Object.entries(r.got).forEach(([m, v]) => got[m] = (got[m] || 0) + v); }
  process.stdout.write(JSON.stringify({ zi, wins, got }) + '\n');
} else {
  const RUNS = +(args.runs || 120), layers = D.ZONES.map((z, i) => i).filter(i => !D.ZONES[i].core), diff = process.env.DIFF || 'casual', mul = diff === 'challenging' ? D.DIFFS.challenging.oreMul : 1;
  const run = zi => new Promise((res, rej) => { let out = ''; const p = spawn(process.execPath, [new URL(import.meta.url).pathname, '--part', String(zi), String(RUNS)], { env: { ...process.env, DIFF: diff } });
    p.stdout.on('data', d => out += d); p.on('close', code => code === 0 ? res(JSON.parse(out.trim().split('\n').pop())) : rej(new Error('layer ' + zi))); });
  const queue = [...layers].sort((a, b) => b - a), R = []; const NP = Math.max(2, cpus().length - 1);
  await Promise.all(Array.from({ length: Math.min(NP, queue.length) }, async () => { while (queue.length) R.push(await run(queue.shift())); }));
  const budget = [];
  for (const zi of layers) {
    const { wins, got } = R.find(r => r.zi === zi), per = k => (got[k] || 0) / Math.max(1, wins), B = D.ORE_BUDGET[zi], nb = {};
    const keys = [...new Set([...Object.keys(TGT[zi]), ...Object.keys(B)])].filter(k => k !== 'dirt');
    console.log(`${D.ZONES[zi].name} (${wins} cleared): ` + keys.map(k => `${k} ${per(k).toFixed(2)}/${(TGT[zi][k] * mul || 0).toFixed(2)}`).join(', '));
    for (const [k, v] of Object.entries(B)) { const t = (TGT[zi][k] || 0) * mul, h = per(k); nb[k] = +(h > 0 ? v * t / h : v).toFixed(2); }
    budget.push(nb);
  }
  if (diff === 'casual') console.log('ORE_BUDGET=' + JSON.stringify([...budget, {}]));
  else { const all = layers.flatMap(zi => Object.keys(D.ORE_BUDGET[zi]).map(k => [zi, k])); console.log('challenging haul / target (want 1.0): ' + (all.reduce((a, [zi, k]) => { const r = R.find(x => x.zi === zi); return a + (r.got[k] || 0) / r.wins / ((TGT[zi][k] || 1) * mul); }, 0) / all.length).toFixed(2)); }
}
