import assert from 'node:assert/strict';
import {chooseMiniVoice,miniSpeechPlan,MiniSpeech} from '../burgerchess-assets/mini-voice.js';
const voices=[
 {name:'Robot English',lang:'en-US',localService:true},
 {name:'Samantha Enhanced',lang:'en-US',localService:true},
 {name:'French Natural',lang:'fr-FR',localService:true}
];
assert.equal(chooseMiniVoice(voices).name,'Samantha Enhanced');
assert.equal(chooseMiniVoice([]),null);
const plan=miniSpeechPlan("Wait! I'm okay.");
assert.equal(plan.length,2);
assert(plan[0].pitch>plan[1].pitch);
assert(plan.every(x=>x.rate>=.95&&x.rate<=1.02));
const spoken=[];
const synth={speaking:false,pending:false,getVoices:()=>voices,speak:u=>spoken.push(u),cancel:()=>{synth.cancelled=true}};
class Utterance{constructor(text){this.text=text}}
const player=new MiniSpeech(synth,Utterance);
assert(player.speak('Wait!',()=>true));
assert.equal(spoken[0].voice.name,'Samantha Enhanced');
assert.equal(player.speak('No!',()=>true),false);
spoken[0].onend();
assert.equal(player.active,false);
assert(player.speak('Hello! How are you?',()=>true));
spoken[1].onend();
player.stop();
assert(synth.cancelled);
assert.equal(player.active,false);
console.log('MINI POTATO voice selection and playback tests passed');
