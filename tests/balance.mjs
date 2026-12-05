// Balance test: bots play the real dealer. "mid" is calibrated to a typical player (under the v0.3.0 dealer it needed
// 5-10 tries on the deepest boards, matching a tester report). Targets since 3.0.0: the Game Design tab, topics 3, 4 and 6. Run with `npm run test:balance`: both difficulties, every layer
// played side by side in its own process (tests/balance-part.mjs; I-38), so it takes about as long as the slowest layer.
// DIFF=casual or DIFF=challenging checks one. Whole-descent pacing (days, hours per layer) is in tools/run.mjs.
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { D } from '../tools/simlib.mjs';
const DIFFS = process.env.DIFF ? [process.env.DIFF] : ['casual', 'challenging'];
const layers = D.ZONES.map((z, i) => i).filter(i => !D.ZONES[i].core);
const jobs = DIFFS.flatMap(diff => [...layers.map(zi => ({ diff, what: 'tries', zi })), ...layers.filter(z => z < D.MAGMA_Z).map(zi => ({ diff, what: 'haul', zi }))]);
const run = j => new Promise((res, rej) => { let out = '', err = '';
  const p = spawn(process.execPath, ['tests/balance-part.mjs', j.what, String(j.zi)], { env: { ...process.env, DIFF: j.diff } });
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
  p.on('close', code => code === 0 ? res({ ...j, ...JSON.parse(out.trim().split('\n').pop()) }) : rej(new Error(`${j.diff} ${j.what} ${j.zi}: ${err}`))); });
// the slow deep layers first; as many at a time as there are cores to spare
const queue = [...jobs].sort((a, b) => b.zi - a.zi), results = []; const N = Math.max(2, cpus().length - 1);
await Promise.all(Array.from({ length: Math.min(N, queue.length) }, async () => { while (queue.length) results.push(await run(queue.shift())); }));

let fails = 0;
// 3.0.0 targets (Game Design topics 3, 4 and 6): first-star rates for the typical player, per-board hauls from the Resources tab, and the
// replay rule (a player who 3-stars every board and crafts nothing never replays for tools; one who stops at a star replays a few boards)
const RATE = { casual: [.92, .86, .79, .73, .67, .61, .55], challenging: [.70, .63, .57, .50, .43, .37, .30] };
const TGT = [{ wood: 15.5, bone: 2.6, coal: 2 }, { bone: 1, coal: 6.8, copper: 4, ruby: 1 }, { coal: 6.8, copper: 4, iron: 3.6, ruby: 2, emerald: .5 },
  { coal: 6, copper: 3, iron: 3.8, gold: .7, ruby: 2.2, emerald: .8, diamond: .5 }, { coal: 5.5, copper: 2, iron: 3.8, gold: .7, meteorite: 1.5, ruby: 1.8, emerald: 1, diamond: .8 }];
for (const diff of DIFFS) {
  const check = (c, m) => { if (!c) { fails++; console.error(`FAIL [${diff}]:`, m); } else console.log(`ok  [${diff}]:`, m); };
  const rate = layers.map(zi => 1 / results.find(r => r.diff === diff && r.what === 'tries' && r.zi === zi).tries);
  console.log(`\n${diff}: first-star rate by layer (typical player):`, rate.map(x => (x * 100).toFixed(0) + '%').join('  '));
  rate.forEach((x, zi) => check(Math.abs(x - RATE[diff][zi]) <= .1, `${D.ZONES[zi].name}: ${(x * 100).toFixed(0)}% of boards reach the first star (target ${RATE[diff][zi] * 100}%)`));
  const mul = diff === 'challenging' ? D.DIFFS.challenging.oreMul : 1, per = {};
  for (let z = 0; z < D.MAGMA_Z; z++) {
    const { got, runs } = results.find(r => r.diff === diff && r.what === 'haul' && r.zi === z); per[z] = {};
    Object.keys(got).forEach(k => per[z][k] = got[k] / runs / D.ZONES[z].boards);
    const off = Object.entries(TGT[z]).map(([k, v]) => [k, (per[z][k] || 0) / (v * mul)]);
    console.log(`${D.ZONES[z].name}: haul per board vs the Resources tab: ${off.map(([k, r]) => `${k} ${(r * 100).toFixed(0)}%`).join(', ')}`);
    const avg = off.reduce((a, [, r]) => a + r, 0) / off.length;
    check(avg >= .85 && avg <= 1.2 && off.every(([, r]) => r >= .45 && r <= 1.6), `${D.ZONES[z].name}'s boards haul about what the Resources tab says (${(avg * 100).toFixed(0)}% on average)`);
  }
  // the replay rule, from the measured hauls: 3 stars mine about 1.5x a 1-star board (the star lines are spaced for it)
  for (const [who, m, most] of [['a 3-star player', 1.5, 0], ['a 1-star player', 1, 7]]) {
    const bank = {}, reps = [];
    for (let z = 0; z < D.MAGMA_Z; z++) { const add = n => Object.entries(per[z]).forEach(([k, v]) => bank[k] = (bank[k] || 0) + v * m * n); add(D.ZONES[z].boards);
      const cost = D.TOOLS[z + 1].cost; let r = 0; while (Object.entries(cost).some(([k, v]) => (bank[k] || 0) < v) && r < 40) { add(1); r++; }
      Object.entries(cost).forEach(([k, v]) => bank[k] -= v); reps.push(r); }
    check(reps.every(r => r <= most + (m > 1 ? 1 : 0)) && (m > 1 ? reps.reduce((a, b) => a + b, 0) <= 1 : true), `${who} replays ${reps.join(', ')} boards for the tools of each layer (${m > 1 ? 'about none' : 'a few'})`);
  }
  { const need = D.TOOLS.reduce((a, t) => a + (t.cost.wood || 0), 0), wood = (per[0].wood || 0) * D.ZONES[0].boards; check(wood >= need * 1.3, `the Forest gives enough wood for every tool handle (${wood.toFixed(0)} for ${need})`); }
}
console.log(fails ? `\nBALANCE TESTS FAILED (${fails})` : '\nBALANCE TESTS PASSED'); if (fails) process.exitCode = 1;
