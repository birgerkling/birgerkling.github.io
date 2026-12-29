const url='https://burgerblox-accounts.birger-kling.chatgpt.site/api/duel';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export function connect(fighter,token,actions,onStart,onExit){
 const ticket=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 let closed=false,joined=false,started=false,lastOK=performance.now(),duel;
 let origin=0,tick=0,remote=0,sent=0,ack=0,events=[],incoming=[],side=0;
 const time=()=>Math.min(tick+900,Math.max(sent,Math.floor((performance.now()-origin)*.6)));
 async function call(action,packet){
   const headers={'Content-Type':'application/json'};
   if(action==='join')headers.Authorization='Bearer '+token;
   const res=await fetch(url,{method:'POST',headers,body:JSON.stringify({ticket,action,fighter,packet}),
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
 function input(k,down){
   if(!started||duel.result!==null||actions.indexOf(k)<0)return false;
   if(events.length>=256){close('Connection interrupted');return false}
   events.push(time()*20+actions.indexOf(k)*2+Number(down));return true;
 }
 function advance(elapsed){
   if(!started||closed)return;
   const backlog=Math.min(remote,sent)-tick;
   const limit=tick+Math.min(backlog,Math.ceil(elapsed*600)+Math.ceil(Math.max(0,backlog-65)*.3));
   while(tick<limit&&duel.result===null){
     for(let id=0;id<2;id++){
       for(const v of (id===side?events:incoming)){
         if(Math.floor(v/20)!==tick)continue;
         duel.key(id,actions[Math.floor(v%20/2)],Boolean(v%2));
       }
     }
     duel.tick();tick++;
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
       packet=[sent,events.filter(v=>v<sent*20),tick];
     }
     try{
       const r=await call(action,packet);
       if(closed){if(action==='join')leave();return}
       if(r.login)return close('Log in to BurgerBlox first');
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
         events=events.filter(v=>v>=ack*20);
         incoming=keys.filter(v=>v>=tick*20);
       }
     }catch{
       if(performance.now()-lastOK>9500)return close('Connection lost');
       await wait(350);
     }
     await wait(started?Math.max(0,100-(performance.now()-now)):800);
   }
 }
 run();
 return {close,input,advance,get side(){return side},get started(){return started}};
}
