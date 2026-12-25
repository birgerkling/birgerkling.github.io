import {spawn} from 'node:child_process';
import {mkdtempSync,copyFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';
import {Chess} from '../burgerchess-assets/chess.js';
import {chooseBotMove,uciMove} from '../burgerchess-assets/bot-policy.js';
import {scoreValue} from '../burgerchess-assets/logic.js';
const temp=mkdtempSync(join(tmpdir(),'burgerchess-bench-'));
const assets=fileURLToPath(new URL('../burgerchess-assets/',import.meta.url));
const engineName='stockfish-17.1-lite-single-03e3232';
for(const ext of ['js','wasm'])copyFileSync(join(assets,engineName+'.'+ext),join(temp,engineName+'.'+ext));
writeFileSync(join(temp,'package.json'),'{"type":"commonjs"}');
const p=spawn(process.execPath,[join(temp,engineName+'.js')],{stdio:['pipe','pipe','inherit']});
process.on('exit',()=>{p.kill();rmSync(temp,{recursive:true,force:true})});
let waiter=null,lines=[];
createInterface({input:p.stdout}).on('line',line=>{
 if(line.startsWith('info ')&&line.includes(' score ')&&line.includes(' pv ')){
  let n=+(line.match(/\bmultipv (\d+)/)?.[1]||1),s=line.match(/\bscore (cp|mate) (-?\d+)/),pv=line.split(' pv ')[1].trim().split(' '),depth=+(line.match(/\bdepth (\d+)/)?.[1]||0);
  if(s&&depth>=(lines[n-1]?.depth||0))lines[n-1]={depth,score:{type:s[1],value:+s[2]},pv};
 }
 if(waiter&&line.startsWith(waiter.prefix)){let w=waiter;waiter=null;w.resolve(line)}
});
function send(s){p.stdin.write(s+'\n')}
function wait(prefix){return new Promise(resolve=>{waiter={prefix,resolve}})}
async function search(fen,elo=null){
 lines=[];send('setoption name UCI_LimitStrength value '+(elo?'true':'false'));if(elo)send('setoption name UCI_Elo value '+elo);
 send('setoption name MultiPV value '+(elo?1:32));send('position fen '+fen);let done=wait('bestmove ');send('go depth '+(elo?9:7));let best=await done;
 return {move:best.split(' ')[1],lines:lines.filter(Boolean)};
}
send('uci');await wait('uciok');send('isready');await wait('readyok');
const games=[
 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7',
 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7',
 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3',
 'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#',
 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O',
 'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7',
 'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5',
 'e4 d5 exd5 Qxd5 Nc3 Qd8 d4 Nf6'
];
let stats=Array.from({length:8},()=>({loss:0,n:0,top:0}));
for(let j=0;j<games.length;j++){
 let c=new Chess();for(let m of games[j].split(' ')){if(m.endsWith('#'))break;c.move(m)}
 let ref=await search(c.fen()),best=scoreValue(ref.lines[0].score);
 for(let i=0;i<8;i++){
  const elo=[null,null,null,null,null,1625,2000,2500][i],samples=elo?1:100;
  let actual=elo?await search(c.fen(),elo):ref;
  for(let k=0;k<samples;k++){
   let m=chooseBotMove(c,actual,i),u=uciMove(m),r=ref.lines.find(x=>x.pv[0]===u);
   if(!r)continue;
   stats[i].loss+=Math.min(2000,Math.max(0,best-scoreValue(r.score)));stats[i].n++;stats[i].top+=Number(u===ref.move);
  }
 }
 console.log('Position',j+1,'complete');
}
console.log(stats.map((s,i)=>({bot:i,scored:s.n,meanCpLoss:Math.round(s.loss/s.n),topPercent:Math.round(s.top/s.n*100)})));
send('quit');p.kill();
