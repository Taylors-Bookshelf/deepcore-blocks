// The bridge to the iOS and Android apps (Capacitor injects window.Capacitor and its plugins there). On the website it does
// nothing: isNative is false, ready resolves at once, and the game keeps its web behaviour (navigator.vibrate, the service worker).
// In the apps:
//   saves:   every deepcore-* key in localStorage is mirrored into the app's own storage (the Preferences plugin), which the system
//            never clears to free space and which phone backups include. At start, a key missing from localStorage comes back
//            from there (localStorage wins when it has the key: its copy is always the newest).
//   buzz:    vibration patterns play as haptic taps (iPhone has no navigator.vibrate).
//   pause:   the app going to the background or coming back calls the game's onPause / onResume handlers.
//   back:    Android's back button asks the game's onBack handler first; if it does nothing, the app closes.
//   sound:   follows the iPhone's silent switch and mixes with the player's own music, as Apple suggests for games.
//   splash:  the launch screen stays until the game says it is ready (gameReady), at most 10 seconds.
(function () {
  const C = window.Capacitor, isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  const pauseFns = [], resumeFns = [], backFns = [];
  const N = window.DeepcoreNative = {
    isNative, platform: isNative ? C.getPlatform() : 'web', ready: Promise.resolve(),
    buzz() {}, gameReady() {},
    onPause(f) { pauseFns.push(f); }, onResume(f) { resumeFns.push(f); }, onBack(f) { backFns.push(f); },
  };
  if (!isNative) return;
  const P = C.Plugins, KEY = /^deepcore-/;

  // ---- saves ----
  const pref = P.Preferences;
  N.ready = (async () => {
    try {
      const { keys } = await pref.keys();
      for (const k of keys) if (KEY.test(k) && localStorage.getItem(k) === null) {
        const { value } = await pref.get({ key: k }); if (value !== null) localStorage.setItem(k, value); }
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i);
        if (KEY.test(k) && !keys.includes(k)) pref.set({ key: k, value: localStorage.getItem(k) }).catch(() => {}); }
    } catch (e) {}
    const S = Storage.prototype, set = S.setItem, rem = S.removeItem;
    S.setItem = function (k, v) { set.call(this, k, v); if (this === localStorage && KEY.test(k)) pref.set({ key: k, value: String(v) }).catch(() => {}); };
    S.removeItem = function (k) { rem.call(this, k); if (this === localStorage && KEY.test(k)) pref.remove({ key: k }).catch(() => {}); };
  })();

  // ---- haptics: a number is one tap (longer = heavier), an array [on, off, on, …] is a run of taps ----
  const tap = ms => P.Haptics.impact({ style: ms <= 30 ? 'LIGHT' : ms <= 50 ? 'MEDIUM' : 'HEAVY' }).catch(() => {});
  N.buzz = p => { if (typeof p === 'number') { tap(p); return; }
    let t = 0; (p || []).forEach((ms, i) => { if (i % 2 === 0) setTimeout(() => tap(ms), t); t += ms; }); };

  // ---- app lifecycle ----
  P.App.addListener('pause', () => pauseFns.forEach(f => { try { f(); } catch (e) {} }));
  P.App.addListener('resume', () => resumeFns.forEach(f => { try { f(); } catch (e) {} }));
  P.App.addListener('backButton', () => { if (!backFns.some(f => { try { return f(); } catch (e) { return false; } })) P.App.exitApp(); });

  // ---- sound: follows the ring/silent switch and mixes with the player's own music (iOS 16.4+ web views; the app sets the same) ----
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}

  // ---- look: light status bar text over the game, the launch screen until the game is up ----
  if (P.StatusBar) P.StatusBar.setStyle({ style: 'DARK' }).catch(() => {});
  let splashDone = false; const hide = () => { if (splashDone) return; splashDone = true; if (P.SplashScreen) P.SplashScreen.hide().catch(() => {}); };
  N.gameReady = hide; setTimeout(hide, 10000);
})();
