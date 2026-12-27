import {TYPES, LABELS, square, coordinate, newGame, legalMoves, protectedAt, playMove, resign, loadGame, saveGame} from "./engine.mjs?v=3";
import {chooseBotMove, models, botOutcome, repeatLoss} from "./bot.mjs?v=100";

const symbols = {
  soldier:'<path d="M12 38c0-15 8-24 20-24s20 9 20 24l5 4v5H7v-5z"/><path d="M12 39h40"/>',
  elite:'<path d="M12 38c0-15 8-24 20-24s20 9 20 24l5 4v5H7v-5z"/><path d="m32 18 2.4 6 6.5.5-5 4.3 1.5 6.2-5.4-3.5-5.4 3.5 1.5-6.2-5-4.3 6.5-.5z" fill="var(--disc)" stroke="none"/>',
  medic:'<path d="M12 38c0-15 8-24 20-24s20 9 20 24l5 4v5H7v-5z"/><path d="M29 20h6v5h5v6h-5v5h-6v-5h-5v-6h5z" fill="var(--disc)" stroke="none"/>',
  tank:'<path d="M7 36h48l4 7-5 9H12l-6-8zM15 35l5-12h22l7 12zM42 25h18v5H42z"/><g fill="var(--disc)" stroke="none"><circle cx="18" cy="44" r="4"/><circle cx="32" cy="44" r="4"/><circle cx="46" cy="44" r="4"/></g>',
  truck:'<path d="M5 23h32v19H5zM38 27h13l9 10v8H38z"/><path d="M43 30h7l5 7H43z" fill="var(--disc)" stroke="none"/><g><circle cx="16" cy="46" r="6"/><circle cx="48" cy="46" r="6"/></g>',
  artillery:'<path d="m26 34 27-22 5 5-24 25zM23 39 8 49l2 4 22-8z"/><circle cx="30" cy="43" r="10"/><circle cx="30" cy="43" r="4" fill="var(--disc)" stroke="none"/>'
};
export function symbol(type) {
  return '<svg viewBox="0 0 64 64" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+symbols[type]+'</svg>';
}
const descriptions = {
  soldier:"Move or capture one or two forward, one diagonally forward, or one sideways. The square directly ahead must be empty for a two-square move. Two-square moves are available throughout the game. Soldiers never move backward.",
  elite:"Move or capture one to three squares in any of eight directions. Intervening pieces block the path.",
  medic:"Move or capture one forward, two forward, two forward and one sideways, one sideways, or one backward. Two-forward moves require the square directly ahead to be empty. Protection covers all eight neighboring squares for friendly pieces other than Medics. Protected pieces cannot be captured, even by Artillery.",
  tank:"Move or capture one to five squares forward, one backward, one sideways, or one diagonally in any direction. Intervening pieces block the path.",
  truck:"Move or capture one to five squares sideways or one to two squares forward or backward. No diagonal movement. Intervening pieces block the path.",
  artillery:"Move or capture any distance forward or diagonally forward to the board edge. Move or capture one square sideways, backward or diagonally backward. The first piece blocks the path. Artillery must land on the enemy's square to capture and cannot capture Medic-protected pieces."
};
function diagram(type) {
  if(type==="artillery"){
    const center=square("E3"), board=Array(100).fill(null);
    board[center]={side:"blue",type};
    const targets=new Set(legalMoves(board,center).map(m=>m.to));
    let cells="";
    for(let row=9;row>=0;row--)for(let col=0;col<10;col++){
      const i=row*10+col, dx=col-4, dy=row-2;
      const arrow=dy>0?(dx<0?"↖":dx>0?"↗":"↑"):dy<0?(dx<0?"↙":dx>0?"↘":"↓"):dx<0?"←":"→";
      cells+='<span class="mc-diag-'+(i===center?"origin":targets.has(i)?"both":"empty")+'">'+(i===center?"●":targets.has(i)?arrow:"")+'</span>';
    }
    return '<div class="mc-diagram mc-diagram-full" aria-label="Artillery moves and captures on a ten by ten board">'+cells+'</div>';
  }
  const center=square("E5"), board=Array(100).fill(null);
  board[center]={side:"blue",type};
  const moves=new Set(legalMoves(board,center).map(m=>m.to));
  const attacks=new Set();
  for(let i=0;i<100;i++){
    if(i===center)continue;
    board[i]={side:"red",type:"soldier"};
    if(legalMoves(board,center).some(m=>m.to===i&&m.attack))attacks.add(i);
    board[i]=null;
  }
  let cells="";
  for(let row=8;row>=2;row--)for(let col=1;col<=7;col++){
    const i=row*10+col, adjacent=Math.max(Math.abs(col-4),Math.abs(row-4))===1;
    const cls=i===center?"origin":moves.has(i)&&attacks.has(i)?"both":moves.has(i)?"move":attacks.has(i)?"attack":type==="medic"&&adjacent?"shield":"empty";
    cells+='<span class="mc-diag-'+cls+'">'+(i===center?"●":cls==="shield"?"🛡":"")+'</span>';
  }
  return '<div class="mc-diagram" aria-label="Movement diagram">'+cells+'</div>';
}
export function initMilitaryChess({show, settings, bots, asset}) {
  const $=id=>document.getElementById(id);
  let state=null, selected=null, rulesReturn="special", pending=null, pointer=null;
  let mode="local", botIndex=0, matchBot=0, playerSide="blue", active=false, botTimer=null;
  // The classic roster stays untouched. Save a stable id for new military matches.
  const legacyBots=bots;
  const extra={
    ONION:"Please be kind to my little soldiers!",
    PICKLE:"Great. Another battlefield.",
    TOMATO:"Is it too late to hide?",
    BAKER:"Every move, measured to perfection.",
    "MR GENERAL":"Ten thousand training games. Your move."
  };
  bots=models.map(({name,br})=>legacyBots.find(row=>row[0]===name)||
    [name,br,'military-chess/'+name.toLowerCase().replaceAll(' ','-'),extra[name]]);
  const botKey="burgerchess.military.bot.v1";
  const botStorage={
    getItem:()=>localStorage.getItem(botKey),
    setItem:(_,value)=>localStorage.setItem(botKey,value)
  };
  function storedBot(){
    try{
      const meta=JSON.parse(localStorage.getItem(botKey));
      const game=loadGame(botStorage);
      const id=meta?.militaryId??legacyBots[meta?.botIndex]?.[2];
      const index=bots.findIndex(row=>row[2]===id);
      if(game&&meta?.militaryId&&!game.result)game.result=botOutcome(game);
      return game&&index>=0
        ?{game,index,side:meta.playerSide==="red"?"red":"blue"}:null;
    }catch{return null}
  }
  function stopBot(){active=false;clearTimeout(botTimer);botTimer=null;}
  function scheduleBot(){
    clearTimeout(botTimer);
    if(!active||mode!=="bot"||!state||state.result||state.turn===playerSide)return;
    botTimer=setTimeout(()=>{
      if(!active||mode!=="bot"||state.result||state.turn===playerSide)return;
      const move=chooseBotMove(state,matchBot);
      if(move)commitMove(move.from,move.to);
    },180);
  }
  function renderBotChoice(){
    const [name,br,pic,style]=bots[botIndex];
    $("mc-portrait").src=asset(pic+".webp");$("mc-portrait").alt=name;
    $("mc-bot-name").textContent=name;
    $("mc-bot-rating").textContent=br+" BR · Gen "+models[botIndex].gen;
    $("mc-bot-style").textContent=style;
    const saved=storedBot();
    $("mc-start-bot").textContent=saved&&!saved.game.result&&saved.index===botIndex&&saved.side===$("mc-player-side").value?"Resume game":"Play against bot";
  }
  $("mc-bots").onclick=()=>{const saved=storedBot();botIndex=saved?.index??0;$("mc-player-side").value=saved?.side??"blue";renderBotChoice();show("militaryBots")};
  $("mc-player-side").onchange=renderBotChoice;
  $("mc-bots-back").onclick=()=>show("special");
  $("mc-prev-bot").onclick=()=>{botIndex=(botIndex+bots.length-1)%bots.length;renderBotChoice()};
  $("mc-next-bot").onclick=()=>{botIndex=(botIndex+1)%bots.length;renderBotChoice()};
  $("mc-start-bot").onclick=()=>{
    const index=botIndex, side=$("mc-player-side").value, saved=storedBot();
    if(saved&&!saved.game.result&&(saved.index!==index||saved.side!==side)){
      confirmAction("Start a new match?","Your unfinished Military Chess bot match will be replaced.",()=>startBotMatch(index,true,side));
    }else startBotMatch(index,!saved||!!saved.game.result,side);
  };
  function startBotMatch(index,fresh,side=playerSide){
    mode="bot";matchBot=index;playerSide=side;
    state=(!fresh&&storedBot()?.game)||newGame();
    selected=null;pointer=null;active=true;persist();show("military");render();scheduleBot();
  }
  const dialog=$("mc-dialog");
  function confirmAction(title,message,action){
    $("mc-dialog-title").textContent=title;
    $("mc-dialog-text").textContent=message;
    pending=action;
    dialog.showModal();
  }
  $("mc-confirm").onclick=()=>{const fn=pending;pending=null;dialog.close();fn?.()};
  $("mc-cancel").onclick=()=>{pending=null;dialog.close()};
  dialog.addEventListener("close",()=>{if(!dialog.open)pending=null});
  function stored(){try{return loadGame(localStorage)}catch{return null}}
  function persist(){
    let ok=false;
    try{ok=mode==="bot"?saveGame(botStorage,{...state,botIndex:matchBot,militaryId:bots[matchBot][2],playerSide}):saveGame(localStorage,state)}catch{}
    $("mc-save-status").textContent=ok?"Saved on this device":"Storage unavailable · progress is temporary";
  }
  function tone(freq=440){
    if(!settings()?.["Sound Effects"])return;
    try{
      const ctx=tone.context??=new AudioContext(), oscillator=ctx.createOscillator(), gain=ctx.createGain();
      if(ctx.state==="suspended")void ctx.resume();
      oscillator.type="sine";oscillator.frequency.value=freq;
      gain.gain.setValueAtTime(.035,ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.085);
      oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start();oscillator.stop(ctx.currentTime+.09);
    }catch{}
  }
  function start(fresh=false){
    stopBot();mode="local";
    state=(!fresh&&stored())||newGame();
    selected=null;pointer=null;persist();show("military");render();
  }
  function newMatch(){
    const saved=stored();
    if(saved&&!saved.result){
      confirmAction("Start a new match?","Your unfinished Military Chess match will be replaced.",()=>start(true));
    }else start(true);
  }
  function openRules(from){stopBot();rulesReturn=from;show("militaryRules");}
  $("mc-play").onclick=()=>{
    const saved=stored();
    if(saved&&!saved.result)start(false);else start(true);
  };
  $("mc-new").onclick=newMatch;
  $("mc-rules").onclick=()=>openRules("special");
  $("mc-in-game-rules").onclick=()=>openRules("military");
  $("mc-rules-back").onclick=()=>{show(rulesReturn);if(rulesReturn==="military"){active=true;render();scheduleBot()}};
  $("mc-restart").onclick=()=>{
    if(mode==="bot")confirmAction("Restart match?","Your current bot match will be replaced.",()=>{stopBot();startBotMatch(matchBot,true,playerSide)});
    else newMatch();
  };
  $("mc-resign").onclick=()=>confirmAction("Resign?","The opponent will win this match.",()=>{
    stopBot();
    state=resign(state,mode==="bot"?playerSide:state.turn);selected=null;persist();render();celebrate();tone(220);
  });
  $("mc-leave").onclick=()=>confirmAction("Leave Military Chess?","Your match will be saved on this device.",()=>{
    stopBot();persist();selected=null;pointer=null;show("special");
  });
  function act(index){
    if(!state||state.result||(mode==="bot"&&state.turn!==playerSide)||index<0||index>=100)return;
    const piece=state.board[index];
    if(piece?.side===state.turn){
      selected=selected===index?null:index;tone(360);render();return;
    }
    if(selected===null)return;
    commitMove(selected,index);
  }
  function commitMove(from,index){
    const next=playMove(state,from,index);
    if(!next)return;
    const before=$("mc-board").querySelector('[data-square="'+from+'"]');
    const rect=before?.getBoundingClientRect();
    const pieceType=state.board[from].type, side=state.turn, entry=next.last;
    if(mode==="bot")next.result=botOutcome(next);
    state=next;selected=null;persist();render();
    animateMove(rect,from,index,pieceType,side,entry);
    tone(state.result?740:entry.captured?190:480);
    if(state.result)celebrate();else scheduleBot();
  }
  function animateMove(rect,from,to,type,side,entry){
    if(!rect||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const dest=$("mc-board").querySelector('[data-square="'+to+'"]')?.getBoundingClientRect();
    if(!dest)return;
    const ghost=document.createElement("span");
    ghost.className="mc-flying mc-disc "+side;
    ghost.innerHTML=symbol(type);
    Object.assign(ghost.style,{left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px"});
    document.body.append(ghost);
    const animation=ghost.animate([{transform:"translate(0,0)",opacity:1},{transform:"translate("+(dest.left-rect.left)+"px,"+(dest.top-rect.top)+"px)",opacity:1}],{duration:180,easing:"ease-out"});
    animation.finished.catch(()=>{}).finally(()=>ghost.remove());
    if(entry.captured){
      const burst=document.createElement("span");
      burst.className="mc-capture-burst";
      Object.assign(burst.style,{left:dest.left+"px",top:dest.top+"px",width:dest.width+"px",height:dest.height+"px"});
      document.body.append(burst);
      burst.animate([{opacity:.85,transform:"scale(.6)"},{opacity:0,transform:"scale(1.5)"}],{duration:280,easing:"ease-out"}).finished.catch(()=>{}).finally(()=>burst.remove());
    }
  }
  function celebrate(){
    if(matchMedia("(prefers-reduced-motion: reduce)").matches||!state?.result?.winner)return;
    const box=$("mc-confetti");box.replaceChildren();box.className=state.result.winner;
    for(let i=0;i<65;i++){
      const bit=document.createElement("i");
      bit.style.left=Math.random()*100+"%";bit.style.animationDelay=Math.random()*.7+"s";box.append(bit);
    }
    setTimeout(()=>box.replaceChildren(),3000);
  }
  function render(){
    if(!state)return;
    const board=$("mc-board"), focused=board.contains(document.activeElement)?document.activeElement?.dataset.square:null, fragment=document.createDocumentFragment();
    const options=new Map(selected===null?[]:legalMoves(state.board,selected).map(m=>[m.to,m]));
    const medicArea=new Set();
    if(selected!==null&&state.board[selected]?.type==="medic"){
      for(let i=0;i<100;i++)if(i!==selected&&Math.max(Math.abs(i%10-selected%10),Math.abs(Math.floor(i/10)-Math.floor(selected/10)))===1)medicArea.add(i);
    }
    for(let row=9;row>=0;row--)for(let col=0;col<10;col++){
      const i=row*10+col, piece=state.board[i], move=options.get(i), shield=protectedAt(state.board,i);
      const cell=document.createElement("button");
      cell.type="button";cell.dataset.square=i;cell.className="mc-cell "+((row+col)%2?"light":"dark");
      if(selected===i)cell.classList.add("selected");
      if(state.last&&(state.last.from===i||state.last.to===i))cell.classList.add("last");
      if(medicArea.has(i))cell.classList.add("protected-area");
      if(move)cell.classList.add(move.attack?"attack":"move");
      cell.setAttribute("aria-label",coordinate(i)+(piece?" "+piece.side+" "+LABELS[piece.type]:" empty")+(shield?" protected":"")+(move?move.attack?" attack":" move":""));
      cell.innerHTML='<span class="mc-coord">'+coordinate(i)+'</span>'+
        (piece?'<span class="mc-disc '+piece.side+'">'+symbol(piece.type)+'</span>':"")+
        (shield?'<span class="mc-shield" aria-hidden="true">🛡</span>':"")+
        (move?'<span class="mc-target" aria-hidden="true"></span>':"");
      fragment.append(cell);
    }
    board.replaceChildren(fragment);
    if(focused!=null)board.querySelector('[data-square="'+focused+'"]')?.focus({preventScroll:true});
    const winner=state.result?.winner;
    $("mc-mode-label").textContent=mode==="bot"?"BURGERCHESS · VS "+bots[matchBot][0]+" · GEN "+models[matchBot].gen:"BURGERCHESS · LOCAL MULTIPLAYER";
    $("mc-red-name").textContent=mode==="bot"&&playerSide==="blue"?bots[matchBot][0]:"Red";
    $("mc-blue-name").textContent=mode==="bot"&&playerSide==="red"?bots[matchBot][0]:"Blue";
    $("mc-turn").textContent=state.result?(winner?winner.toUpperCase()+" WINS":"DRAW"):state.turn.toUpperCase()+" TO MOVE";
    $("mc-turn").className=state.result?"mc-turn":("mc-turn "+state.turn);
    const risk=mode==="bot"&&!state.result&&state.turn===playerSide&&state.history.length>=8
      ?state.history[state.history.length-4]:null;
    const warn=risk&&repeatLoss([...state.history,risk])&&state.board[risk.from]?.side===playerSide&&
      legalMoves(state.board,risk.from).some(m=>m.to===risk.to);
    $("mc-result").textContent=state.result?state.result.reason:warn?
      "Repeating "+coordinate(risk.from)+" → "+coordinate(risk.to)+" loses the match.":"";
    for(const side of ["blue","red"]){
      const own=state.board.filter(p=>p?.side===side);
      $("mc-"+side+"-count").textContent=own.length+" / 18";
      const captured=state.history.filter(m=>m.side===side&&m.captured).map(m=>m.captured);
      $("mc-"+side+"-captured").innerHTML=captured.length?captured.map(t=>'<span class="mc-mini" title="'+LABELS[t]+'">'+symbol(t)+'</span>').join(""):"—";
    }
    $("mc-history").replaceChildren(...state.history.map((m,i)=>{
      const line=document.createElement("li");
      line.textContent=(i+1)+". "+m.side+" · "+LABELS[m.type]+" "+coordinate(m.from)+(m.shot?" ⇢ ":m.captured?" × ":" → ")+coordinate(m.to)+(m.shot?" (legacy shot)":"");
      return line;
    }));
    $("mc-resign").disabled=!!state.result;
  }
  const board=$("mc-board");
  board.addEventListener("pointerdown",e=>{
    if(e.button!==0||pointer!==null||(mode==="bot"&&state?.turn!==playerSide))return;
    const cell=e.target.closest("[data-square]");
    if(!cell)return;
    pointer={id:e.pointerId,from:Number(cell.dataset.square)};
    e.preventDefault();
    try{board.setPointerCapture(e.pointerId)}catch{}
  });
  board.addEventListener("pointerup",e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const from=pointer.from;pointer=null;
    const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-square]");
    if(!cell||!board.contains(cell))return;
    const to=Number(cell.dataset.square);
    if(from!==to&&state?.board[from]?.side===state.turn){selected=from;act(to);if(selected===from)render();}
    else if(from===to)act(to);
  });
  for(const type of ["pointercancel","lostpointercapture"])board.addEventListener(type,()=>pointer=null);
  window.addEventListener("blur",()=>pointer=null);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pointer=null});
  board.addEventListener("keydown",e=>{
    const cell=e.target.closest("[data-square]");
    const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:10,ArrowDown:-10}[e.key];
    if(!cell||!offset)return;
    const from=Number(cell.dataset.square), to=from+offset;
    if(to<0||to>=100||Math.abs(offset)===1&&Math.floor(from/10)!==Math.floor(to/10))return;
    e.preventDefault();board.querySelector('[data-square="'+to+'"]')?.focus();
  });
  board.addEventListener("click",e=>{
    if(e.detail!==0)return;
    const cell=e.target.closest("[data-square]");if(cell)act(Number(cell.dataset.square));
  });
  $("mc-guide").innerHTML=TYPES.map(type=>'<article class="mc-guide-card"><div class="mc-guide-title"><span class="mc-disc blue">'+symbol(type)+'</span><h3>'+LABELS[type]+'</h3></div><p>'+descriptions[type]+'</p>'+diagram(type)+'</article>').join("");
  const cardIcon=$("mc-card-icon");
  cardIcon.innerHTML=["soldier","tank","artillery"].map(t=>'<span class="mc-disc blue">'+symbol(t)+'</span>').join("");
}

