// MINI POTATO's fallback for devices without a recorded line.
// Prefer a warm, bright English voice and keep the pitch within a natural range.
export function chooseMiniVoice(voices){
 const english=voices.filter(v=>/^en[-_]/i.test(v.lang));
 if(!english.length)return null;
 const score=v=>{
  const name=v.name||'';
  return (/natural|neural|premium|enhanced|siri/i.test(name)?8:0)
   +(/samantha|ava|allison|karen|tessa|zoe|nicky|susan/i.test(name)?4:0)
   +(/^en[-_]US/i.test(v.lang)?2:0)+(v.localService?1:0)
   -(/robot|novelty|whisper|compact|espeak|festival/i.test(name)?12:0);
 };
 return [...english].sort((a,b)=>score(b)-score(a)||a.name.localeCompare(b.name))[0];
}

export function miniSpeechPlan(text){
 const parts=text.match(/[^.!?]+[.!?]+(?:[”"]|$)?|[^.!?]+$/g)||[text];
 // Preserve ellipses and short interjections as part of the same utterance.
 const chunks=parts.map(s=>s.trim()).filter(Boolean);
 if(chunks.length>3)return [{text,rate:.98,pitch:1.22}];
 return chunks.map((part,i)=>{
  const question=/\?/.test(part),excited=/!/.test(part);
  return {text:part,rate:excited?1.01:.95,
   pitch:question?1.26:excited?1.24:1.19,pause:i?110:0};
 });
}

export class MiniSpeech{
 constructor(synth,Utterance){this.synth=synth;this.Utterance=Utterance;this.active=false;this.timer=null;this.version=0;this.voice=null}
 speak(text,isCurrent){
  if(this.active||this.synth.speaking||this.synth.pending)return false;
  const plan=miniSpeechPlan(text),version=++this.version;
  this.voice||=chooseMiniVoice(this.synth.getVoices());
  this.active=true;
  const next=i=>{
   if(version!==this.version)return;
   if(!isCurrent()||i>=plan.length){this.active=false;return}
   const p=plan[i],u=new this.Utterance(p.text);
   u.lang=this.voice?.lang||'en-US';if(this.voice)u.voice=this.voice;
   u.pitch=p.pitch;u.rate=p.rate;u.volume=.85;
   u.onend=()=>{if(version!==this.version)return;
    if(i+1===plan.length){this.active=false;return}
    this.timer=setTimeout(()=>next(i+1),plan[i+1].pause||100);
   };
   u.onerror=()=>{if(version===this.version)this.active=false};
   this.synth.speak(u);
  };
  next(0);return true;
 }
 stop(){
  this.version++;clearTimeout(this.timer);
  if(this.active)this.synth.cancel();
  this.active=false;
 }
}
