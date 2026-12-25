// Decode only the selected character's recordings. Web Audio schedules each
// line precisely and works with the game's independent Bot Voices setting.
export class RecordedVoices{
 constructor(base){this.base=base;this.context=null;this.manifest=null;this.packs=new Map();this.source=null}
 contextForAudio(){
  const AudioContext=window.AudioContext||window.webkitAudioContext;
  if(!AudioContext)return null;
  try{return this.context||(this.context=new AudioContext())}catch{return null}
 }
 unlock(){const c=this.contextForAudio();if(c?.state==='suspended')void c.resume().catch(()=>{})}
 prepare(name){
  if(this.packs.has(name))return this.packs.get(name);
  const promise=(async()=>{
   const context=this.contextForAudio();if(!context)return null;
   this.manifest||=fetch(new URL('voice-clips.json',this.base)).then(r=>{if(!r.ok)throw Error('Voice index unavailable');return r.json()});
   const index=await this.manifest,entry=index[name];if(!entry)return null;
   const response=await fetch(new URL('voices-audio/'+entry.file,this.base));
   if(!response.ok)throw Error('Voice recording unavailable');
   const buffer=await context.decodeAudioData(await response.arrayBuffer());
   return {buffer,lines:entry.lines};
  })().catch(()=>null);
  this.packs.set(name,promise);return promise;
 }
 async play(name,line,isCurrent){
  const pack=await this.prepare(name);
  if(!isCurrent())return 'stale';
  const clip=pack?.lines[line],c=this.context;
  if(!clip||!c||c.state!=='running')return 'missing';
  if(this.source)return 'busy';
  try{
   const source=c.createBufferSource(),gain=c.createGain();
   source.buffer=pack.buffer;gain.gain.value=.85;source.connect(gain);gain.connect(c.destination);
   this.source=source;
   source.onended=()=>{source.disconnect();gain.disconnect();if(this.source===source)this.source=null};
   source.start(0,clip.start,clip.duration);
   return 'played';
  }catch{this.source=null;return 'missing'}
 }
 stop(){if(this.source){const source=this.source;this.source=null;try{source.stop()}catch{}}}
}
