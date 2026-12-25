import { spawn } from 'node:child_process';
import { mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { Chess } from '../burgerchess-assets/chess.js';
import { BOTS } from '../burgerchess-assets/logic.js';
import { chooseBotMove } from '../burgerchess-assets/bot-policy.js';

// Accelerated relative-strength study. These results cannot establish absolute Elo.
const dir = mkdtempSync(join(tmpdir(),'burgerchess-matches-'));
const assets = fileURLToPath(new URL('../burgerchess-assets/',import.meta.url));
const name = 'stockfish-17.1-lite-single-03e3232';
for (const ext of ['js','wasm']) copyFileSync(join(assets,name+'.'+ext),join(dir,name+'.'+ext));
writeFileSync(join(dir,'package.json'),'{"type":"commonjs"}');
const engine = spawn(process.execPath,[join(dir,name+'.js')],{stdio:['pipe','pipe','inherit']});
let seed = 7213;
const random = () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
let waiting = null, lines = [];
createInterface({input:engine.stdout}).on('line',line => {
  if (line.startsWith('info ') && line.includes(' score ') && line.includes(' pv ')) {
    const n=+(line.match(/\bmultipv (\d+)/)?.[1]||1);
    const score=line.match(/\bscore (cp|mate) (-?\d+)/);
    const depth=+(line.match(/\bdepth (\d+)/)?.[1]||0);
    if(score && depth >= (lines[n-1]?.depth||0))
      lines[n-1]={depth,score:{type:score[1],value:+score[2]},pv:line.split(' pv ')[1].trim().split(' ')};
  }
  if (waiting && line.startsWith(waiting.prefix)) {
    const w=waiting; waiting=null; clearTimeout(w.timer); w.resolve(line);
  }
});
const send = s => engine.stdin.write(s+'\n');
const wait = prefix => new Promise((resolve,reject) => {
  if(waiting) throw Error('Concurrent UCI request');
  const timer=setTimeout(()=>{waiting=null;reject(Error('Engine timeout '+prefix))},15000);
  waiting={prefix,resolve,timer};
});
process.on('exit',()=>{engine.kill();rmSync(dir,{recursive:true,force:true})});
const think = Math.max(25,Number(process.env.STUDY_MS)||50);
const rounds = Math.max(1,Math.min(10,Number(process.env.STUDY_ROUNDS)||2));
async function search(fen,index) {
  const elo=[null,null,null,null,null,1625,2000,2500][index];
  lines=[];
  send('setoption name UCI_LimitStrength value '+(elo?'true':'false'));
  if(elo) send('setoption name UCI_Elo value '+elo);
  send('setoption name MultiPV value '+(elo?1:5));
  send('position fen '+fen);
  const done=wait('bestmove ');
  send('go movetime '+think);
  const best=await done;
  return {move:best.split(' ')[1],lines:lines.filter(Boolean)};
}
const openings=[
  [], ['e4','e5','Nf3','Nc6'], ['d4','Nf6','c4','g6'],
  ['e4','c5','Nf3','d6'], ['d4','d5','c4','e6']
];
async function match(white,black,opening) {
  const g=new Chess();
  for(const m of opening) g.move(m);
  while(!g.isGameOver() && g.history().length<100) {
    const index=g.turn()==='w'?white:black;
    const result=await search(g.fen(),index);
    const m=chooseBotMove(g,result,index,random);
    if(!m) throw Error('No legal move');
    g.move(m);
  }
  return g.isCheckmate() ? (g.turn()==='w'?'b':'w') : g.isDraw()?'d':'unfinished';
}
try {
  send('uci'); await wait('uciok'); send('isready'); await wait('readyok');
  const report=[];
  for(let low=0;low<7;low++) {
    const counts={higher:0,lower:0,draw:0,unfinished:0};
    for(let round=0;round<rounds;round++) for(const reversed of [false,true]) {
      const white=reversed?low+1:low, black=reversed?low:low+1;
      const result=await match(white,black,openings[(low+round)%openings.length]);
      if(result==='d') counts.draw++;
      else if(result==='unfinished') counts.unfinished++;
      else if((result==='w'?white:black)===low+1) counts.higher++;
      else counts.lower++;
    }
    report.push({lower:BOTS[low][0],higher:BOTS[low+1][0],...counts});
    console.log(JSON.stringify(report.at(-1)));
  }
  console.log('Accelerated study, '+think+'ms/move. Unfinished games are excluded from scores.');
  console.table(report);
} finally { send('quit'); engine.kill(); }
