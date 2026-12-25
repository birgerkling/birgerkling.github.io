import assert from 'node:assert/strict';
import {RecordedVoices} from '../burgerchess-assets/recorded-voices.js';
let contexts=0,starts=0,resumes=0,requests=0;
class Context{
 constructor(){contexts++;this.state='suspended';this.sampleRate=48000;this.destination={}}
 async resume(){resumes++;this.state='running'}
 createBuffer(){return {}}
 createBufferSource(){return {connect(){},disconnect(){},start(...args){if(args.length===3)starts++},stop(){this.onended?.()}}}
 createGain(){return {gain:{value:0},connect(){},disconnect(){}}}
 async decodeAudioData(){return {}}
}
globalThis.window={AudioContext:Context};
globalThis.fetch=async url=>{
 requests++;
 if(String(url).endsWith('voice-clips.json'))return {ok:true,json:async()=>({POTATO:{file:'potato.mp3',lines:{Hi:{start:0,duration:1}}}})};
 return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};
};
const p=new RecordedVoices('https://example.test/assets/app.js');
await p.prepare('POTATO');
assert.equal(contexts,0,'preloading must not create a locked context');
p.unlock();
assert.equal(resumes,1);
assert.equal(await p.play('POTATO','Hi',()=>true),'played');
assert.equal(starts,1);
assert.equal(await p.play('POTATO','Hi',()=>true),'busy');
p.stop();
assert.equal(await p.play('POTATO','Hi',()=>false),'stale');
assert.equal(await p.play('POTATO','Unknown',()=>true),'missing');
assert.equal(requests,2);
let attempts=0;
globalThis.fetch=async url=>{
 if(++attempts===1)throw Error('offline');
 if(String(url).endsWith('voice-clips.json'))return {ok:true,json:async()=>({POTATO:{file:'potato.mp3',lines:{}}})};
 return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};
};
const retry=new RecordedVoices('https://example.test/assets/app.js');
assert.equal(await retry.prepare('POTATO'),null);
assert(await retry.prepare('POTATO'),'failed loads must be retried');
console.log('Recorded voice unlock, playback, cancellation and retry tests passed');
