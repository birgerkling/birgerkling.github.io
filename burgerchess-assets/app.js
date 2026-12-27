import {initMilitaryChess} from "./military-chess/ui.mjs?v=100";
import {Chess} from './chess.js';
import {BOTS,SETTINGS,CLASS_NAMES,CLASS_COLORS,opposite,colorName,positionKey,halfmoves,rebuildCounts,addPosition,automaticResult,claimOptions,canPossiblyMate,scoreValue,classify,engineLine,moveExplanation,reviewMetrics} from './logic.js';
import {Engine,complexity} from './engine.js';
import {chooseBotMove} from './bot-policy.js';
import {pieceSVG} from './pieces.js';
import {openStore,setSettings,saveGame,listGames,getProfile} from './storage.js';
import {VOICES,VOICE_PROFILES,CLASS_ICONS} from './voices.js';
import {moveVoiceEvent,voiceLinesFor,spokenText,selectSpeechVoice} from './voice-events.js';
import {LiveReview} from './live-review.js';
import {RecordedVoices} from './recorded-voices.js';
import {MiniSpeech} from './mini-voice.js';
// Support older WebViews that lack ParentNode.replaceChildren.
for(const prototype of [Element.prototype,DocumentFragment.prototype]){
 if(!prototype.replaceChildren)Object.defineProperty(prototype,'replaceChildren',{configurable:true,writable:true,value:function(...nodes){
  while(this.firstChild)this.removeChild(this.firstChild);
  for(const node of nodes)this.appendChild(node instanceof Node?node:document.createTextNode(String(node)));
 }});
}
const $=id=>document.getElementById(id),screens=['menu','bots','local','settings','history','game','special','military','militaryRules','militaryBots'];
const asset=name=>new URL(name,import.meta.url).href;
let profile,screen='menu',botIndex=0,game=null,selected=null,engine=null,serial=0,clockTimer=null,reviewEngine=null,review=null,voiceLast='',voiceCount=0,voiceSeq=0,mutedSnapshot=null,bookPromise=null;
let music=new Audio(asset('lounge.mp3'));music.loop=true;music.volume=.18;
const effects=Object.fromEntries(['move','capture','check','win','loss'].map(n=>{let a=new Audio(asset(n+'.mp3'));a.volume=.34;return [n,a]}));
let audioUnlocked=false,activeEffect=null,lastVoicePly=-10;
const voicePlayer=new RecordedVoices(import.meta.url);
let miniSpeech=null;
function stopMiniSpeech(){miniSpeech?.stop()}
let liveReview=null;
// Some browsers populate their voice list asynchronously.
if('speechSynthesis' in window){
 speechSynthesis.getVoices();
 speechSynthesis.addEventListener('voiceschanged',()=>speechSynthesis.getVoices());
}
function notice(message){$('notice').textContent=message;$('notice').hidden=!message}
function audioSettings(){
 if(!profile)return;
 if(profile.settings.Music&&audioUnlocked)music.play().catch(()=>{});else music.pause();
 if(!profile.settings['Bot Voices']){stopMiniSpeech();voicePlayer.stop();if('speechSynthesis' in window)speechSynthesis.cancel()}
 if(!profile.settings['Sound Effects']){activeEffect?.pause();activeEffect=null}
}
function unlockAudio(){
 const first=!audioUnlocked;audioUnlocked=true;voicePlayer.unlock();
 if(first)audioSettings();
}
// Touch browsers often grant audio permission on click or pointerup, not pointerdown.
// Retry on later gestures after an interruption or an app switch.
for(const event of ['click','pointerup','keydown'])document.addEventListener(event,unlockAudio,{capture:true,passive:true});
function effect(name){
 if(!profile?.settings['Sound Effects']||!audioUnlocked)return;
 activeEffect?.pause();let a=effects[name]||effects.move;activeEffect=a;a.currentTime=0;a.play().catch(()=>{});
}
function say(event){
 if(!game||game.mode!=='bot')return;
 const ply=game.g.history().length;
 if(['normal','capture','opponentGood','givingCheck','inCheck'].includes(event)&&ply-lastVoicePly<3)return;
 const set=VOICES[BOTS[game.bot][0]]||{};
 const lines=voiceLinesFor(set,event);
 if(!lines.length)return;
 let choices=lines.filter(x=>x!==voiceLast);if(!choices.length)return;
 const line=choices[Math.floor(Math.random()*choices.length)];voiceLast=line;lastVoicePly=ply;
 $('voiceText').textContent=BOTS[game.bot][0]+' · '+line;$('voiceText').hidden=false;
 if(!profile.settings['Bot Voices']||!audioUnlocked)return;
 const current=game,seq=++voiceSeq,name=BOTS[game.bot][0];
 void speakCharacter(name,line,current,seq);

}
async function speakCharacter(name,line,current,seq){
 const valid=()=>game===current&&voiceSeq===seq&&profile.settings['Bot Voices'];
 if(miniSpeech?.active)return;
 const state=await voicePlayer.play(name,line,valid);
 if(state!=='missing'||!valid()||!('speechSynthesis' in window))return;
 if(voicePlayer.source)return;
 if(current.bot===0&&'SpeechSynthesisUtterance' in window){
  miniSpeech||=new MiniSpeech(speechSynthesis,SpeechSynthesisUtterance);
  // Let a short sentence finish naturally even if another move is played.
  miniSpeech.speak(spokenText(line),()=>game===current&&profile.settings['Bot Voices']);
  return;
 }
 // Some devices have no recording or cannot use Web Audio.
 if(speechSynthesis.speaking||speechSynthesis.pending)return;
 let u=new SpeechSynthesisUtterance(spokenText(line)),p=VOICE_PROFILES[current.bot];
 u.lang='en-US';u.pitch=current.bot===0?1.22:Math.max(.85,Math.min(1.15,p.pitch*.35+.65));
 u.rate=Math.max(.87,Math.min(1.08,p.rate));u.volume=.85;
 let voice=selectSpeechVoice(speechSynthesis.getVoices(),current.bot);
 if(voice){u.voice=voice;u.lang=voice.lang}
 speechSynthesis.speak(u);
}
function clearLiveBadge(){
 $('liveBadge').hidden=true;$('liveLabel').hidden=true;
}
function stopLiveReview(){
 if(liveReview){liveReview.close();liveReview=null}
 clearLiveBadge();
}
function showLiveBadge(job){
 if(game!==job.game||screen!=='game'||game.g.history().length!==job.ply)return;
 const index=boardSquares().indexOf(job.to);if(index<0)return;
 const badge=$('liveBadge'),name=CLASS_NAMES[job.classification];
 badge.src=asset(CLASS_ICONS[name]);badge.alt='';
 badge.style.left=((index%8)*12.5+6.1)+'%';
 badge.style.top=(Math.floor(index/8)*12.5+.25)+'%';
 badge.hidden=false;$('liveLabel').textContent=job.move+' · '+name;
 $('liveLabel').hidden=false;
}
function show(id){
 screen=id;for(const s of screens)$(s).hidden=s!==id;
 if(id==='bots')renderBot();if(id==='settings')renderSettings();if(id==='history')void renderHistory();
 if(id==='local')$('br'+$('owner').value).value=profile.br;
 window.scrollTo({top:0,behavior:'instant'});
}
function rating(){if(profile)$('rating').textContent=profile.br+' BR · '+profile.br*2.5+' Elo'}
function renderBot(){
 let [name,br,pic,style]=BOTS[botIndex];
 void voicePlayer.prepare(name);$('portrait').src=asset(pic+'.webp');$('portrait').alt=name;
 $('botName').textContent=name;$('botRating').textContent=br+' BR · '+br*2.5+' Elo';$('botStyle').textContent=style;
 $('botStatus').textContent=botIndex>profile.unlocked?'Locked':profile.won.includes(botIndex)?'✓ Defeated':'Unlocked';
 $('startBot').disabled=botIndex>profile.unlocked;
}
$('prevBot').onclick=()=>{botIndex=(botIndex+7)%8;renderBot()};
$('nextBot').onclick=()=>{botIndex=(botIndex+1)%8;renderBot()};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{notice('');show(b.dataset.go)});
$('owner').onchange=()=>{$('br'+$('owner').value).value=profile.br};
function renderSettings(){
 $('settingsList').replaceChildren();
 for(const key of SETTINGS){
  let l=document.createElement('label'),c=document.createElement('input');l.className='setting';c.type='checkbox';c.checked=profile.settings[key];
  c.onchange=async()=>{try{profile=await setSettings({...profile.settings,[key]:c.checked});audioSettings()}catch(e){c.checked=!c.checked;notice('Could not save settings. '+e.message)}};
  l.append(key,c);$('settingsList').append(l);
 }
}
function modal(title,message,buttons){
 return new Promise(resolve=>{
  let d=$('modal');$('modalTitle').textContent=title;$('modalText').textContent=message;$('modalButtons').replaceChildren();
  let chosen=null;
  for(const [label,value] of buttons){let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{chosen=value;d.close()};$('modalButtons').append(b)}
  d.onclose=()=>resolve(chosen);d.showModal();
 });
}
function id(){return globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)}
async function startBot(){
 if(botIndex>profile.unlocked)return;
 const b=botIndex,side=$('side').value;$('startBot').disabled=true;notice('Loading Stockfish…');
 let e=new Engine();
 try{await e.init();if(screen!=='bots'){e.close();return}engine=e;notice('');startGame('bot',{bot:b,playerColor:side})}
 catch(err){e.close();notice('Stockfish could not start. '+err.message)}
 finally{if(screen==='bots')renderBot()}
}
$('startBot').onclick=()=>void startBot();
$('startLocal').onclick=()=>{
 const owner=+$('owner').value,n1=$('name1').value.trim()||'Player 1',n2=$('name2').value.trim()||'Player 2';
 const p1white=Math.random()<.5;
 const players={w:p1white?n1:n2,b:p1white?n2:n1};
 const brs=[Math.max(0,Math.floor(+$('br1').value||0)),Math.max(0,Math.floor(+$('br2').value||0))];brs[owner-1]=profile.br;
 startGame('local',{playerColor:(owner===1)===p1white?'w':'b',players,localBR:{w:brs[p1white?0:1],b:brs[p1white?1:0]},minutes:+$('minutes').value});
};
function startGame(mode,opts){
 stopLiveReview();stopMiniSpeech();voicePlayer.stop();if('speechSynthesis' in window)speechSynthesis.cancel();
 serial++;clearInterval(clockTimer);selected=null;voiceLast='';lastVoicePly=-10;voiceCount=0;voiceSeq=0;
 const g=new Chess();
 game={id:id(),mode,g,counts:rebuildCounts([]),finished:false,created:new Date().toISOString(),...opts,
  orientation:mode==='bot'?opts.playerColor:'w',remaining:mode==='local'?{w:opts.minutes*60000,b:opts.minutes*60000}:null,
  tickAt:Date.now(),thinking:false,lastEval:null};
 liveReview=new LiveReview(showLiveBadge,loadBook);
 $('gameMode').textContent=mode==='bot'?'PLAY VS BOTS':'LOCAL MULTIPLAYER';
 $('voiceText').hidden=true;$('matchActions').hidden=false;$('reviewControls').hidden=true;$('exitGame').hidden=true;
 $('claim').hidden=true;$('arrows').replaceChildren();show('game');render();
 if(mode==='local')clockTimer=setInterval(tick,100);
 else{say('start');if(g.turn()!==game.playerColor)void botTurn()}
}
function settleClock(){
 if(!game||game.mode!=='local'||game.finished)return true;
 let now=Date.now(),c=game.g.turn();game.remaining[c]-=Math.max(0,now-game.tickAt);game.tickAt=now;
 if(game.remaining[c]<=0){game.remaining[c]=0;let w=opposite(c);void finish(canPossiblyMate(game.g,w)?w:'d','Time');return false}return true;
}
function tick(){if(!game||game.finished)return;if(settleClock())renderPlayers()}
function timeString(ms){let n=Math.ceil(Math.max(0,ms)/1000);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function renderPlayers(){
 if(!game)return;
 const g=game.g,ori=game.orientation||'w';
 for(const [el,c] of [[$('topPlayer'),opposite(ori)],[$('bottomPlayer'),ori]]){
  let name=colorName(c);
  if(game.mode==='bot')name+=' · '+(c===game.playerColor?'You':BOTS[game.bot][0]);
  else if(game.mode==='local')name+=' · '+game.players[c]+' · '+game.localBR[c]+' BR';
  el.replaceChildren(document.createTextNode(name));
  if(game.remaining){let t=document.createElement('span');t.className='clock'+(!game.finished&&g.turn()===c?' active':'');t.textContent=timeString(game.remaining[c]);el.append(t)}
 }
}
function boardSquares(){
 let ori=game.orientation,files=ori==='w'?'abcdefgh':'hgfedcba',ranks=ori==='w'?'87654321':'12345678';
 return [...ranks].flatMap(r=>[...files].map(f=>f+r));
}
function render(){
 if(!game)return;
 let g=game.g,b=$('board'),squares=boardSquares(),legal=selected&&!game.finished?g.moves({square:selected,verbose:true}):[],last=g.history({verbose:true}).slice(-1)[0];
 const frag=document.createDocumentFragment();
 for(let i=0;i<64;i++){
  const sq=squares[i],p=g.get(sq),el=document.createElement('button'),file=sq.charCodeAt(0)-97,rank=+sq[1];
  el.className='sq '+((file+rank)%2?'dark':'light');el.dataset.square=sq;el.setAttribute('role','gridcell');
  el.setAttribute('aria-label',sq+(p?' '+colorName(p.color)+' '+({p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}[p.type]):''));
  if(p){el.innerHTML=pieceSVG(p.type,p.color);el.classList.add('occupied')}
  if(selected===sq)el.classList.add('selected');
  if(profile.settings['Legal Move Indicators']&&legal.some(m=>m.to===sq))el.classList.add('legal');
  if(profile.settings['Highlight Last Move']&&last&&[last.from,last.to].includes(sq))el.classList.add('last');
  if(profile.settings['Show Check']&&p?.type==='k'&&p.color===g.turn()&&g.isCheck())el.classList.add('checked');
  if(profile.settings['Board Coordinates']){
   if(i%8===0){let s=document.createElement('span');s.className='coord rank';s.textContent=sq[1];el.append(s)}
   if(i>=56){let s=document.createElement('span');s.className='coord file';s.textContent=sq[0];el.append(s)}
  }
  frag.append(el);
 }
 b.replaceChildren(frag);renderPlayers();renderMoves();
 if(!game.finished&&game.mode!=='review')$('status').textContent=game.thinking?'Bot is thinking…':colorName(g.turn())+' to move'+(g.isCheck()?' · Check':'');
 let hist=g.history({verbose:true}),capt={w:[],b:[]};
 for(let m of hist)if(m.captured)capt[m.color].push(pieceSVG(m.captured,opposite(m.color)));
 $('captured').innerHTML=['w','b'].map(c=>'<div class="captureRow"><b>'+colorName(c)+'</b> '+capt[c].join('')+'</div>').join('');
 if(game.mode!=='review'&&!game.finished&&!game.thinking){
  const turnAllowed=game.mode==='local'||g.turn()===game.playerColor;
  $('claim').hidden=!turnAllowed||claimOptions(g,game.counts).length===0;
 }else $('claim').hidden=true;
}
function renderMoves(){
 let moves=game.mode==='review'?review?.moves||[]:game.g.history(),box=$('moves');box.replaceChildren();
 for(let i=0;i<moves.length;i++){
  if(i%2===0){let n=document.createElement('span');n.textContent=Math.floor(i/2+1)+'. ';box.append(n)}
  let b=document.createElement('button');b.textContent=moves[i];
  if(game.mode==='review'){b.className=review.pos===i+1?'current':'';b.onclick=()=>navigate(i+1)}else b.disabled=true;
  box.append(b,' ');
 }
 box.scrollTop=box.scrollHeight;
}
function allowed(){return game&&screen==='game'&&!game.finished&&!game.thinking&&game.mode!=='review'&&(game.mode==='local'||game.g.turn()===game.playerColor)}
let pointer=null;
$('board').addEventListener('pointerdown',e=>{
 if(!allowed()||e.button!==0)return;let sq=e.target.closest('[data-square]')?.dataset.square;if(!sq)return;
 pointer={id:e.pointerId,sq,x:e.clientX,y:e.clientY};$('board').setPointerCapture(e.pointerId);e.preventDefault();
});
$('board').addEventListener('pointerup',e=>{
 if(!pointer||pointer.id!==e.pointerId)return;let start=pointer.sq;pointer=null;
 let end=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]')?.dataset.square;
 if(!end||!allowed())return;
 if(start!==end&&game.g.get(start)?.color===game.g.turn()){selected=start;void tap(end)}else void tap(end);
});
for(const type of ['pointercancel','lostpointercapture'])$('board').addEventListener(type,()=>pointer=null);
window.addEventListener('blur',()=>pointer=null);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pointer=null});
$('board').addEventListener('click',e=>{if(e.detail!==0||!allowed())return;let s=e.target.closest('[data-square]')?.dataset.square;if(s)void tap(s)});
async function tap(s){
 if(!allowed())return;let g=game.g;
 if(selected&&g.moves({square:selected,verbose:true}).some(m=>m.to===s)){
  let from=selected,move={from,to:s},tag=serial;
  if(g.get(from)?.type==='p'&&/[18]$/.test(s)){
   let p=await modal('Promote pawn','Choose your new piece.',[['Queen','q'],['Rook','r'],['Bishop','b'],['Knight','n'],['Cancel',null]]);
   if(!p||tag!==serial||game.finished)return;move.promotion=p;
  }
  await playMove(move);return;
 }
 selected=g.get(s)?.color===g.turn()?s:null;render();
}
async function playMove(move){
 if(!game||game.finished||!settleClock())return;
 const before=game.g.fen();
 let m;try{m=game.g.move(move)}catch{return}
 clearLiveBadge();
 selected=null;addPosition(game.g,game.counts);game.tickAt=Date.now();
 effect(game.g.isCheck()?'check':m.captured?'capture':'move');
 const result=automaticResult(game.g,game.counts);
 liveReview?.submit({game,before,after:game.g.fen(),move:m.san,to:m.to,ply:game.g.history().length});
 if(game.mode==='bot'&&!result){
  const byBot=m.color!==game.playerColor;
  if(byBot)voiceCount++;
  const event=moveVoiceEvent({byBot,check:game.g.isCheck(),capture:m.captured,ply:voiceCount,finished:!!result});
  if(event)say(event);
 }
 render();
 if(result){await finish(result.winner,result.reason);return}
 if(game.mode==='bot'&&game.g.turn()!==game.playerColor)void botTurn();
}
async function botTurn(){
 let current=game,tag=serial;if(!current||current.finished||current.mode!=='bot'||current.g.turn()===current.playerColor)return;
 current.thinking=true;render();let start=performance.now(),chosen,probe;
 const deadline=setTimeout(()=>engine?.close(),5900);
 try{
  probe=await engine.search(current.g.fen(),400,3);
  if(tag!==serial||current.finished)return;
  current.lastEval=probe.lines[0]?.score;
  let seconds=complexity(current.g,probe),remaining=Math.max(100,seconds*1000-(performance.now()-start));
  let elo=[null,null,null,null,null,1625,2000,2500][current.bot];
  let search=await engine.search(current.g.fen(),Math.min(5700,Math.floor(remaining)),elo?1:5,elo);
  chosen=chooseBotMove(current.g,search,current.bot);
 }catch(e){if(tag!==serial||current.finished)return;notice('Engine unavailable. A legal fallback move will be played.');chosen=chooseBotMove(current.g,probe,current.bot);engine?.close();engine=new Engine()}
 finally{clearTimeout(deadline)}
 let delay=Math.max(0,2000-(performance.now()-start));if(delay)await new Promise(r=>setTimeout(r,delay));
 if(tag!==serial||current.finished)return;current.thinking=false;if(chosen)await playMove({from:chosen.from,to:chosen.to,promotion:chosen.promotion});
}
async function finish(winner,reason){
 if(!game||game.finished)return;
 const current=game;current.finished=true;current.thinking=false;serial++;clearInterval(clockTimer);engine?.close();engine=null;
 if($('modal').open)$('modal').close();
 selected=null;
 const result={id:current.id,mode:current.mode,playerColor:current.playerColor,botIndex:current.bot,
  botBR:current.mode==='bot'?BOTS[current.bot][1]:null,bot:current.mode==='bot'?BOTS[current.bot][0]:null,
  players:current.players,localBR:current.localBR,minutes:current.minutes,winner,reason,
  date:new Date().toISOString(),moves:current.g.history(),pgn:current.g.pgn()};
 $('matchActions').hidden=true;$('exitGame').hidden=false;
 render();
 const outcome=winner==='d'?'Draw':colorName(winner)+' wins';
 $('status').textContent=reason+' · '+outcome;
 if(current.mode==='bot'){
  const won=winner===current.playerColor,lost=winner===opposite(current.playerColor);
  say(reason==='Checkmate'&&won&&VOICES[BOTS[current.bot][0]]?.mate?.length?'mate':won?'loss':lost?'win':'draw');
  effect(won?'win':lost?'loss':'check');
  if(won&&current.bot===7)confetti();
 }
 try{
  const saved=await saveGame(result);profile=saved.profile;rating();
  $('status').textContent=reason+' · '+outcome+' · '+(saved.change>=0?'+':'')+saved.change+' BR';
  if(current.mode==='bot'&&winner===current.playerColor&&current.bot<7)notice(BOTS[current.bot+1][0]+' unlocked!');
 }catch(e){notice('Game could not be saved. Check browser storage. '+e.message)}
}
function confetti(){
 const box=$('confetti');box.replaceChildren();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<90;i++){let x=document.createElement('i');x.className='confetto';x.style.left=Math.random()*100+'%';x.style.background=['#efbd70','#b84c36','#73a65a','#fff0d6'][i%4];x.style.animationDelay=Math.random()*1.1+'s';box.append(x)}
 setTimeout(()=>box.replaceChildren(),4500);
}
$('resign').onclick=async()=>{
 if(!game||game.finished||!settleClock())return;
 const current=game,loser=current.mode==='bot'?current.playerColor:current.g.turn();
 if(await modal('Resign game?','This will end the game.',[['Resign',true],['Cancel',false]])&&game===current&&!current.finished&&settleClock())await finish(canPossiblyMate(current.g,opposite(loser))?opposite(loser):'d','Resignation');
};
$('offer').onclick=async()=>{
 if(!allowed()||!settleClock())return;
 let current=game;
 if(current.mode==='local'){
  let accept=await modal('Draw offered','The other player can accept or decline.',[['Accept draw',true],['Decline',false]]);
  if(game===current&&!current.finished&&settleClock()&&accept)await finish('d','Agreement');
  return;
 }
 let e=new Engine(),score=null;
 try{await e.init();let r=await e.search(current.g.fen(),550,1);score=scoreValue(r.lines[0]?.score)*(current.g.turn()===opposite(current.playerColor)?1:-1)}
 catch{}finally{e.close()}
 if(game!==current||current.finished)return;
 let stubborn=[.05,.1,.15,.25,.65,.25,.08,.23][current.bot];
 let probability=score===null?.2:score>180?.04:score< -180?.85: .45;
 probability=Math.max(.02,Math.min(.95,probability*(1-stubborn)));
 if(Math.random()<probability){say('draw');await finish('d','Agreement')}
 else{say('draw');notice('Draw offer declined.')}
};
$('claim').onclick=async()=>{
 if(!allowed()||!settleClock())return;let current=game,opts=claimOptions(current.g,current.counts);
 if(!opts.length)return;
 let choice=await modal('Claim a draw','Choose a valid claim. An intended move is recorded as a claim only.',[...opts.map((o,i)=>[o.reason+(o.move?' · '+o.move:''),i]),['Cancel',null]]);
 if(choice!==null&&game===current&&!current.finished&&settleClock())await finish('d',opts[choice].reason+(opts[choice].move?' · intended '+opts[choice].move:''));
};
$('sound').onclick=async()=>{
 let settings={...profile.settings},on=settings['Sound Effects']||settings.Music||settings['Bot Voices'];
 if(on){mutedSnapshot={Music:settings.Music,'Sound Effects':settings['Sound Effects'],'Bot Voices':settings['Bot Voices']};Object.assign(settings,{Music:false,'Sound Effects':false,'Bot Voices':false})}
 else Object.assign(settings,mutedSnapshot||{Music:true,'Sound Effects':true,'Bot Voices':true});
 try{profile=await setSettings(settings);audioSettings();notice(on?'Audio muted.':'Audio enabled.')}catch(e){notice('Could not save audio settings.')}
};
$('exitGame').onclick=()=>{
 stopLiveReview();stopMiniSpeech();voicePlayer.stop();if('speechSynthesis' in window)speechSynthesis.cancel();
 if(reviewEngine){reviewEngine.close();reviewEngine=null}
 if(engine){engine.close();engine=null}
 serial++;game=null;review=null;notice('');show('menu');
};
async function renderHistory(){
 const box=$('records');box.replaceChildren();let games;
 try{games=await listGames()}catch(e){box.textContent='History could not be loaded.';return}
 if(!games.length){box.textContent='No saved games yet. Finish a game to add it here.';return}
 for(const h of games){
  let row=document.createElement('div'),detail=document.createElement('div'),title=document.createElement('strong'),sub=document.createElement('small'),b=document.createElement('button');
  row.className='record';title.textContent=h.bot||h.botName||(h.mode==='bot'?'Bot game':'Local Multiplayer');
  sub.textContent=(h.winner==='d'?'Draw':h.winner==='w'?'White wins':h.winner==='b'?'Black wins':h.winner||'')+' · '+(h.reason||h.why||'')+' · '+new Date(h.date).toLocaleDateString();
  detail.append(title,sub);b.textContent='Analyze Game';b.className='primary';b.onclick=()=>void analyzeGame(h);row.append(detail,b);box.append(row);
 }
}
function gameMoves(h){
 if(Array.isArray(h.moves))return h.moves;
 let c=new Chess();c.loadPgn(h.pgn||'');return c.history();
}
function invertScore(s){return s?{type:s.type,value:-s.value}:null}
function sanFor(fen,uci){
 try{let c=new Chess(fen);return c.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]}).san}catch{return '—'}
}
function loadBook(){
 if(!bookPromise)bookPromise=fetch(asset('openings.json')).then(r=>{if(!r.ok)throw Error('Opening database unavailable');return r.json()}).catch(()=>({}));
 return bookPromise;
}
async function analyzeGame(h){
 let moves;try{moves=gameMoves(h)}catch{notice('This saved game could not be read.');return}
 if(!moves.length){notice('This game has no moves to analyze.');return}
 let tag=++serial;
 review={moves,rows:[],positions:[],pos:0,loading:true,record:h};
 game={mode:'review',g:new Chess(),orientation:'w',finished:true};
 $('gameMode').textContent='GAME REVIEW';$('matchActions').hidden=true;$('reviewControls').hidden=false;$('exitGame').hidden=false;$('voiceText').hidden=true;
 $('reviewSummary').replaceChildren();$('explanation').textContent='Analyzing saved game…';$('evaluation').textContent='Loading Stockfish…';show('game');render();
 let e=new Engine();reviewEngine=e;
 try{
  let [book]=await Promise.all([loadBook(),e.init()]);let c=new Chess();review.positions.push(c.fen());
  for(let i=0;i<moves.length;i++){
   if(tag!==serial)return;
   $('evaluation').textContent='Analyzing '+(i+1)+' / '+moves.length;
   let fen=c.fen(),color=c.turn(),legalCount=c.moves().length;
   let before=await e.search(fen,400,2);if(tag!==serial)return;
   let m=c.move(moves[i]),afterFen=c.fen(),after;
   if(c.isCheckmate())after={lines:[{score:{type:'mate',value:0}}]};
   else if(c.isStalemate()||c.isInsufficientMaterial())after={lines:[{score:{type:'cp',value:0}}]};
   else after=await e.search(afterFen,400,1);
   if(tag!==serial)return;
   let best=before.lines[0]?.score||{type:'cp',value:0},played=c.isCheckmate()?{type:'mate',value:1}:invertScore(after.lines[0]?.score)||{type:'cp',value:0};
   let bestMove=sanFor(fen,before.move),known=i<24?book[positionKey(c)]:null;
   let classification=classify({best,played,bestMove,move:m.san,second:before.lines[1]?.score,position:fen,book:known});
   review.rows.push({color,move:m.san,best,played,bestMove,bestUci:before.move,classification,book:known,legalCount,capture:m.captured,position:fen,bestLine:engineLine(fen,before.lines[0]?.pv)});
   review.positions.push(afterFen);
   drawGraph();
  }
  review.loading=false;renderSummary();navigate(0);
 }catch(err){
  if(tag===serial){review.loading=false;$('evaluation').textContent='Analysis could not finish. '+err.message;notice('Analysis was interrupted.')}
 }finally{e.close();if(reviewEngine===e)reviewEngine=null}
}
function navigate(n){
 if(!review||!game||game.mode!=='review')return;
 review.pos=Math.max(0,Math.min(review.moves.length,n));let c=new Chess();
 for(const m of review.moves.slice(0,review.pos))c.move(m);
 game.g=c;selected=null;render();
 $('status').textContent='Review · '+review.pos+' / '+review.moves.length;
 const row=review.rows[review.pos-1],next=review.rows[review.pos];
 let value=row?(row.color==='w'?scoreValue(row.played):-scoreValue(row.played)):0;
 let label=row?.played.type==='mate'?'Mate evaluation':(value/100).toFixed(2);
 $('evaluation').replaceChildren();
 let caption=document.createElement('p');caption.textContent='White perspective · '+label;
 let bar=document.createElement('div'),fill=document.createElement('span');bar.className='bar';
 fill.style.width=(50+45*Math.tanh(value/350))+'%';bar.append(fill);$('evaluation').append(caption,bar);
 $('explanation').textContent=moveExplanation(row)+(row?' · '+CLASS_NAMES[row.classification]:'');
 $('arrows').replaceChildren();
 if(next?.bestUci&&next.bestUci.length>=4)drawArrow(next.bestUci.slice(0,2),next.bestUci.slice(2,4));
 drawGraph();
}
function drawArrow(from,to){
 const sqs=boardSquares(),a=sqs.indexOf(from),b=sqs.indexOf(to);if(a<0||b<0)return;
 const x=a%8+.5,y=Math.floor(a/8)+.5,X=b%8+.5,Y=Math.floor(b/8)+.5;
 const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
 let endX=X-ux*.18,endY=Y-uy*.18,bx=endX-ux*.48,by=endY-uy*.48;
 $('arrows').innerHTML='<line x1="'+x+'" y1="'+y+'" x2="'+bx+'" y2="'+by+'" stroke="#36c89c" stroke-width=".19" stroke-linecap="round" opacity=".8"/><polygon points="'+endX+','+endY+' '+(bx-uy*.29)+','+(by+ux*.29)+' '+(bx+uy*.29)+','+(by-ux*.29)+'" fill="#36c89c" opacity=".85"/>';
}
function drawGraph(){
 if(!review)return;let canvas=$('graph'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#37241a';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#866448';ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();
 const x=i=>12+(w-24)*i/Math.max(1,review.moves.length),y=v=>h/2-(h/2-12)*Math.tanh(v/350);
 ctx.strokeStyle='#efbd70';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x(0),y(0));
 review.rows.forEach((r,i)=>ctx.lineTo(x(i+1),y(scoreValue(r.played)*(r.color==='w'?1:-1))));ctx.stroke();
 ctx.strokeStyle='#76bc9e';ctx.beginPath();ctx.moveTo(x(review.pos),0);ctx.lineTo(x(review.pos),h);ctx.stroke();
}
function renderSummary(){
 let root=$('reviewSummary');root.replaceChildren();let h=document.createElement('h3');h.textContent='Game Review';root.append(h);
 for(const c of ['w','b']){
  let m=reviewMetrics(review.rows,c),title=document.createElement('h3'),p=document.createElement('p');
  title.textContent=colorName(c);p.textContent='Quality '+m.quality+'% · Estimated Performance '+m.performance+' BR / '+m.performance*2.5+' Elo';root.append(title,p);
  CLASS_NAMES.forEach((n,i)=>{
   let r=document.createElement('div'),label=document.createElement('span'),count=document.createElement('strong');r.className='summary-row';
   if(CLASS_ICONS[n]){let img=document.createElement('img');img.src=asset(CLASS_ICONS[n]);img.alt='';img.className='class-icon';label.append(img)}
   else{let sw=document.createElement('i');sw.className='swatch';sw.style.background=CLASS_COLORS[i];label.append(sw)}
   label.append(n);count.textContent=m.counts[i];r.append(label,count);root.append(r);
  });
 }
 let note=document.createElement('small');note.textContent='Performance is an estimate based on move quality and position complexity.';root.append(note);
}
$('first').onclick=()=>navigate(0);$('previous').onclick=()=>navigate(review.pos-1);
$('next').onclick=()=>navigate(review.pos+1);$('last').onclick=()=>navigate(review.moves.length);
$('graph').onclick=e=>{
 if(!review)return;let rect=e.currentTarget.getBoundingClientRect();navigate(Math.round((e.clientX-rect.left)/rect.width*review.moves.length));
};
document.addEventListener('keydown',e=>{
 if(screen!=='game'||game?.mode!=='review'||$('modal').open)return;
 if(e.key==='ArrowLeft'){e.preventDefault();navigate(review.pos-1)}
 if(e.key==='ArrowRight'){e.preventDefault();navigate(review.pos+1)}
});
$('licenses').onclick=async()=>{
 $('licenseDialog').showModal();$('licenseText').textContent='Loading licenses…';
 try{
  let names=['STOCKFISH-LICENSE.txt','CHESSJS-LICENSE.txt','OPENINGS-LICENSE.txt'];
  let texts=await Promise.all(names.map(n=>fetch(asset(n)).then(r=>r.text())));
  $('licenseText').textContent=texts.map((t,i)=>names[i]+'\n'+t).join('\n\n');
 }catch{$('licenseText').textContent='License text could not be loaded.'}
};
async function init(){
 initMilitaryChess({show,settings:()=>profile?.settings,bots:BOTS,asset});
 try{profile=await openStore();rating();audioSettings();show('menu')}
 catch(e){notice('Storage is unavailable. BurgerChess needs browser storage to preserve progress. '+e.message)}
}
void init();

