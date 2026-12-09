// Title screen, pause menu and How to Play (kept short: icons over words).

export function initMenus(h) {
  const title = document.getElementById('title');
  const pause = document.getElementById('pause');
  const how = document.getElementById('how');
  const soundBtn = document.getElementById('btn-sound');
  const dashBtn = document.getElementById('btn-dashmode');

  const refresh = () => {
    soundBtn.textContent = h.settings.muted ? '🔇 Sound off' : '🔊 Sound on';
    dashBtn.textContent = h.settings.dashMode === 'button' ? '🌈 Dash: button' : '🌈 Dash: swipe';
  };
  refresh();

  title.addEventListener('pointerup', (e) => {
    if (e.target.closest('#btn-how-title')) return;
    title.hidden = true; h.start();
  });
  document.getElementById('btn-how-title').onclick = () => { how.hidden = false; };

  document.getElementById('btn-pause').onclick = () => { h.click(); pause.hidden = false; h.setPaused('menu', true); };
  document.getElementById('btn-resume').onclick = () => { h.click(); pause.hidden = true; h.setPaused('menu', false); };
  document.getElementById('btn-restart').onclick = () => { h.click(); pause.hidden = true; h.setPaused('menu', false); h.restart(); };
  document.getElementById('btn-how').onclick = () => { h.click(); how.hidden = false; };
  document.getElementById('btn-how-close').onclick = () => { how.hidden = true; };
  soundBtn.onclick = () => { h.settings.muted = !h.settings.muted; h.saveSettings(); refresh(); h.click(); };
  dashBtn.onclick = () => {
    h.settings.dashMode = h.settings.dashMode === 'button' ? 'swipe' : 'button';
    h.saveSettings(); refresh(); h.click();
  };
}
