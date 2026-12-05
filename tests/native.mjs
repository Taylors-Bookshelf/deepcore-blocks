// The iOS and Android apps' bridge (src/native.js), checked in the browser with a stand-in for Capacitor: the same calls the
// native plugins answer (Preferences, Haptics, App, StatusBar, SplashScreen), kept in sessionStorage so they survive a reload.
// Saves are mirrored into the app's own storage and come back when the web view's storage was wiped; vibration plays as haptic
// taps; going to the background saves the board; Android's back button closes panels, pauses a board and steps back to home;
// the launch screen hides once the game is up; the service worker is not used. On the plain website the bridge does nothing.
import { phone, makeChecker } from './helpers.mjs';
const { check, fails } = makeChecker();

const { ctx, page, base, errors, close } = await phone();
await ctx.addInitScript(() => {
  const store = JSON.parse(sessionStorage.getItem('__pref') || '{}'), save = () => sessionStorage.setItem('__pref', JSON.stringify(store));
  const listeners = {}; window.__native = { haptics: [], store, listeners, splash: false, status: null, exited: false };
  window.__fire = ev => (listeners[ev] || []).forEach(f => f());
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {
    Preferences: { keys: async () => ({ keys: Object.keys(store) }), get: async ({ key }) => ({ value: key in store ? store[key] : null }),
      set: async ({ key, value }) => { store[key] = value; save(); }, remove: async ({ key }) => { delete store[key]; save(); } },
    Haptics: { impact: async o => { window.__native.haptics.push(o.style); } },
    App: { addListener: (ev, f) => { (listeners[ev] = listeners[ev] || []).push(f); return Promise.resolve({ remove() {} }); }, exitApp: () => { window.__native.exited = true; } },
    StatusBar: { setStyle: async o => { window.__native.status = o.style; } },
    SplashScreen: { hide: async () => { window.__native.splash = true; } } } };
});
await page.goto(base + '?debug'); await page.waitForFunction(() => window.__dcReady);
const T = (f, a) => page.evaluate(([f, a]) => window.__deepcore.test[f](a), [f, a]);
const N = () => page.evaluate(() => window.__native);
const open = id => page.evaluate(id => { const e = document.getElementById(id); return !!e && !e.hidden; }, id);

check(await page.evaluate(() => DeepcoreNative.isNative && DeepcoreNative.platform === 'ios'), 'the game knows it runs in the app');
check((await N()).splash && (await N()).status === 'DARK', 'the launch screen hides once the game is up, and the status bar text is light');

// ---- saves ----
await T('markDone', [0, 1, 2]); await page.waitForTimeout(100);
check((await N()).store['deepcore-run'] === await page.evaluate(() => localStorage.getItem('deepcore-run')), 'a save is mirrored into the app\'s own storage');
await page.evaluate(() => localStorage.removeItem('deepcore-run'));
check(!(await N()).store['deepcore-run'], 'removing a key (as Reset does) removes the mirrored copy too');
await T('markDone', [0, 1, 2, 3]); await page.waitForTimeout(100);
// the system wipes the web view's storage (low space), the app's own storage keeps its copy
await page.evaluate(() => localStorage.clear());   // clear() bypasses the bridge, like the system wiping the web view's data
await page.reload(); await page.waitForFunction(() => window.__dcReady);
check(JSON.stringify((await T('run')).done) === '[0,1,2,3]', 'after the web view\'s storage is wiped, the run comes back from the app\'s own storage');

// ---- haptics ----
await page.evaluate(() => { soundOn = true; buzz(35); buzz([30, 40, 60]); }); await page.waitForTimeout(200);
check(JSON.stringify((await N()).haptics) === '["MEDIUM","LIGHT","HEAVY"]', `vibration plays as haptic taps (${JSON.stringify((await N()).haptics)})`);
await page.evaluate(() => { soundOn = false; window.__native.haptics.length = 0; buzz(35); }); await page.waitForTimeout(100);
check((await N()).haptics.length === 0, 'with effects switched off there are no haptics either');
await page.evaluate(() => { soundOn = true; });

// ---- going to the background ----
await T('start', 4); await page.waitForTimeout(1500); await T('setMoves', 3);
await page.evaluate(() => localStorage.removeItem('deepcore-board'));
await page.evaluate(() => __fire('pause')); await page.waitForTimeout(100);
check(await page.evaluate(() => { const b = JSON.parse(localStorage.getItem('deepcore-board') || 'null'); return !!b && b.idx === 4; }), 'going to the background saves the board in progress');
await page.evaluate(() => __fire('resume')); await page.waitForTimeout(200);
check(await page.evaluate(() => curScreen === 'game'), 'coming back keeps the board');

// ---- Android's back button ----
await page.click('#infoBtn'); await page.waitForTimeout(200);
await page.evaluate(() => __fire('backButton')); await page.waitForTimeout(150);
check(!await open('info'), 'back closes the Guide');
await page.evaluate(() => __fire('backButton')); await page.waitForTimeout(300);
check(await page.evaluate(() => !document.getElementById('sheetScrim').hidden && sheetMode === 'pause'), 'back on a board opens the pause card');
await page.evaluate(() => __fire('backButton')); await page.waitForTimeout(300);
check(await open('sheetScrim') === false, 'back again closes it');
await T('openMap'); await page.waitForTimeout(600);
await page.evaluate(() => __fire('backButton')); await page.waitForTimeout(300);
check(await page.evaluate(() => curScreen === 'home'), 'back on the map goes home');
check(!(await N()).exited, 'the app is still open');
await page.evaluate(() => __fire('backButton')); await page.waitForTimeout(100);
check((await N()).exited, 'back on home closes the app');

check(await page.evaluate(async () => !navigator.serviceWorker || (await navigator.serviceWorker.getRegistrations()).length === 0), 'the app does not use the website\'s offline cache');
check(errors.filter(e => !/404/.test(e)).length === 0, 'no page errors ' + errors.join(' | '));
await close();

// ---- the plain website: the bridge does nothing ----
{ const w = await phone(); await w.page.goto(w.base + '?debug'); await w.page.waitForFunction(() => window.__dcReady);
  check(await w.page.evaluate(() => !DeepcoreNative.isNative && DeepcoreNative.platform === 'web' && Storage.prototype.setItem.toString().includes('[native code]')), 'on the website the bridge stays out of the way');
  await w.close(); }

if (fails.length) { console.error(`NATIVE TESTS FAILED (${fails.length})`); process.exit(1); }
console.log('NATIVE TESTS PASSED');
