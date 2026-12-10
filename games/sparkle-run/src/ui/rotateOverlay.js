// Landscape only (handover §2). iOS doesn't reliably honour the manifest's
// orientation lock, so show a "turn your phone" overlay in portrait and pause.

export function watchOrientation(onChange) {
  const el = document.getElementById('rotate');
  let portrait = null;
  const check = () => {
    const now = innerHeight > innerWidth;
    if (now === portrait) return;
    portrait = now;
    el.hidden = !now;
    onChange(now);
  };
  addEventListener('resize', check);
  addEventListener('orientationchange', () => setTimeout(check, 60));
  check();
  return () => portrait;
}

export function tryLockLandscape() {
  try {
    const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape');
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* not supported: the overlay covers it */ }
}
