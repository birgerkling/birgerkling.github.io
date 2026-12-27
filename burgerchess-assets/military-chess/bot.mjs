import {legalMoves,protectedAt} from './engine.mjs?v=3';

// Mr General checkpoints. BR is a display rating, not a measured Elo.
export const models = [
  {name:'MINI POTATO',br:50,gen:4,w:[1, 0.6439081683182157, 0.428202425130643, -0.1739768694960512, 0.2356346323862672, 0.4208052984331735, 0.07370702507998797, 0.12025381397781904]},
  {name:'CHEESE',br:100,gen:8,w:[1, 0.38868593062274154, 0.45589073067298164, 0.1756943564256654, 0.15585034230956812, 0.34825374554842725, -0.2269700926286168, 0.013788263299502529]},
  {name:'ONION',br:150,gen:11,w:[1, 0.38868593062274154, 0.45589073067298164, 0.1756943564256654, 0.15585034230956812, 0.34825374554842725, -0.2269700926286168, 0.013788263299502529]},
  {name:'BROCCO',br:200,gen:15,w:[1, 0.8166107820882462, 0.43141229543369264, -0.029586375334765713, -0.09204724354669447, 0.6812922957423144, -0.25, 0.16358241125242798]},
  {name:'BUN',br:350,gen:26,w:[1, 0.7727276001521388, 0.49013604165986185, 0.1262366845901125, -0.10108984000515187, 0.2155582276103088, -0.1901223524082452, -0.019919106720480945]},
  {name:'BEEF',br:500,gen:38,w:[1, 0.601697323643137, 0.4305740777025931, 0.00962489418173218, 0.019924833075609133, 0.12571216363878934, -0.1483103635055013, -0.007646584571804723]},
  {name:'PICKLE',br:550,gen:41,w:[1, 0.601697323643137, 0.4305740777025931, 0.00962489418173218, 0.019924833075609133, 0.12571216363878934, -0.1483103635055013, -0.007646584571804723]},
  {name:'BACON',br:650,gen:49,w:[1, 1.1052528598536742, 1.1059534144662322, 0.24661988312890765, -0.25, -0.09931914958124965, 0.9515205437969417, -0.020200493004638567]},
  {name:'TOMATO',br:725,gen:54,w:[1, 1.1052528598536742, 1.1059534144662322, 0.24661988312890765, -0.25, -0.09931914958124965, 0.9515205437969417, -0.020200493004638567]},
  {name:'SENSEI CABBAGE',br:800,gen:60,w:[1, 1.6180815022522588, 1.23627446560096, 0.12859246312547487, -0.25, 0.05523791481647658, 1.3334697160599753, 0.010093180191703285]},
  {name:'CHEF',br:1000,gen:75,w:[1, 2, 1.6843926868420098, 0.6565804503876718, -0.25, 0.29278965722955785, 1.0432865794878454, 0.02046718485839681]},
  {name:'BAKER',br:1200,gen:90,w:[1, 1.49545322787296, 2, 0.3738027446852067, 0.17090840752236558, 0.19131362570403174, 1.4542731578066015, -0.1558926681573501]},
  {name:'MR GENERAL',br:1250,gen:100,w:[1, 2, 1.8587235478027724, 0.41970678778598103, -0.05597254675999269, 0.01666351266903837, 2, -0.02287774336291455]},
];
const value={soldier:1,truck:3,tank:4,artillery:5,elite:6,medic:8};
const file=i=>i%10, rank=i=>Math.floor(i/10);
export function repeatLoss(history){
  const n=history.length;
  if(n<9)return false;
  const {from,to}=history[n-1];
  for(let k=1;k<=4;k++){
    const m=history[n-1-2*k];
    if(m.from!==(k%2?to:from)||m.to!==(k%2?from:to))return false;
  }
  return true;
}
export function botOutcome(state){
  if(repeatLoss(state.history))return {winner:state.turn,reason:'Repeated move'};
  return state.result || (state.history.length>=300?{winner:null,reason:'300 moves'}:null);
}
function adjacentAllies(board,to,side){
  let count=0;
  board.forEach((p,i)=>{
    if(p?.side===side&&p.type!=='medic'&&Math.abs(rank(i)-rank(to))<=1&&Math.abs(file(i)-file(to))<=1)count++;
  });
  return count;
}
// Same eight trained features as the trainer, using BurgerChess coordinates.
export function chooseBotMove(state,level=0,random=Math.random){
  if(state.result)return null;
  const {board,turn}=state, w=models[level]?.w??models[0].w;
  const danger=new Set(), candidates=[];
  board.forEach((p,i)=>{
    if(!p)return;
    for(const move of legalMoves(board,i)){
      if(p.side===turn)candidates.push(move);
      else danger.add(move.to);
    }
  });
  let best=null,high=-Infinity;
  for(const move of candidates){
    const {from,to}=move,piece=board[from],v=value[piece.type];
    const next=board.slice();
    next[to]=piece;next[from]=null;
    let threat=0;
    for(const m of legalMoves(next,to))if(m.attack)threat=Math.max(threat,value[next[m.to].type]);
    const safe=protectedAt(next,to);
    const score=w[0]*(value[board[to]?.type]||0)
      -w[1]*(danger.has(to)&&!safe?v:0)
      +w[2]*(danger.has(from)?v:0)
      +w[3]*threat
      +w[4]*(piece.type==='medic'?adjacentAllies(next,to,turn):0)
      +w[5]*Number(safe)
      +w[6]*(rank(to)-rank(from))*(turn==='blue'?1:-1)/4
      +w[7]*(9-Math.abs(file(to)-4.5)-Math.abs(rank(to)-4.5))/4
      +random()*.32;
    if(score>high){high=score;best=move}
  }
  return best;
}
