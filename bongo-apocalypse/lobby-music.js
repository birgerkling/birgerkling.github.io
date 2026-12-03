(() => {
  const screen = document.querySelector('#screen');
  const theme = document.querySelector('#lobby-theme');
  const toggle = document.querySelector('#lobby-music-setting');
  theme.volume = 0.35;

  try { toggle.checked = localStorage.getItem('bongoApocalypse.lobbyMusic') !== 'off'; } catch {}

  function syncMusic() {
    if (screen.hidden || !toggle.checked) {
      theme.pause();
    } else if (theme.paused) {
      theme.play().catch(() => {});
    }
  }

  toggle.addEventListener('change', () => {
    try { localStorage.setItem('bongoApocalypse.lobbyMusic', toggle.checked ? 'on' : 'off'); } catch {}
    syncMusic();
  });
  new MutationObserver(syncMusic).observe(screen, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('pointerup', syncMusic);
  document.addEventListener('keydown', syncMusic);
  syncMusic();
})();
