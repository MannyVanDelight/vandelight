// Title (mode choice), pause menu and How to Play. Level select: levelSelect.js.

export function initMenus(h) {
  const title = document.getElementById('title');
  const pause = document.getElementById('pause');
  const how = document.getElementById('how');
  const soundBtn = document.getElementById('btn-sound');
  const dashBtn = document.getElementById('btn-dashmode');

  const refresh = () => {
    soundBtn.textContent = h.settings.muted ? 'Sound off' : 'Sound on';
    dashBtn.textContent = h.settings.dashButton ? 'Dash button: shown' : 'Dash button: hidden';
  };
  refresh();

  for (const b of title.querySelectorAll('.mode')) {
    b.onclick = () => { h.click(); title.hidden = true; h.chooseMode(b.dataset.mode); };
  }
  document.getElementById('btn-how-title').onclick = () => { how.hidden = false; };

  document.getElementById('btn-pause').onclick = () => { h.click(); refresh(); pause.hidden = false; h.setPaused('menu', true); };
  document.getElementById('btn-resume').onclick = () => { h.click(); pause.hidden = true; h.setPaused('menu', false); };
  document.getElementById('btn-restart').onclick = () => { h.click(); pause.hidden = true; h.setPaused('menu', false); h.restart(); };
  document.getElementById('btn-menu').onclick = () => { h.click(); pause.hidden = true; h.toTitle(); h.chooseMode(); };
  document.getElementById('btn-how').onclick = () => { h.click(); how.hidden = false; };
  document.getElementById('btn-how-close').onclick = () => { how.hidden = true; };
  soundBtn.onclick = () => { h.settings.muted = !h.settings.muted; h.saveSettings(); refresh(); h.click(); };
  dashBtn.onclick = () => { h.settings.dashButton = !h.settings.dashButton; h.saveSettings(); refresh(); h.click(); };
  return { refresh };
}
