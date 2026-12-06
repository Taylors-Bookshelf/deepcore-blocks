// Dates (audit T-02): every weekday, the holidays and the days the clocks change, each with a board started and a piece placed (the 2.9.0
// crash only happened on days without a boost, and every test ran on a Friday); and a run across several days with a missed day and reloads.
import { phone, makeChecker } from './helpers.mjs';
const { check, fails } = makeChecker();
const { ctx, page, base, errors, close } = await phone({ realtime: true });
const at = async iso => { await ctx.clock.setFixedTime(new Date(iso)); await page.goto(base + '?debug'); await page.waitForFunction(() => window.__dcReady); await page.waitForTimeout(300); };
const T = (f, a) => page.evaluate(([f, a]) => window.__deepcore.test[f](a), [f, a]);

// ---- every day of a week, the holidays, the clock changes: a board starts, a piece goes down, the map draws ----
const days = [['2026-11-30', 'Mon'], ['2026-12-01', 'Tue'], ['2026-12-02', 'Wed'], ['2026-12-03', 'Thu'], ['2026-12-04', 'Fri'], ['2026-12-05', 'Sat'], ['2026-12-06', 'Sun'],
  ['2026-12-25', 'Christmas'], ['2026-11-26', 'Thanksgiving'], ['2027-01-01', "New Year's Day"], ['2026-11-01', 'clocks go back'], ['2027-03-14', 'clocks go forward']];
for (const [d, name] of days) {
  await at(d + 'T20:00:00Z');
  const r = await page.evaluate(async () => { const t = window.__deepcore.test; t.start(9); await new Promise(r => setTimeout(r, 1200));
    const s = t.state(); const p = s.pieces.findIndex(Boolean); let placed = false;
    for (let r = 0; r < 8 && !placed; r++) for (let c = 0; c < 8 && !placed; c++) if (t.fits(s.pieces[p], r, c)) { await t.place(p, r, c); placed = true; }
    t.openMap(); return { placed, day: t.run().day, mod: t.mod() }; });
  const boost = ['Fri', 'Sat', 'Sun', 'Christmas', 'Thanksgiving', "New Year's Day", 'clocks go back', 'clocks go forward'].includes(name);   // both clock changes fall on a Sunday
  check(r.placed && r.day === d && !!r.mod === boost, `${name} (${d}): a board starts and takes a piece; ${boost ? 'a daily boost' : 'no boost'}`);
}

// ---- a run across days: play, come back the next day, miss a day, reload ----
await at('2026-12-01T20:00:00Z');
await page.evaluate(() => { const t = window.__deepcore.test; t.setTool(1); t.setRun({ done: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], lastClear: '2026-12-01', day: '2026-12-01', days: 1 }); t.give({ coal: 33 }); });
await at('2026-12-02T20:00:00Z');
let s = await T('run'); check(s.day === '2026-12-02' && s.done.length === 11, 'the next day keeps the whole run');
await page.evaluate(() => { const t = window.__deepcore.test; t.setRun({ lastClear: '2026-12-02', days: 2 }); });
await at('2026-12-04T20:00:00Z');   // Dec 3 missed
s = await T('run'); const st = await T('state');
check(s.day === '2026-12-04' && s.done.includes(8) && !s.done.includes(9) && !s.done.includes(10) && s.tool === 1, `a missed day drops the layer's boards after its camp, keeping the tools (${s.done})`);
check((st.bank.coal || 0) === 33, 'the stash is kept through a missed day');
await page.reload(); await page.waitForFunction(() => window.__dcReady);
s = await T('run'); check(s.done.length === 9 && s.tool === 1, 'and it all survives a reload');

check(errors.filter(e => !/404/.test(e)).length === 0, 'no page errors ' + errors.join(' | '));
await close();
if (fails.length) { console.error(`DAYS TESTS FAILED (${fails.length})`); process.exit(1); }
console.log('DAYS TESTS PASSED');
