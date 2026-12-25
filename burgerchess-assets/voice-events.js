// Keep reactions from the bot's point of view. A checked king belongs to
// the side whose turn it is after the move.
export function moveVoiceEvent({byBot,check,capture,ply,finished}){
 if(finished)return null;
 if(check)return byBot?'givingCheck':'inCheck';
 if(byBot)return capture?'capture':ply%3===0?'normal':null;
 return capture==='q'?'opponentGood':null;
}

export function voiceLinesFor(set,event){
 // The first four bots' check lines are reactions to danger. Never use
 // self-congratulation as a substitute for a player's good move.
 const reactiveOnly=!set.opponentGood;
 if(event==='givingCheck')return reactiveOnly?[]:(set.check||[]);
 if(event==='inCheck')return reactiveOnly?(set.check||[]):(set.opponentGood||[]);
 if(event==='opponentGood')return reactiveOnly?(set.check||[]):(set.opponentGood||[]);
 return set[event]||[];
}

export function spokenText(line){
 return line.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu,'')
  .replace(/\b[A-Z]{2,}\b/g,w=>w[0]+w.slice(1).toLowerCase())
  .replace(/([a-z])\1{2,}/gi,'$1$1')
  .replace(/([!?])\1+/g,'$1').replace(/\s+/g,' ').trim();
}

export function selectSpeechVoice(voices,index){
 const english=voices.filter(v=>/^en(?:-|_)/i.test(v.lang));
 if(!english.length)return null;
 const quality=v=>/natural|neural|premium|enhanced|siri|google/i.test(v.name)?4:0;
 // Prefer local voices so speech also works without a network connection.
 const ranked=english.map(v=>({v,score:quality(v)+(v.localService?2:0)+
  (/^en-US/i.test(v.lang)?1:0)+(index===7&&/french|français|france/i.test(v.name)?8:0)}))
  .sort((a,b)=>b.score-a.score);
 const best=ranked.filter(x=>x.score>=ranked[0].score-1).map(x=>x.v);
 return best[index%best.length];
}
