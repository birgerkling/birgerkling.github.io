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
  if(n==="chime"&&settings.sound&&ctx)for(const hz of [330,663,1015,1680]){
    const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime;
    o.frequency.value=hz;v.gain.setValueAtTime(30/hz,t);v.gain.exponentialRampToValueAtTime(.0001,t+2);
    o.connect(v).connect(ctx.destination);o.start();o.stop(t+2)
  }
  if (!settings.sound || !clips[n]) return;
  let s = ctx.createBufferSource();
  s.buffer = clips[n];
  s.connect(ctx.destination);
  s.start();
}
