let ctx;
const clips = {},
  music = new Audio("steelborn/theme.mp3");
music.loop = true;
music.volume = 0.32;
export const settings = { music: true, sound: true, shake: true };
try {
  Object.assign(settings, JSON.parse(localStorage.steelborn1 || "{}"));
} catch {}
export function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    for (const n of "slash heavy hit block parry clash dash rise storm awake win lose".split(
      " ",
    ))
      fetch("steelborn/" + n + ".mp3")
        .then((r) => r.arrayBuffer())
        .then((a) => ctx.decodeAudioData(a))
        .then((b) => (clips[n] = b));
  }
  ctx.resume();
  if (settings.music && !document.hidden) music.play().catch(() => {});
  else music.pause();
}
export function play(n) {
  if (!settings.sound || !clips[n]) return;
  let s = ctx.createBufferSource();
  s.buffer = clips[n];
  s.connect(ctx.destination);
  s.start();
}
