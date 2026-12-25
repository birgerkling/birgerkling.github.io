import {Chess} from './chess.js';
import {Engine} from './engine.js';
import {classify,positionKey} from './logic.js';

export function liveScore(before,after,position,move,book){
 if(!before?.move||!before.lines?.[0]?.score)return null;
 const c=new Chess(position);
 let bestMove;try{bestMove=c.move({from:before.move.slice(0,2),to:before.move.slice(2,4),promotion:before.move[4]}).san}catch{return null}
 let played;
 if(after?.mate)played={type:'mate',value:1};
 else if(after?.draw)played={type:'cp',value:0};
 else{
  const score=after?.lines?.[0]?.score;
  if(!score)return null;
  played={type:score.type,value:-score.value};
 }
 return classify({best:before.lines[0].score,played,bestMove,move,
  second:before.lines[1]?.score,position,book});
}

// Keep a single extra worker for live feedback. Rapid moves replace pending
// work, and only the most recent position can update the board.
export class LiveReview{
 constructor(onResult,loadBook){this.onResult=onResult;this.loadBook=loadBook;this.engine=new Engine();this.version=0;this.closed=false;this.running=false;this.job=null}
 submit(job){if(this.closed)return;this.job={...job,version:++this.version};if(!this.running)void this.drain()}
 async drain(){
  this.running=true;
  try{
   while(this.job&&!this.closed){
    const job=this.job;this.job=null;
    try{
     const before=await this.engine.search(job.before,250,2);
     if(this.closed||job.version!==this.version)continue;
     const c=new Chess(job.after);
     const after=c.isCheckmate()?{mate:true}:c.isStalemate()||c.isInsufficientMaterial()?{draw:true}:await this.engine.search(job.after,250,1);
     const book=job.ply<=24?(await this.loadBook())[positionKey(c)]:null;
     if(this.closed||job.version!==this.version)continue;
     const classification=liveScore(before,after,job.before,job.move,book);
     if(classification!==null)this.onResult({...job,classification});
    }catch{
     // Analysis is optional. Do not invent a badge if Stockfish is unavailable.
     if(!this.closed){this.engine.close();this.engine=new Engine()}
    }
   }
  }finally{this.running=false}
 }
 close(){this.closed=true;this.job=null;this.version++;this.engine.close()}
}
