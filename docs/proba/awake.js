/** Amíg a lap látszik, nem engedi elsötétülni a képernyőt. A rendszer bármikor elveheti a zárat (lapváltás, energiatakarékosság), ezért mindig visszakérjük. */
export function keepAwake() {
  if (!navigator.wakeLock) return; let lock = null, busy = false;
  const ask = async () => {
    if (busy || (lock && !lock.released) || document.visibilityState !== 'visible') return; busy = true;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => setTimeout(ask, 500), { once: true }); } catch { lock = null; } // elutasítva: a következő próbálkozás majd sikerülhet
    busy = false;
  };
  ask(); setInterval(ask, 10000); document.addEventListener('visibilitychange', ask); for (const e of ['pointerdown', 'keydown', 'fullscreenchange']) document.addEventListener(e, ask);
}
