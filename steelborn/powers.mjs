import {cdFor} from "./generation.mjs?v=online1";
import {dt,dec,clamp} from "./physics.mjs?v=pharaoh1";
import {rules,titan,volt,pharaoh,randomGlyph} from "./data.mjs?v=pharaoh1";
export const timeWarp=p=>p.c===volt&&p.ult>0;
export const giant=p=>p.c===titan&&p.ult>0;
export function begin(g,p,q,s){
 const kind=s.a.kind;
 switch(kind){
 case "roll":p.roll=6;p.spin=0;p.aim=p.face;p.bump=0;break;
 case "bolt":p.bolt=.2;p.boltDir=p.face;p.boltHit=false;break;
 case "mark":q.mark=5;q.stacks=0;break;
 case "curse":q.curse=5;break;
 case "army":
 for(const offset of [-1.4,-.7,.7,1.4])g.army.push({owner:p,x:clamp(p.x+offset,0,rules.width),hp:200,time:8,next:0});
 break;
 default:return false;
 }
 s.used=true;
 return true;
}
export function prep(g,p,q){
 p.factor=(timeWarp(q)?.5:1)*(1-.2*p.stacks)*(p.chain?.5:1)*(p.swap?.25:1);
 if(giant(p)){p.hp=Math.min(p.c.hp,p.hp+50*dt);p.pushTime=0}
 if(p.roll){
 const dir=+p.keys.has("right")-p.keys.has("left");
 if(dir)p.aim=dir;
 p.spin+=clamp(p.aim*8-p.spin,-36*dt,36*dt);
 }
 if(p.at){
 const s=p.at,rate=s.a.kind==="feast"||s.a.kind==="quake"?1:(p.ult?p.c.ult.haste:1)*(timeWarp(q)?.5:1)*(p.chain?.5:1);
 s.t*=s.rate/rate;s.rate=rate;s.total=(s.a.start+s.a.active+s.a.recovery)/rate;
 }
}
export function special(g,p,q){
 if(p.roll&&(p.x<=0&&p.spin<0||p.x>=rules.width&&p.spin>0)){
 p.aim=-Math.sign(p.spin);p.spin*=-.85;g.event("bonk",p);
 }
 if((p.roll&&!p.bump||p.bolt&&!p.boltHit)&&Math.abs(p.x-q.x)<(giant(p)?1.05:.61)&&Math.abs(p.y-q.y)<.9){
 const a=p.c.attacks.rise;
 g.hit(p,q,{a,k:"rise",dir:p.bolt?p.boltDir:Math.sign(p.spin)||p.face,dmg:a.damage*(p.ult?p.c.ult.damage:1)});
 if(p.roll)p.bump=1;else p.boltHit=true;
 }
 if(p.ult&&p.c===pharaoh&&p.drops<20&&10-p.ult+1e-8>=p.drops*.5){
 g.rain.push({owner:p,x:clamp(q.x+(g.random||Math.random)()*.42-.21,0,rules.width),time:.6,glyph:randomGlyph()});p.drops++;
 }
}
export function world(g){
 for(const m of g.army){
 const p=m.owner,q=g.p[1-p.id],d=q.x-m.x;
 m.time=dec(m.time);
 if(Math.abs(d)>.34)m.x+=Math.sign(d)*2.5*dt;
 if(m.hp>0&&Math.abs(d)<.55&&q.y<.5&&g.t+1e-8>=m.next){
 m.next=g.t+.25;g.hurt(p,q,5,true);
 }
 }
 g.army=g.army.filter(m=>m.time&&m.hp>0);
 g.rain=g.rain.filter(r=>{
 r.time=dec(r.time);if(r.time)return true;
 const p=r.owner,q=g.p[1-p.id];
 if(Math.abs(q.x-r.x)<.55)g.hit(p,q,{a:{stun:.3,push:0,stop:0,shake:2},k:"sun",dir:1,dmg:40});
 return false;
 });
}
export function expire(g,p,q){
 for(const k of ["roll","bolt","bump","mark","curse","miss","escape"]){
 if(!p[k]||(p[k]=dec(p[k])))continue;
 if(k==="mark")p.stacks=0;
 if(k==="curse")for(const a of ["rise","storm"])p.cd[a]=cdFor(p,q,a);
 }
 for(const k of ["rise","storm"]){
 if(!p.busy[k])continue;
 const kind=p.c.attacks[k].kind;
 if(kind==="pact"&&p.pact||kind==="lava"&&p.lava||kind==="chain"&&q.chain||kind==="swap"&&q.swap||p.at?.k===k||p.roll&&kind==="roll"||p.bolt&&kind==="bolt"||q.mark&&kind==="mark"||q.curse&&kind==="curse"||kind==="army"&&g.army.some(m=>m.owner===p)||g.shots.some(s=>s.id===p.id&&s.k===k))continue;
 p.busy[k]=false;p.cd[k]=cdFor(p,q,k);
 }
}
