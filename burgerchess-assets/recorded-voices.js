// Load recordings ahead of time, and unlock audio from trusted clicks/taps.
export class RecordedVoices {
 constructor(base) {
  this.base=base;this.context=null;this.manifest=null;this.packs=new Map();
  this.source=null;this.media=null;this.timer=null;this.generation=0;
 }
 contextForAudio() {
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return null;
  try{return this.context||(this.context=new Context())}catch{return null}
 }
 unlock() {
  const c=this.contextForAudio();if(!c)return;
  try {
   if(c.state==='suspended'||c.state==='interrupted')void c.resume().catch(()=>{});
   // Older iOS WebViews also need a source started during the gesture.
   const s=c.createBufferSource();
   s.buffer=c.createBuffer(1,1,c.sampleRate);s.connect(c.destination);
   s.onended=()=>s.disconnect();s.start(0);
  }catch{}
 }
 async prepare(name) {
  if(this.packs.has(name))return this.packs.get(name);
  const promise=(async()=>{
   if(!this.manifest)this.manifest=fetch(new URL('voice-clips.json',this.base))
    .then(r=>{if(!r.ok)throw Error('Voice index unavailable');return r.json()})
    .catch(e=>{this.manifest=null;throw e});
   const entry=(await this.manifest)[name];if(!entry)return null;
   const url=new URL('voices-audio/'+entry.file,this.base).href;
   const response=await fetch(url);if(!response.ok)throw Error('Voice recording unavailable');
   return {bytes:await response.arrayBuffer(),url,lines:entry.lines,buffer:null};
  })().catch(()=>null);
  this.packs.set(name,promise);
  const pack=await promise;
  if(!pack)this.packs.delete(name);
  return pack;
 }
 async play(name,line,isCurrent) {
  const generation=this.generation,pack=await this.prepare(name);
  const valid=()=>generation===this.generation&&isCurrent();
  if(!valid())return 'stale';
  const clip=pack?.lines[line];if(!clip)return 'missing';
  if(this.source||this.media)return 'busy';
  const c=this.contextForAudio();
  if(c)try{
   if(c.state!=='running')await Promise.race([
    c.resume().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,700))
   ]);
   if(!valid())return 'stale';
   if(c.state==='running'){
    pack.buffer||=await c.decodeAudioData(pack.bytes.slice(0));
    if(!valid())return 'stale';
    if(this.source||this.media)return 'busy';
    const source=c.createBufferSource(),gain=c.createGain();
    source.buffer=pack.buffer;gain.gain.value=.85;source.connect(gain);gain.connect(c.destination);
    this.source=source;
    source.onended=()=>{source.disconnect();gain.disconnect();if(this.source===source)this.source=null};
    source.start(0,clip.start,clip.duration);
    return 'played';
   }
  }catch{this.source=null}
  // Some browsers support media playback even when Web Audio is unavailable.
  if(!valid())return 'stale';
  if(this.source||this.media)return 'busy';
  try{
   const media=new Audio(pack.url);this.media=media;media.volume=.85;
   const cleanup=()=>{if(this.media===media){clearTimeout(this.timer);this.media=null}media.pause()};
   media.onended=cleanup;media.onerror=cleanup;
   media.currentTime=clip.start;
   const started=media.play();
   if(started)await started;
   if(!valid()){cleanup();return 'stale'}
   this.timer=setTimeout(cleanup,clip.duration*1000);
   return 'played';
  }catch{this.media?.pause();this.media=null;return 'missing'}
 }
 stop() {
  this.generation++;clearTimeout(this.timer);
  if(this.source){const source=this.source;this.source=null;try{source.stop()}catch{}}
  if(this.media){const media=this.media;this.media=null;media.pause()}
 }
}
