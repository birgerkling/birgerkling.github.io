import assert from 'node:assert/strict';
import {Chess} from '../burgerchess-assets/chess.js';
import {chooseBotMove} from '../burgerchess-assets/bot-policy.js';
import {complexity} from '../burgerchess-assets/engine.js';
import {VOICES} from '../burgerchess-assets/voices.js';
const g=new Chess(),legal=g.moves({verbose:true});
const lines=legal.slice(0,5).map((m,i)=>({pv:[m.from+m.to],score:{type:'cp',value:100-i*15}}));
let result={move:lines[0].pv[0],lines};
for(let i=0;i<8;i++){
 let chosen=new Set();
 for(let n=0;n<1000;n++){let m=chooseBotMove(g,result,i);assert(legal.some(x=>x.from===m.from&&x.to===m.to));chosen.add(m.from+m.to)}
 console.log('Bot',i,'distinct legal choices',chosen.size);
}
assert.equal(chooseBotMove(g,result,7).from,legal[0].from);
assert(complexity(g,{lines})>=2&&complexity(g,{lines})<=6);
assert.equal(Object.keys(VOICES).length,8);
for(const [name,groups] of Object.entries(VOICES)){
 const lines=Object.values(groups).flat();assert.equal(lines.length,21,name);
 assert.equal(new Set(lines).size,21,name+' duplicate lines');
}
console.log('168 unique per-bot voice lines verified');
