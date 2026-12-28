import {brush,X,F,U} from "./arena.mjs";
import {inferno,ogre,cyburai,warden} from "./data.mjs?v=pharaoh1";
import {phased,reach} from "./generation.mjs?v=pharaoh1";
const images=new Map(),green="#62ffad",violet="#de83ff",gold="#ffcb4b";
for(const f of [inferno,ogre,cyburai,warden]){
 const img=new Image();img.src="steelborn/"+f.name.toLowerCase()+".webp";images.set(f,img);
}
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
 const {line:l,box:b,glow}=brush(c),img=images.get(p.c),x=X(p.x),y=F-Math.round(p.y*U);
 const fire=p.c===inferno,orc=p.c===ogre,cy=p.c===cyburai;
 const color=fire?"#ff5d10":orc?"#ff3539":cy?violet:green;
 if(p.flash)sparks(c,X(p.fadeX),y,t,violet,30);
 if(phased(p)){sparks(c,x,y,t,violet,40);return}
 const s=p.at,f=s?Math.min(1,s.t/s.total):0,hit=s?.a.basic;
 const thrust=hit?Math.sin(Math.PI*Math.min(1,f*1.35)):0;
 const h=orc?66:cy?53:61,w=img.naturalWidth?Math.round(h*img.naturalWidth/img.naturalHeight):50;
 const offset=orc?.52:cy?.56:fire?.58:.55;
 c.save();c.translate(x,y);c.scale(p.face,1);
 if(!p.hp)c.rotate(-1.5);else if(p.stun)c.rotate(-.16);
 if(p.ult||p.pact)glow(0,-26,45,color+"96");
 if(p.momentum||p.dash&&cy){
   for(let i=0;i<9;i++){
     const v=-4-i*5;
     l(0,v,-(p.running||p.dd)*p.face*(p.dash?60:12*p.momentum)*(1+.3*Math.sin(i+t*20)),v,"#af5aff99",2)
   }
 }
 if(img.naturalWidth){
   const stride=p.walk&&!p.y?Math.abs(Math.sin(t*16)):0;
   c.save();c.translate(thrust*6,-Math.round(3*stride));c.rotate(thrust*.16+(p.guard?-.12:0));
   c.drawImage(img,-Math.round(w*offset),-h,w,h);c.restore();
 }else b(-9,-42,18,42,color);
 if(p.guard){l(19,-43,19,-9,"#a4f5ff",2);glow(19,-25,17,"#80cfff77")}
 if(orc&&p.ult){glow(4,-49,12,"#ff0000");b(0,-49,8,2,"#ff2638")}
 if(fire&&(p.pact||p.ult))sparks(c,0,-12,t,color,p.ult?48:15);
 if(fire&&p.ult&&!hit)sword(c,4,-21,-1.05,75,color);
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
