import {SETTINGS,ratingChange} from './logic.js';
const DB='burgerchess',VERSION=2,OLD='burgerChessV1';
const initial=()=>({version:2,br:0,unlocked:0,won:[],settings:Object.fromEntries(SETTINGS.map(x=>[x,true]))});
let db;
function normalize(s){
 const d=initial();if(!s||typeof s!=='object')return d;
 d.br=Math.max(0,Number(s.br)||0);d.unlocked=Math.min(7,Math.max(0,Number(s.unlocked)||0));
 d.won=Array.isArray(s.won)?s.won.filter(x=>Number.isInteger(x)&&x>=0&&x<8):[];
 for(const k of SETTINGS)if(typeof s.settings?.[k]==='boolean')d.settings[k]=s.settings[k];
 return d;
}
function request(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function complete(t){return new Promise((resolve,reject)=>{t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Storage aborted'))})}
export async function openStore(){
 db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open(DB,VERSION);
  r.onupgradeneeded=()=>{let d=r.result;if(!d.objectStoreNames.contains('state'))d.createObjectStore('state');if(!d.objectStoreNames.contains('games'))d.createObjectStore('games',{keyPath:'id'})};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Close other BurgerChess tabs to upgrade storage'));
 });
 let t=db.transaction(['state','games'],'readwrite'),s=t.objectStore('state'),existing=await request(s.get('profile'));
 if(!existing){
  let old;try{old=JSON.parse(localStorage.getItem(OLD))}catch{}
  s.put(normalize(old),'profile');
  if(Array.isArray(old?.history))old.history.forEach((g,i)=>t.objectStore('games').put({...g,id:'legacy-'+i,date:g.date||new Date(0).toISOString()}));
 }
 await complete(t);return getProfile();
}
export async function getProfile(){let t=db.transaction('state');return normalize(await request(t.objectStore('state').get('profile')))}
export async function setSettings(settings){
 let t=db.transaction('state','readwrite'),done=complete(t),s=t.objectStore('state'),p=normalize(await request(s.get('profile')));
 for(const k of SETTINGS)if(typeof settings[k]==='boolean')p.settings[k]=settings[k];
 s.put(p,'profile');await done;return p;
}
export async function saveGame(game){
 const t=db.transaction(['state','games'],'readwrite'),done=complete(t),s=t.objectStore('state'),games=t.objectStore('games');
 const prior=await request(games.get(game.id));let p=normalize(await request(s.get('profile')));
 if(prior){await done;return {profile:p,change:prior.change||0,duplicate:true}}
 let change=0;
 if(game.mode==='bot'){
  const result=game.winner==='d'?1:game.winner===game.playerColor?0:2;
  change=ratingChange(p.br,game.botBR,result,game.botIndex===7);
  const old=p.br;p.br=Math.max(0,p.br+change);change=p.br-old;
  if(result===0){if(!p.won.includes(game.botIndex))p.won.push(game.botIndex);p.unlocked=Math.max(p.unlocked,Math.min(7,game.botIndex+1))}
 }
 games.put({...game,change});s.put(p,'profile');await done;return {profile:p,change,duplicate:false};
}
export async function listGames(){let t=db.transaction('games');return (await request(t.objectStore('games').getAll())).sort((a,b)=>b.date.localeCompare(a.date))}
