import {rules} from './data.mjs?v=divine1';
const hz=rules.tick,step=1/hz,span=3*hz;
const cool=(p,k)=>p.c.attacks[k].cd*(p.ult&&['sun','death'].includes(p.c.id)?.5:1);
const dec=(x,d=step)=>x<=d+1e-8?0:x-d;
const heal=(p,n)=>p.hp=Math.min(p.c.hp,p.hp+n);
export function init(g){
 g.divine=g.p.some(p=>p.c.tier===3);
 g.objects=[];g.frame=0;
 if(!g.divine)return;
 if(g.p.some(p=>p.c.id==="chronos"))g.history=new Array(span+1);
 for(const p of g.p)Object.assign(p,{souls:0,spectral:0,frozen:0,tempo:g.p[1-p.id].c.id==='chronos'?.8:1});
}
// Only transient combat data enters the ring. Static fighter definitions,
// input devices, match results, network state and money stay outside it.
function snapshot(g){
 const fighters=g.p.map(p=>{
   const {c,keys,readout,...s}=p;
   return s;
 });
 return structuredClone({fighters,shots:g.shots,objects:g.objects,stop:g.stop,t:g.t});
}
export const past=g=>g.frame>=span?g.history?.[(g.frame-span)%(span+1)]:null;
function rewind(g,p){
 const old=structuredClone(past(g)),offset=g.t-old.t;
 for(const f of g.p){
   const {c,keys,hp,cd,charge,ult,escapeId}=f,s=old.fighters[f.id];
   for(const k of Object.keys(f))delete f[k];
   Object.assign(f,s,{c,keys,hp,escapeId});
   f.last+=offset;f.linkUntil+=offset;
   if(f.queue)f.queue.until+=offset;
   if(c.id==="chronos")f.ult=ult;
   if(f===p){f.cd.rise=cd.rise;f.cd.storm=22;f.charge=charge;f.busy.rise=false;f.busy.storm=false;heal(f,200)}
 }
 g.objects=old.objects;g.shots=old.shots;g.stop=old.stop;
 g.event('rewind',p);
}
export function input(g,p,k){
 if(p.c.tier!==3)return false;
 const q=g.p[1-p.id],id=p.c.id;
 if(p.frozen){if(k==='guard')p.keys.delete(k);return k!=='left'&&k!=='right'}
 if(k!=='rise'&&k!=='storm')return false;
 if(id==='death'&&k==='rise'){
   if(!p.cd.rise){
     g.event('mirror',p);
     p.x=rules.width-p.x;p.stun=p.dash=p.pushTime=p.wall=p.bounce=p.miss=p.escapeTicks=p.escapeTransit=0;
     q.streak=q.combo=q.sum=0;q.last=q.linkUntil=-10;
     p.cd.rise=cool(p,k);p.face=Math.sign(q.x-p.x)||p.face;
   }
   return true;
 }
 if(p.cd[k]||p.busy[k]||p.stun||p.dash||p.miss||p.wind||p.lock||p.guard||p.at&&!p.at.a.cancel)return true;
 const dir=Math.sign(q.x-p.x)||p.face;
 const add=(kind,x,time,extra={})=>g.objects.push({id:p.id,k,kind,x,time,dir,...extra});
 const a=p.c.attacks[k],dmg=a.damage*(p.ult?p.c.ult.damage:1);
 switch(a.kind){
 case 'freeze':
   q.frozen=3;q.guard=false;q.keys.delete('guard');q.motion=q.queue=null;
   p.busy.rise=true;g.event('chime',p);break;
 case 'rewind':
   if(past(g))rewind(g,p);
   return true;
 case 'bless':add('bless',p.x,2);break;
 case 'pillars':
   for(let i=0;i<3;i++)add('pillar',p.x+dir*(1.15+i*1.35),.28+i*.5,{dmg});
   break;
 case 'meteor':add('meteor',q.x,1,{dmg});break;
 case 'spear':
   g.shots.push({a,k,dir,id:p.id,x:p.x,y:p.y,distance:0,dmg});
   break;
 case 'release':
   if(!p.souls||p.spectral)return true;
   for(let i=0;i<p.souls;i++)add('soul',p.x-dir*i*.36,8,{hp:1,y:p.y+i*.13,dmg});
   p.souls=0;break;
 default:return false;
 }
 p.face=dir;p.at=null;p.busy[k]=true;
 if(a.kind!=='bless'){p.cast=.28;p.castKind=a.kind;g.event(k,p)}
 return true;
}
export function onHit(g,p,q,a,damage,blocked){
 if(!damage||!g.divine)return;
 if(a.kind==='spear')g.event('solar',q);
 if(!a.basic||blocked)return;
 if(p.c.id==='sun')for(const k of ['rise','storm'])p.cd[k]=Math.max(0,p.cd[k]-.5*a.basic);
 if(p.c.id==='colossus'&&p.ult)g.event('thunder',q);
 if(p.c.id==='death'&&!p.spectral){
   p.souls=Math.min(5,p.souls+a.basic);
   if(p.souls===5)p.spectral=5;
 }
}
export function advance(g){
 if(g.history)g.history[g.frame%(span+1)]=snapshot(g);
 g.frame++;
 for(const p of g.p){
   const q=g.p[1-p.id];
   if(p.c.id==='colossus')heal(p,10*step);
   if(p.frozen)continue;
   if(p.spectral&&!(p.spectral=dec(p.spectral)))p.souls=0;
   if(p.cast)p.cast=dec(p.cast);

 }
 for(const o of g.objects){
   const p=g.p[o.id],q=g.p[1-o.id];
   if(p.frozen)continue;
   o.time=dec(o.time);
   if(o.kind==='soul'){
     if(!o.hp){o.time=0;continue}
     const dx=q.x-o.x,dy=q.y-o.y,d=Math.hypot(dx,dy)||.001;
     const v=Math.min(1,4*step*p.tempo/d);
     o.x+=dx*v;o.y+=dy*v;
     const strike=q.at;
     if(!q.frozen&&strike&&strike.a.basic&&!strike.a.projectile&&strike.t*strike.rate>=strike.a.start&&strike.t*strike.rate<strike.a.start+strike.a.active&&Math.abs(dy)<.9&&-dx*strike.dir>=0&&Math.abs(dx)<=strike.a.reach)o.hp=0;
     for(const s of g.shots)if(s.id===q.id&&!s.used&&!q.frozen&&Math.abs(s.x-o.x)<.42&&Math.abs(s.y-o.y)<.8){s.used=true;o.hp=0;break}
     if(!o.hp||!o.time){o.time=0;continue}
     if(d>.32)continue;
     o.time=0;
   }else if(o.time)continue;
   if(o.kind==='bless'){heal(p,500);g.event('thunder',p);continue}
   const dx=q.x-o.x;
   if(o.kind!=='soul'){
     g.event(o.kind,p,{x:o.x,y:0});
     for(const z of g.objects)if(z.kind==='soul'&&z.id!==o.id&&Math.abs(z.x-o.x)<=(o.kind==='meteor'?3:.98))z.hp=z.time=0;
   }
   if(o.kind==='meteor'&&Math.abs(dx)>3||o.kind==='pillar'&&Math.abs(dx)>.98)continue;
   g.hit(p,q,{a:p.c.attacks[o.k],k:o.k,dir:o.kind==='meteor'?Math.sign(dx)||o.dir:o.dir,dmg:o.dmg});
   if(g.result!==null)return;
 }
 g.objects=g.objects.filter(o=>o.time);
}
export function timers(g){
 for(const p of g.p){
   if(p.c.id==='chronos'&&p.ult){
     heal(p,40*step);g.hurt(p,g.p[1-p.id],40*step);
     if(g.result!==null)return;
   }
   if(p.c.tier!==3)continue;
   if(p.frozen){if(p.c.id==='chronos')p.ult=dec(p.ult);continue}
   if(p.miss)p.miss=dec(p.miss);
   for(const k in p.cd)p.cd[k]=dec(p.cd[k],step*p.tempo);
   for(const k of ['rise','storm'])if(p.busy[k]&&!g.objects.some(o=>o.id===p.id&&o.k===k)&&!g.shots.some(s=>s.id===p.id&&s.k===k)&&!(k==='rise'&&p.c.id==='chronos'&&g.p[1-p.id].frozen>step+1e-8)){
     p.busy[k]=false;p.cd[k]=cool(p,k);
     if(p.c.id==='sun'&&k==='rise')g.event('return',p);
   }
   p.ult=dec(p.ult);
 }
 for(const p of g.p)if(p.frozen)p.frozen=dec(p.frozen);
}
