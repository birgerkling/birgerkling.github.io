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

import {moveVoiceEvent,voiceLinesFor,spokenText,selectSpeechVoice} from '../burgerchess-assets/voice-events.js';
assert.equal(moveVoiceEvent({byBot:false,check:true}), 'inCheck');
assert.equal(moveVoiceEvent({byBot:true,check:true}), 'givingCheck');
assert.equal(moveVoiceEvent({byBot:false,check:false,capture:'q'}), 'opponentGood');
assert.equal(moveVoiceEvent({byBot:true,check:true,finished:true}), null);
assert.equal(moveVoiceEvent({byBot:true,check:false,ply:3}), 'normal');
assert.equal(moveVoiceEvent({byBot:false,check:false,capture:'p'}), null);
for(const [name,set] of Object.entries(VOICES)){
 for(const event of ['inCheck','opponentGood']){
  const lines=voiceLinesFor(set,event);
  assert(lines.length>0,name+' '+event);
  assert(lines.every(line=>!(set.normal||[]).includes(line)),name+' self praise');
 }
}
assert(!voiceLinesFor(VOICES['MINI POTATO'],'opponentGood').includes("WAIT... I'M SMART?!"));
assert(!voiceLinesFor(VOICES['MINI POTATO'],'givingCheck').includes('Wait wait wait!!'));
assert.equal(spokenText('OH NOOOO! 😳'),'Oh Noo!');
const voices=[{name:'Basic',lang:'en-US',localService:true},{name:'Natural',lang:'en-US',localService:true},{name:'French',lang:'fr-FR'}];
assert.equal(selectSpeechVoice(voices,0).name,'Natural');
assert.equal(selectSpeechVoice(voices,7).lang,'en-US');
assert.equal(selectSpeechVoice([],0),null);
console.log('Voice perspective and speech selection verified');

import {liveScore} from '../burgerchess-assets/live-review.js';
import {readFileSync,statSync} from 'node:fs';
const startFen=new Chess().fen();
const before={move:'e2e4',lines:[{score:{type:'cp',value:25}},{score:{type:'cp',value:15}}]};
assert.equal(liveScore(before,{lines:[{score:{type:'cp',value:-25}}]},startFen,'e4',null),1);
assert.equal(liveScore(before,{lines:[{score:{type:'cp',value:220}}]},startFen,'a3',null),5);
assert.equal(liveScore(before,{mate:true},startFen,'e4',{}),7);
assert.equal(liveScore({lines:[]},null,startFen,'e4',null),null);
const clips=JSON.parse(readFileSync(new URL('../burgerchess-assets/voice-clips.json',import.meta.url)));
for(const [name,pack] of Object.entries(clips)){
 const original=Object.values(VOICES[name]).flat();
 for(const [line,clip] of Object.entries(pack.lines)){
  assert(original.includes(line),name+' unknown line');
  assert(clip.start>=0&&clip.duration>0,name+' invalid clip');
 }
 assert(statSync(new URL('../burgerchess-assets/voices-audio/'+pack.file,import.meta.url)).size>1000);
}
console.log('Live classification and recorded voice assets verified');

import './mini-voice-test.mjs';

import './recorded-voices-test.mjs';
