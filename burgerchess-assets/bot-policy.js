import {scoreValue} from './logic.js';
export const uciMove=m=>m.from+m.to+(m.promotion||'');
export function chooseBotMove(g,result,index,random=Math.random){
 const legal=g.moves({verbose:true}),ranked=[];
 for(const [rank,pv] of (result?.lines||[]).entries()){
  const m=legal.find(x=>uciMove(x)===pv.pv[0]);
  if(m)ranked.push({m,score:scoreValue(pv.score),rank});
 }
 const selected=legal.find(x=>uciMove(x)===result?.move);
 // Stockfish's strength limiter selects its own legal bestmove.
 if(index>=5&&selected)return selected;
 if(!ranked.length)return selected||legal[Math.floor(random()*legal.length)];
 const error=[.83,.72,.56,.39,.22,.11,.035,0][index];
 if(random()<error)return legal[Math.floor(random()*legal.length)];
 if(ranked.length===1)return ranked[0].m;
 const maxLoss=[0,5,12,22,32,42,50,0][index],best=ranked[0].score;
 const pool=ranked.filter(x=>best-x.score<=maxLoss);
 function style(x){
  const m=x.m,center=['d4','e4','d5','e5'].includes(m.to)?1:0;
  if(index===4)return (m.san.includes('+')?2:0)+(m.captured?1:0);
  if(index===5)return (m.san.includes('+')?2:0)+(m.captured?2:0);
  if(index===6)return center+(m.piece==='n'||m.piece==='b'?1:0);
  return center*.25;
 }
 pool.sort((a,b)=>(b.score+style(b)*3)-(a.score+style(a)*3));return pool[0].m;
}
