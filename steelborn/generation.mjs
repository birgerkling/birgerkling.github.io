import {rules,warden,inferno,ogre,cyburai} from './data.mjs?v=pharaoh1';
import {clamp,dt,dec} from './physics.mjs?v=pharaoh1';
export const cdFor=(p,q,k)=>p.c.attacks[k].cd*(q.c===warden?1.5:1);
export const phased=p=>p.at?.a.kind==="phantom"&&!p.at.used;
export const reach=(p,a)=>a.reach*(p.ult&&(p.c===inferno||p.c.name==="TITAN")?2:1);
export function fire(g,p,q,s){
 const kind=s.a.kind;
 switch(kind){
 case "pact":
   if(p.hp>150){p.hp-=150;p.pact=5}
   break;
 case "lava":p.lava=5+dt;p.lavaTicks=0;break;
 case "quake":{
   p.quake=.38;g.event("bonk",p);
   const proximity=1-Math.abs(q.x-p.x)/rules.width;
   if(!q.y&&!q.v)g.hit(p,q,{...s,dir:Math.sign(q.x-p.x)||p.face,a:{...s.a,push:.45+1.35*proximity,launch:.4+1.1*proximity,stun:.25+.52*proximity}});
   break;
 }
 case "phantom":{
   const d=Math.sign(q.x-p.x)||p.face;
   p.fadeX=p.x;p.flash=.24;
   p.x=clamp(q.x+d*.72,0,rules.width);p.y=q.y;p.v=0;p.face=-d;
   if(Math.abs(p.x-q.x)<.56)q.x=p.x-d*.56;
   s.used=true;g.hit(p,q,{...s,dir:-d});break;
 }
 case "swap":
   if(!q.wind&&!q.bolt&&!phased(q)){
     [p.x,q.x]=[q.x,p.x];[p.y,q.y]=[q.y,p.y];
     p.face=Math.sign(q.x-p.x)||p.face;q.face=-p.face;
     p.portal=q.portal=.32;g.hit(p,q,s);
   }break;
 default:return false;
 }
 s.used=true;return true;
}
export function shot(g,p,kind,dmg,speed,dir=p.face){
 const wave=kind==="wave";
 g.shots.push({a:{kind,parry:!wave,stun:.16,push:.12,stop:.015,shake:2,reach:Infinity,
 projectile:{w:.35,h:wave?.35:.8,speed}},dir,dmg,k:kind,id:p.id,x:p.x,y:wave?0:p.y,distance:0});
}
export function runEffects(g,p,q){
 if(p.at?.a.kind==="feast"&&p.at.t*p.at.rate<2-1e-8){
   p.hp=Math.min(p.c.hp,p.hp+125*Math.min(dt*p.at.rate,2-p.at.t*p.at.rate));
 }
 if(p.burn){
   p.burnTick=dec(p.burnTick);
   if(!p.burnTick){g.hurt(q,p,10);p.burnTick=1}
 }
 if(p.lava&&5-p.lava+dt+1e-8>=(p.lavaTicks+1)*.5){
   p.lavaTicks++;
   if(!q.y&&!q.v&&q.c!==inferno)g.hurt(p,q,10);
 }
 if(p.ult&&p.c===cyburai&&p.drops<10&&10-p.ult+dt+1e-8>=p.drops+1){
   shot(g,p,"orbit",50,8,Math.sign(q.x-p.x)||p.face);p.drops++;
 }
 if(p.ult&&p.c===warden&&p.drops<12&&12.5-p.ult+dt+1e-8>=p.drops+.56){
   const x=(g.random||Math.random)()<.78?q.x+(g.random||Math.random)()*.84-.42:(g.random||Math.random)()*rules.width;
   g.chains.push({x:clamp(x,0,rules.width),owner:p,time:.44,burst:0});p.drops++;
 }
}
export function chainTick(g){
 g.chains=g.chains.filter(r=>{
   if(r.burst)return r.burst=dec(r.burst);
   if(!(r.time=dec(r.time))){
     const p=r.owner,q=g.p[1-p.id];r.burst=.25;
     if(Math.abs(q.x-r.x)<.58)g.hit(p,q,{a:{stun:.24,push:0,stop:.02,shake:3},k:"prison",dir:1,dmg:100});
   }
   return true;
 });
}
export function moving(p,dir){
 if(p.c!==cyburai)return;
 if(!dir||p.stun||p.dash||p.guard||p.y||p.at){
   p.momentum=0;p.running=0;return;
 }
 if(dir!==p.running)p.momentum=0;
 p.running=dir;p.momentum=Math.min(4,p.momentum+dt);
}
