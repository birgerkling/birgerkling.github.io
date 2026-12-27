import {legalMoves, playMove} from './engine.mjs?v=3';

const values={soldier:100,elite:380,medic:280,tank:500,truck:260,artillery:450};
const opposite=side=>side==='blue'?'red':'blue';
// Advance, center control and exposure preferences for the eight opponents.
const styles=[
  [0.7,0.5,0.25],[0.8,0.7,0.4],[0.8,1.1,0.55],[0.9,0.9,0.65],
  [1.4,0.8,0.7],[1.0,1.3,0.95],[0.7,1.5,1.1],[1.1,1.2,1.2]
];
function allMoves(board,side){
  return board.flatMap((p,i)=>p?.side===side?legalMoves(board,i):[]);
}
function evaluate(board,side,level){
  const [advanceWeight,centerWeight]=styles[level];
  let score=0;
  for(let i=0;i<100;i++){
    const p=board[i];if(!p)continue;
    const row=Math.floor(i/10), col=i%10;
    const advance=p.side==='blue'?row:9-row;
    const center=4.5-Math.abs(4.5-col);
    const mobility=p.type==='artillery'?legalMoves(board,i).length*2:0;
    const position=advance*2*advanceWeight+center*2*centerWeight+mobility;
    score+=(p.side===side?1:-1)*(values[p.type]+position);
  }
  return score;
}
function exposure(board,side){
  const targets=new Set(allMoves(board,opposite(side)).filter(m=>m.attack).map(m=>m.to));
  let risk=0;
  for(const i of targets)if(board[i]?.side===side)risk+=values[board[i].type];
  return risk;
}
// Every bot uses legal moves. Higher levels examine replies and make fewer mistakes.
export function chooseBotMove(state,level,random=Math.random){
  if(state.result)return null;
  level=Math.max(0,Math.min(7,Math.floor(level)||0));
  const side=state.turn, enemy=opposite(side), strength=level/7;
  const moves=allMoves(state.board,side);if(!moves.length)return null;
  const ranked=moves.map(move=>{
    const next=playMove(state,move.from,move.to);
    const score=next.result?.winner===side?100000:evaluate(next.board,side,level)-exposure(next.board,side)*styles[level][2]*.55;
    return {move,next,score:score+(random()-.5)*(1-strength)*180};
  }).sort((a,b)=>b.score-a.score);
  if(ranked[0].next.result?.winner===side)return ranked[0].move;
  const shortlist=ranked.slice(0,Math.round(3+strength*9));
  for(const candidate of shortlist){
    if(candidate.next.result)continue;
    const replies=allMoves(candidate.next.board,enemy);
    let worst=Infinity;
    for(const reply of replies){
      const after=playMove(candidate.next,reply.from,reply.to);
      const score=after.result?.winner===enemy?-100000:evaluate(after.board,side,level);
      if(score<worst)worst=score;
    }
    if(Number.isFinite(worst))candidate.score=(1-strength)*candidate.score+strength*worst;
  }
  shortlist.sort((a,b)=>b.score-a.score);
  const randomChance=(1-strength)*.32;
  return shortlist[random()<randomChance?Math.floor(random()*shortlist.length):0].move;
}
