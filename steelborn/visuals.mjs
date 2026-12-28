import {brush,X,F,U} from "./arena.mjs";
import {inferno,ogre,cyburai,warden} from "./data.mjs?v=pharaoh1";
import {phased,reach} from "./generation.mjs?v=pharaoh1";
const green="#62ffad",violet="#de83ff",gold="#ffcb4b";
function links(c,x,y,u,v){
 const n=Math.ceil(Math.hypot(u-x,v-y)/6);
 c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
 for(let j=0;j<n;j++){
  c.strokeStyle="#092538";c.lineWidth=3;c.strokeRect(j*6,-2,7,4);
  c.lineWidth=1;c.strokeStyle=j%2?green:"#e5fff3";c.strokeRect(j*6,-2,7,4)
 }
 c.restore()
}
function sword(c,x,y,a,len,color){
 const {line:l}=brush(c);c.save();c.translate(x,y);c.rotate(a);
 l(-3,0,len,0,color,3);l(0,1,len,1,"#fff");l(0,-2,0,4,"#ffe7aa",2);c.restore()
}
function sparks(c,x,y,t,color,n=18){
 const {box:b}=brush(c);
 for(let i=0;i<n;i++){
 const a=(i*.47+t*2)%1;
 b(x+Math.sin(i*7.7+t*4)*(8+12*a),y-a*44,2,3,i%3?color:"#fff8a5")
 }
}
export function status(c,p,t){
 const x=X(p.x),y=F-p.y*U;
 if(p.burn)sparks(c,x,y,t,"#ff6315");
 if(p.chain){links(c,x-16,y-36,x+15,y-14);links(c,x-15,y-14,x+16,y-36);links(c,x-18,y-25,x+18,y-25)}
 if(p.portal)sparks(c,x,y,t,green,36)
}
export function secondActor(c,p,t){
 const {line:l,box:b,glow}=brush(c),x=X(p.x),y=F-Math.round(p.y*U);
 const fire=p.c===inferno,orc=p.c===ogre,cy=p.c===cyburai;
 const color=fire?"#ff5d10":orc?"#ff3539":cy?violet:green;
 if(p.flash)sparks(c,X(p.fadeX),y,t,violet,30);
 if(phased(p)){sparks(c,x,y,t,violet,40);return}
 const s=p.at,f=s?Math.min(1,s.t/s.total):0,hit=s?.a.basic;
 const thrust=hit?Math.sin(Math.PI*Math.min(1,f*1.35)):0;
 c.save();c.translate(x,y);c.scale(p.face,1);
 if(!p.hp)c.rotate(-1.5);else if(p.stun)c.rotate(-.16);
 if(p.ult||p.pact)glow(0,-26,45,color+"96");
 if(p.momentum||p.dash&&cy){
   for(let i=0;i<9;i++){
     const v=-4-i*5;
     l(0,v,-(p.running||p.dd)*p.face*(p.dash?60:12*p.momentum)*(1+.3*Math.sin(i+t*20)),v,"#af5aff99",2)
   }
 }
 const ink="#100e20", metal=fire?"#633348":orc?"#788833":cy?"#40365f":"#344555",
 edge=fire?"#ffb74b":orc?"#bfd05e":cy?"#cfbbff":"#dcc3bf",
 cloth=fire?"#a51e39":orc?"#a63a2e":cy?"#882ab8":"#176350",
 shine=fire?"#fff050":orc?p.ult?"#ff2034":"#ffcb42":cy?"#ffafff":green;
 const phase=t*(orc?11:cy?21:15),stride=p.walk&&!p.stun&&!p.dash;
 function plate(x,y,w,h,base=metal,rim=edge){
   b(x+1,y-1,w-2,h+2,ink);b(x-1,y+1,w+2,h-2,ink);
   b(x,y,w,h,base);b(x+1,y,w-2,1,rim);b(x,y+1,2,h-3,rim);
   b(x+2,y+h-3,w-2,3,"#100e2066");
 }
 function limb(x,y,u,v,n){
   l(x-n/2-1,y-n/2-1,u-n/2-1,v-n/2-1,ink,n+2);
   l(x-n/2,y-n/2,u-n/2,v-n/2,metal,n);
 }
 for(const d of [-1,1]){
   const step=p.y?d*4:p.dash?d*7:stride?Math.sin(phase)*6:0;
   const foot=d*((orc?9:5)+step),lift=p.y?(d>0?7:2):stride?Math.max(0,d*Math.cos(phase)*5):0;
   limb(d*4,-16,foot,-5-lift,orc?9:6);
   plate(foot-(orc?5:3),-7-lift,orc?13:9,6,orc?"#5e3a32":metal);
   b(foot-2,-5-lift,5,1,orc?edge:color)
 }
 c.translate(Math.round(p.dash?6:thrust*4),p.land?3:p.guard?2:stride?Math.round(Math.abs(Math.cos(phase))*2):0);
 const wind=Math.round(Math.sin(t*7)*2),shoulder=orc?14:9;
 if(!orc){
   for(const d of [0,1]){
     const u=-21-d*6-(p.walk||p.dash?7:0),v=(cy?-34:-11)+wind+d*5;
     l(-6,-33,u/2,v-4,ink,6);l(u/2,v-4,u,v,ink,5);
     l(-6,-32,u/2,v-3,cloth,4);l(u/2,v-3,u,v+1,cloth,3);
     b(u,v+1,4,1,color)
   }
 }
 const w=orc?15:cy?8:10;
 plate(-w,-34,2*w,20);
 for(const d of [-1,1]){
   l(d*7,-31,d*2,-26,orc?"#623426":edge,2);
   if(fire)l(d*6,-21,0,-26,color,2);
   if(!orc)plate(d*6-3,-17,6,8,cloth);
 }
 b(-w,-19,2*w,4,ink);b(-2,-19,6,4,gold);b(0,-18,2,2,cloth);
 if(orc){
   for(let i=-3;i<=3;i++)b(i*4-2,-38,5,7+Math.abs(i)%2*3,i%2?"#af897a":"#f5d6ab");
   plate(-10,-50,21,17);
   for(const d of [-1,1]){
     l(d*9,-45,d*15,-48,metal,4);
     b(d*6-1,-40,3,6,"#fff3c9");b(d*6,-42,2,3,"#fff3c9");
     b(d*5,-45,5,3,ink);b(d*5+1,-44,3,2,shine)
   }
   b(0,-42,5,4,"#df7440");b(-4,-35,12,4,"#e8c89f");b(-1,-32,6,4,"#bc9681");
   if(p.ult)glow(3,-43,12,"#ff000088")
 }else{
   plate(-8,-47,18,14);b(-6,-43,16,8,ink);
   for(const d of [-1,1]){
     if(fire||cy){
       const a=d*10;
       l(d*6,-45,a,-51,ink,5);l(a,-51,d*7,-56,ink,3);
       l(d*6+1,-45,a+1,-51,fire?color:edge,3);l(a+1,-51,d*7+1,-55,edge,1)
     }else{
       b(d*7,-52,3,7,edge);b(d*7,-53,2,2,ink);
       b(d*5+1,-43,2,7,green)
     }
   }
   if(cy){l(-6,-43,3,-39,violet,2);l(3,-39,9,-43,shine,2);b(2,-40,3,2,"#fff")}
   if(fire){b(0,-49,3,8,color);b(-4,-41,5,2,shine);b(5,-41,4,2,shine);b(1,-37,5,1,color)}
   if(p.c===warden){b(1,-43,2,8,green);plate(-2,-53,7,7,edge);b(0,-51,3,3,ink);b(1,-48,1,2,ink);links(c,-8,-31,5,-22)}
   b(-9,-34,19,4,cloth);b(-6,-33,12,1,color);b(0,-27,4,4,shine)
 }
 for(const d of [-1,1]){
   const swing=hit&&(!cy||hit===2||d===(p.blade?1:-1));
   const x=p.guard?12+d*3:d*(shoulder+4)+(swing?thrust*(d<0?22:9):0);
   const v=p.guard?-30+d*5:swing?-21-8*thrust:orc&&d>0?-29:-20+(stride?d*Math.sin(phase)*3:0);
   limb(d*shoulder,-29,x,v,orc?9:5);
   plate(d*shoulder-5,-35,orc?13:10,9,orc?"#655367":metal,orc?"#dbc8b7":edge);
   if(orc||fire)b(d*shoulder,-38,3,5,orc?"#ffeac9":gold);
   if(!swing&&!(s?.a.kind==="quake"||s?.a.kind==="phantom")){
     if(cy)sword(c,x,v,d>0?(p.guard?-1.35:-.53):2.76,21,violet);
     if(d>0&&fire){
       const len=p.ult?75:32;
       sword(c,x,v,-1.05,len,color);sword(c,x+2,v,-1.05,len-3,gold);b(x-5,v-5,13,3,gold)
     }
     if(d>0&&orc&&s?.a.kind!=="feast"){
       l(x,v,x+6,v-30,ink,6);l(x+1,v,x+7,v-30,"#a06638",4);
       plate(x+1,v-33,14,20,"#774126","#d89550");
       for(const y of [v-30,v-20]){b(x+1,y,14,3,"#a2999c");b(x+15,y,4,2,"#fff3ce")}
     }
     if(d>0&&p.c===warden){
       links(c,x,v,x+9,-10+wind);plate(x+5,-14+wind,10,10);b(x+8,-11+wind,4,4,green);glow(x+10,-9,10,"#35ff9955")
     }
   }
   plate(x-3,v-3,orc?9:7,7)
 }
 if(fire&&(p.pact||p.ult))sparks(c,0,-12,t,color,p.ult?48:15);
 if(s?.a.kind==="feast"&&!s.used){
   const dy=Math.sin(t*20)*3;l(24,-29,12,-42+dy,"#ffdfb4",4);b(5,-48+dy,15,12,"#bc5424");b(7,-47+dy,9,4,gold)
 }
 if(cy&&p.ult)for(let i=p.drops;i<10;i++){
   const a=i*Math.PI/5+t*1.7;sword(c,Math.cos(a)*39,-32+Math.sin(a)*31,a+1.57,14,violet)
 }
 if(hit||s?.a.kind==="phantom"||s?.a.kind==="quake"){
   const span=hit?reach(p,s.a)*U:58,angle=(f-.39)*2.8;
   if(cy){
    for(const d of [-1,1])if(hit!==1||d===(p.blade?1:-1)){
      const dy=d*(f-.39)*50;
      l(2,-24+d*15,span,-24-d*15+dy,"#972de8",5);l(2,-23+d*15,span,-23-d*15+dy,"#fffaff",2)
    }
   }else if(fire){
    c.save();c.rotate(angle*.25);sword(c,6,-25,angle,span-6,color);sword(c,6,-22,angle,span-9,gold);c.restore()
   }else if(orc){
    c.save();c.translate(4,-25);c.rotate(s.a.kind==="quake"?-1.6+Math.pow(Math.min(1,s.t/.8),3)*2.05:angle);
    l(0,0,span-8,0,"#865227",6);b(span-28,-7,26,17,"#622f1d");b(span-26,-5,22,4,"#c28242");
    for(let i=0;i<3;i++)l(span-24+8*i,-6,span-22+8*i,-12,"#e6d5bd",3);c.restore()
   }else links(c,6,-30,span*Math.min(1,thrust*1.1),-26+Math.sin(f*7)*9)
 }
 c.restore();
}
export function scenery(c,g,t){
 const {box:b,line:l,glow}=brush(c);
 for(const p of g.p){
  if(p.ult&&p.c===ogre)b(0,0,480,F,"#64031565");
  if(p.ult&&p.c===warden){
    b(0,0,480,F,"#062a27bb");glow(240,110,150,"#30ff9555");
    for(let i=0;i<480;i+=35){b(i,0,6,F,"#05141ebb");b(i,0,1,F,"#38a579")}
    for(let i=0;i<6;i++)links(c,i*90,0,i*90+16,64+24*Math.sin(i))
  }
  if(p.lava)for(let i=0;i<480;i+=4){
    const y=F-3+Math.sin(i*.27+t*12)*2;
    b(i,y,4,36,"#bd290f");b(i,y,4,5,gold);b(i,y+6,4,7+Math.sin(i+t*6)*6,"#ff6910")
  }
  if(p.quake)for(let i=0;i<480;i+=12)l(i,F,i+8,F+18*Math.sin(i)*p.quake*3,gold,2)
 }
 for(const r of g.chains){
   const x=X(r.x);glow(x,F,28,"#54ffae99");b(x-23,F-4,46,3,green);
   if(r.burst){links(c,x,F,x,F-135);links(c,x-12,F,x+9,F-110)}
   else {b(x-2,F-23,4,10,gold);b(x-2,F-10,4,3,gold)}
 }
 for(const s of g.shots){
   const x=X(s.x),y=F-21-s.y*U,d=s.dir;
   switch(s.a.kind){
   case "chain":links(c,X(g.p[s.id].x),F-25,x,y);glow(x,y,10,green);break;
   case "orbit":sword(c,x,y,d<0?Math.PI:0,18,violet);break;
   case "cross":
    glow(x,y,21,"#b418faaa");for(let i=0;i<4;i++)for(const a of [-1,1])l(x-13-i*5*d,y-a*13,x+13-i*5*d,y+a*13,i?"#c445fb55":"#fff",3);break;
   case "feast":sword(c,x-7,y,Math.sin(t*18),13,"#ffebc5");break;
   case "wave":for(let i=0;i<5;i++)l(x-i*4*d,F,x-i*4*d+5,F-15+i*3,"#ff6428",3);break;
   }
 }
}
