(() => {
  const button = document.querySelector('#christmas-music-toggle');
  const player = document.querySelector('#christmas-music-player');
  const tracks = ['./christmas-audio/track-1.m4a', './christmas-audio/track-2.m4a'];
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm', year: 'numeric', month: 'numeric', day: 'numeric'
  });
  const active = (now = new Date()) => {
    const parts = Object.fromEntries(date.formatToParts(now).map(({type, value}) => [type, Number(value)]));
    return parts.year === 2026 && parts.month === 12 && parts.day <= 24;
  };
  if (!active()) return;

  let current = 0;
  let playing = false;
  player.volume = 0.4;
  button.hidden = false;
  const render = () => {
    button.setAttribute('aria-pressed', String(playing));
    button.textContent = playing ? '🎵 Julmusik: på' : '🎵 Julmusik: av';
  };
  const stop = () => { playing = false; player.pause(); render(); };
  const checkDate = () => {
    if (active()) return true;
    stop();
    button.hidden = true;
    return false;
  };
  const play = async () => {
    try { await player.play(); } catch { stop(); }
  };
  const start = () => {
    if (!checkDate()) return;
    if (!player.getAttribute('src')) player.src = tracks[current];
    playing = true;
    render();
    void play();
  };
  button.addEventListener('click', () => playing ? stop() : start());
  player.addEventListener('ended', () => {
    if (!playing || !checkDate()) return;
    current = (current + 1) % tracks.length;
    player.src = tracks[current];
    void play();
  });
  window.setInterval(checkDate, 1000);
  document.addEventListener('visibilitychange', checkDate);
})();
