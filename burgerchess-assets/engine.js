const ENGINE=new URL('./stockfish-17.1-lite-single-03e3232.js',import.meta.url);
export class Engine{
 constructor(){this.worker=null;this.ready=null;this.pending=null;this.closed=false}
 init(){
  if(this.ready)return this.ready;
  this.ready=new Promise((resolve,reject)=>{
   let w;try{w=new Worker(ENGINE)}catch(e){reject(e);return}
   this.worker=w;
   const timer=setTimeout(()=>{this.close();reject(Error('Engine startup timed out'))},20000);
   this.handshake={resolve:()=>{clearTimeout(timer);resolve(this)},reject:e=>{clearTimeout(timer);reject(e)}};
   w.onerror=()=>{this.handshake?.reject(Error('Engine failed'));this.pending?.reject(Error('Engine failed'));this.close()};
   w.onmessage=e=>this.message(String(e.data));
   w.postMessage('uci');
  });return this.ready;
 }
 message(line){
  if(line==='uciok'){this.worker?.postMessage('setoption name Threads value 1');this.worker?.postMessage('setoption name Hash value 32');this.worker?.postMessage('isready');return}
  if(line==='readyok'){this.handshake?.resolve();this.handshake=null;return}
  const job=this.pending;if(!job)return;
  if(line.startsWith('info ')&&line.includes(' score ')&&line.includes(' pv ')){
   const d=Number(line.match(/\bdepth (\d+)/)?.[1]||0),n=Number(line.match(/\bmultipv (\d+)/)?.[1]||1);
   const s=line.match(/\bscore (cp|mate) (-?\d+)/),pv=line.split(' pv ')[1]?.trim().split(' ');
   if(s&&pv?.length&&d>=(job.lines[n]?.depth||0))job.lines[n]={depth:d,score:{type:s[1],value:+s[2]},pv};
  }
  if(line.startsWith('bestmove ')){
   clearTimeout(job.timer);this.pending=null;job.resolve({move:line.split(' ')[1],lines:job.lines.filter(Boolean)});
  }
 }
 async search(fen,ms=350,multi=2,elo=null){
  await this.init();if(!this.worker||this.closed)throw Error('Engine closed');
  if(this.pending)throw Error('Engine busy');
  return new Promise((resolve,reject)=>{
   let job={resolve,reject,lines:[]};
   job.timer=setTimeout(()=>{this.pending=null;this.close();reject(Error('Engine search timed out'))},ms+1500);
   this.pending=job;
   this.worker.postMessage('setoption name UCI_LimitStrength value '+(elo?'true':'false'));
   if(elo)this.worker.postMessage('setoption name UCI_Elo value '+elo);
   this.worker.postMessage('setoption name MultiPV value '+multi);
   this.worker.postMessage('position fen '+fen);
   this.worker.postMessage('go movetime '+ms);
  })
 }
 close(){
  this.closed=true;this.worker?.terminate();this.worker=null;
  if(this.pending){clearTimeout(this.pending.timer);this.pending.reject(Error('Engine cancelled'));this.pending=null}
 }
}
export function complexity(g,probe){
 const moves=g.moves({verbose:true}),checks=moves.filter(m=>m.san.includes('+')||m.san.includes('#')).length,captures=moves.filter(m=>m.captured).length;
 const scores=probe?.lines?.map(l=>l.score.type==='mate'?800:l.score.value)||[];
 const close=scores.length>1&&Math.abs(scores[0]-scores[1])<70?1:0;
 const pressure=Number(g.isCheck())*2+Math.min(2,checks)+Math.min(2,captures/2)+Math.min(2,moves.length/20)+close;
 return Math.max(2,Math.min(6,Math.round(2+pressure*.65)));
}
