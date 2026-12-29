const url='https://burgerblox-accounts.birger-kling.chatgpt.site/api/duel';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function connect(fighter,token,actions,onStart,onExit,invite){
 const ticket=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 let closed=false,joined=false,started=false,lastOK=performance.now(),duel;
 let origin=0,tick=0,remote=0,sent=0,ack=0,events=[],incoming=[],side=0;
 const time=()=>Math.min(tick+150,Math.max(sent,Math.floor((performance.now()-origin)*.6)));
 async function call(action,packet){
   const headers={'Content-Type':'application/json'};
   if(action==='join'||action==='finish')headers.Authorization='Bearer '+token;
   const res=await fetch(url,{method:'POST',headers,body:JSON.stringify({version:2,ticket,action,fighter,packet,invite:action==="join"?invite:undefined}),
     keepalive:action==='leave',signal:AbortSignal.timeout(4500)});
   if(res.status===401)return {login:true};
   if(!res.ok)throw Error('Network');
   return res.json();
 }
 function leave(){call('leave').catch(()=>{})}
 function close(message){
   if(closed)return;
   closed=true;if(!duel||duel.result===null)leave();onExit(message);
 }
 let requested=0;
 function input(k,down){
   if(!started||duel.result!==null||actions.indexOf(k)<0)return false;
   if(events.length>=256){close('Connection interrupted');return false}
   // The input must be made inside the visible window. Commit it at the
   // first unsent tick, keeping both lockstep simulations identical.
   if(k==="escape"){
     const p=duel.p[side];
     if(!down||!p.escapeTicks||requested===p.escapeId)return false;
     requested=p.escapeId;
     const at=Math.max(sent,Math.floor((events.at(-1)||0)/22));
     events.push(at*22+21,at*22+20);
     return true;
   }
   events.push(time()*22+actions.indexOf(k)*2+Number(down));return true;
 }
 const stats=[0,1].map(()=>({attacks:0,defense:0,moves:0,active:0,last:-1,damage:0}));
 function count(id,type){
   const s=stats[id];s[type]++;
   const bucket=Math.floor(tick/1200);
   if(bucket!==s.last){s.active++;s.last=bucket}
 }
 let review;
 async function settle(){
   const w=duel.result,s=stats[1-w];
   const report=[w,tick,s.attacks,s.defense,s.moves,s.active,Math.round(s.damage)];
   const end=performance.now()+14500;
   while(performance.now()<end){
     try{
       const r=await call('finish',report);
       if(r.coins===50||r.coins===0)return r;
       if(r.login)break;
     }catch{}
     await wait(550);
   }
   return {reason:'unverified'};
 }
 function advance(elapsed){
   if(!started||closed)return;
   const backlog=Math.min(remote,sent)-tick;
   const limit=tick+Math.min(backlog,Math.ceil(elapsed*600)+Math.ceil(Math.max(0,backlog-65)*.3));
   while(tick<limit&&duel.result===null){
     for(let id=0;id<2;id++){
       for(const v of (id===side?events:incoming)){
         if(Math.floor(v/22)!==tick)continue;
         duel.key(id,actions[Math.floor(v%22/2)],Boolean(v%2),true);
       }
     }
     const before=duel.p.map(p=>[p.hp,p.at,p.walk,p.guard,p.dash,p.y]);
     duel.tick();
     for(const p of duel.p){
       const [hp,at,walk,guard,dash,y]=before[p.id];
       if(p.at&&at!==p.at)count(p.id,'attacks');
       if((p.guard&&!guard)||(p.dash&&!dash)||(p.y&&!y&&p.v>0&&!p.stun))count(p.id,'defense');
       if(p.walk&&Math.sign(p.walk)!==Math.sign(walk))count(p.id,'moves');
       if(p.hp<hp&&p.at?.a.kind!=='pact')stats[1-p.id].damage+=hp-p.hp;
     }
     tick++;
     if(duel.result!==null)review=settle();
   }
 }
 async function run(){
   while(!closed){
     const now=performance.now();
     if(started&&duel.result!==null)return;
     const action=!joined?'join':!started?'wait':'play';
     let packet;
     if(started){
       sent=time();
       packet=[sent,events.filter(v=>v<sent*22),tick];
     }
     try{
       const r=await call(action,packet);
       if(closed){if(action==='join')leave();return}
       if(duel?.result!=null)return;
       if(r.login)return close('Log in to BurgerBlox first');
       if(r.expired||r.left&&!started&&invite)return close('Invitation declined or expired');
       if(r.left)return close('Opponent disconnected');
       lastOK=performance.now();joined=true;
       if(!r.waiting&&!started){
         side=r.side;started=true;origin=performance.now()+1350;
         duel=onStart(side,r.opponent);
       }
       if(r.packet){
         const [until,keys,read]=r.packet;
         if(until<remote||read>sent)return close('Connection interrupted');
         remote=until;ack=Math.min(tick,read);
         events=events.filter(v=>v>=ack*22);
         incoming=keys.filter(v=>v>=tick*22);
       }
     }catch{
       if(performance.now()-lastOK>9500)return close('Connection lost');
       await wait(350);
     }
     await wait(started?Math.max(0,100-(performance.now()-now)):800);
   }
 }
 run();
 return {close,input,advance,review:()=>review,get requested(){return requested},get side(){return side},get started(){return started}};
}
