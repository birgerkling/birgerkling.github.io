import {Chess} from './chess.js';
export const BOTS=[
 ['MINI POTATO',50,'mini-potato','A cheerful beginner.',0.02],
 ['CHEESE',100,'cheese','A friendly beginner.',0.07],
 ['BROCCO',200,'brocco','Curious and thoughtful.',0.16],
 ['BUN',350,'bun','Cool and relaxed.',0.32],
 ['BEEF',500,'beef','Competitive and aggressive.',0.49],
 ['BACON',650,'bacon','Tricky and tactical.',0.68],
 ['SENSEI CABBAGE',800,'sensei-cabbage','Patient and positional.',0.85],
 ['CHEF',1000,'chef','A balanced, powerful master.',1]
];
export const SETTINGS=['Music','Sound Effects','Bot Voices','Board Coordinates','Legal Move Indicators','Highlight Last Move','Show Check'];
export const CLASS_NAMES=['Chef’s Kiss','Grilled','Yummy','Tasty','Raw','Overcooked','Burnt','Recipe'];
export const CLASS_COLORS=['#168E92','#318B45','#83B64C','#A8AE72','#DFBD42','#E58732','#C93636','#97734E'];
export const opposite=c=>c==='w'?'b':'w';
export const colorName=c=>c==='w'?'White':'Black';
export function ratingChange(player,opponent,result,chef=false){
 if(chef)return [50,15,-1][result];
 const diff=(opponent-player)/Math.max(1,player);
 const row=diff<-.5?0:diff<-.2?1:diff<-.05?2:diff<=.05?3:diff<=.2?4:diff<=.5?5:6;
 return [[2,-5,-20],[5,-3,-15],[8,-1,-12],[10,0,-10],[12,1,-8],[15,3,-5],[20,5,-2]][row][result];
}
// The account owner is the only local player whose rating is persisted.
export function gameRatingChange(profileBR,game){
 if(game.mode!=='bot'&&game.mode!=='local')return 0;
 const color=game.playerColor;
 if(!['w','b'].includes(color))throw Error('Missing account owner color');
 const opponent=game.mode==='bot'?game.botBR:game.localBR?.[opposite(color)];
 if(!Number.isFinite(opponent)||opponent<0)throw Error('Invalid opponent rating');
 const result=game.winner==='d'?1:game.winner===color?0:2;
 return ratingChange(profileBR,opponent,result,game.mode==='bot'&&game.botIndex===7);
}
export const positionKey=g=>g.fen().split(' ').slice(0,4).join(' ');
export const halfmoves=g=>Number(g.fen().split(' ')[4]);
export function rebuildCounts(moves,initial){let g=new Chess(initial),counts=new Map([[positionKey(g),1]]);for(const m of moves){g.move(m);let k=positionKey(g);counts.set(k,(counts.get(k)||0)+1)}return counts}
export function addPosition(g,counts){let k=positionKey(g);counts.set(k,(counts.get(k)||0)+1)}
export function automaticResult(g,counts){
 if(g.isCheckmate())return {winner:opposite(g.turn()),reason:'Checkmate'};
 if(g.isStalemate())return {winner:'d',reason:'Stalemate'};
 if(g.isInsufficientMaterial()||frozenPawnDead(g))return {winner:'d',reason:'Dead position'};
 if((counts.get(positionKey(g))||0)>=5)return {winner:'d',reason:'Fivefold repetition'};
 if(halfmoves(g)>=150)return {winner:'d',reason:'75-move rule'};
 return null;
}
// Prove a completely frozen pawn ending by overestimating king mobility.
// If neither king can reach a pawn capture, the pawn wall can never change.
export function frozenPawnDead(g){
 const board=g.board().flat().filter(Boolean);
 if(board.some(p=>!['k','p'].includes(p.type)))return false;
 const pawns=board.filter(p=>p.type==='p');if(!pawns.length)return false;
 const xy=s=>[s.charCodeAt(0)-97,Number(s[1])-1],key=(x,y)=>String.fromCharCode(97+x)+(y+1);
 const valid=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
 const occupied=new Map(pawns.map(p=>[p.square,p]));
 const attacks={w:new Set(),b:new Set()};
 for(const p of pawns){
  let [x,y]=xy(p.square),d=p.color==='w'?1:-1;
  if(valid(x,y+d)&&!occupied.has(key(x,y+d)))return false;
  for(const dx of [-1,1])if(valid(x+dx,y+d)){
   let sq=key(x+dx,y+d);attacks[p.color].add(sq);
   if(occupied.get(sq)?.color===opposite(p.color))return false;
  }
 }
 for(const color of ['w','b']){
  const king=board.find(p=>p.type==='k'&&p.color===color);if(!king)return false;
  const enemy=opposite(color),queue=[king.square],seen=new Set(queue);
  for(let i=0;i<queue.length;i++){
   let [x,y]=xy(queue[i]);
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    if(!dx&&!dy||!valid(x+dx,y+dy))continue;
    let sq=key(x+dx,y+dy);
    if(occupied.has(sq)){if(occupied.get(sq).color===enemy)return false;continue}
    if(attacks[enemy].has(sq)||seen.has(sq))continue;
    seen.add(sq);queue.push(sq);
   }
  }
 }
 return true;
}
export function claimOptions(g,counts){
 const reasons=(c,n)=>[...(n>=3?['Threefold repetition']:[]),...(halfmoves(c)>=100?['50-move rule']:[])];
 let out=reasons(g,counts.get(positionKey(g))||0).map(reason=>({reason}));
 for(const m of g.moves({verbose:true})){
  g.move(m);let r=reasons(g,(counts.get(positionKey(g))||0)+1);g.undo();
  for(const reason of r)out.push({reason,move:m.san});
 }
 return out;
}
// A bare king cannot mate. A lone minor cannot mate a bare king; opposing
// material can sometimes make a mating position possible.
export function canPossiblyMate(g,color){
 const all=g.board().flat().filter(Boolean),own=all.filter(p=>p.color===color&&p.type!=='k');
 if(!own.length)return false;
 const other=all.filter(p=>p.color!==color&&p.type!=='k');
 if(own.some(p=>['p','r','q'].includes(p.type)))return true;
 if(own.length===1&&other.length===0)return false;
 if(all.every(p=>p.type==='k'||p.type==='b')){
  const colors=new Set();
  for(const row of g.board())for(const p of row)if(p?.type==='b')colors.add((p.square.charCodeAt(0)+Number(p.square[1]))%2);
  return colors.size>1;
 }
 return true;
}
export function scoreValue(score){
 if(!score)return 0;
 return score.type==='mate' ? Math.sign(score.value||1)*(10000-Math.min(999,Math.abs(score.value))*10) : score.value;
}
export function classify({best,played,bestMove,move,second,position,book}){
 if(book)return 7;
 const b=scoreValue(best),p=scoreValue(played),loss=Math.max(0,b-p);
 let sacrifice=false;
 try{
  let c=new Chess(position),m=c.move(move);
  const values={p:1,n:3,b:3,r:5,q:9,k:0};
  if(m&&m.piece!=='k')sacrifice=c.moves({verbose:true}).some(r=>r.to===m.to&&r.captured===m.piece&&values[r.piece]<values[m.piece]);
 }catch{}
 if(move===bestMove&&sacrifice&&second&&b-scoreValue(second)>=150&&b>=120)return 0;
 if(move===bestMove)return 1;
 if(loss<=25)return 2;
 if(loss<=65)return 3;
 if(loss<=125)return 4;
 if(loss<=260)return 5;
 return 6;
}
// Convert only legal engine moves to SAN, stopping at the first invalid move.
export function engineLine(fen,pv,limit=4){
 if(!Array.isArray(pv))return [];
 try{
  const c=new Chess(fen),line=[];
  for(const uci of pv.slice(0,limit)){
   if(!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci))break;
   let move;
   try{move=c.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]})}catch{break}
   if(!move)break;
   line.push(move.san);
  }
  return line;
 }catch{return []}
}
export function moveExplanation(row){
 if(!row)return 'Starting position. Select a move to inspect it.';
 if(row.book)return 'Known opening position: '+row.book.name+' ('+row.book.eco+').';
 const loss=Math.max(0,scoreValue(row.best)-scoreValue(row.played));
 const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
 let facts=[];
 try{
  if(row.position){
   const c=new Chess(row.position),m=c.move(row.move);
   if(m?.captured)facts.push('It captures a '+names[m.captured]+'.');
   if(m&&c.isCheckmate())facts.push('It delivers checkmate.');
   else if(m&&c.isCheck())facts.push('It gives check.');
   if(m?.promotion)facts.push('The pawn promotes to a '+names[m.promotion]+'.');
  }
  if(!facts.length&&row.capture)facts.push('It captures a '+(names[row.capture]||row.capture)+'.');
 }catch{}
 const line=Array.isArray(row.bestLine)&&row.bestLine.length?' Engine line: '+row.bestLine.join(' ') +'.':'';
 if(row.move===row.bestMove){
  const verdict=row.classification===0?'Stockfish favors this material sacrifice and evaluates the position strongly.':'Stockfish preferred this move in its search.';
  return [verdict,...facts].join(' ')+line;
 }
 let verdict=row.best?.type==='mate'&&row.best.value>0&&row.played?.type!=='mate'
  ?'Stockfish found a mating continuation with '+row.bestMove+' that the played move missed.'
  :'Stockfish preferred '+row.bestMove+'. The evaluation fell by '+(loss/100).toFixed(2)+' pawns for the mover.';
 return [verdict,...facts].join(' ')+line;
}
export function reviewMetrics(rows,color){
 const list=rows.filter(r=>r.color===color),counts=Array(8).fill(0);
 if(!list.length)return {quality:0,performance:0,counts};
 let sum=0,weighted=0,weights=0;
 for(const r of list){
  counts[r.classification]++;
  const loss=Math.min(1000,Math.max(0,scoreValue(r.best)-scoreValue(r.played)));
  const quality=100*Math.exp(-loss/210);
  sum+=quality;
  const complexity=Math.min(1,Math.max(0,(r.legalCount-1)/30));
  const w=.55+complexity;
  weighted+=quality*w;weights+=w;
 }
 const quality=Math.round(sum/list.length);
 // Shrink short games toward a modest prior and reward complex decisions.
 const raw=weighted/weights,complex=list.reduce((s,r)=>s+Math.min(1,r.legalCount/30),0)/list.length;
 const estimate= Math.max(0,(raw-45)*19+complex*180);
 const reliability=Math.min(1,list.length/24);
 const performance=Math.round(200+(estimate-200)*reliability);
 return {quality,performance,counts};
}
