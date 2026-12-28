import {secondActor,scenery} from "./visuals.mjs?v=pharaoh1";
import {brush,F,X,U} from "./arena.mjs";
import {drawKnight} from "./knight.mjs";
import {giant,timeWarp} from "./powers.mjs?v=pharaoh1";
const gold="#ffd264",blue="#3d93fc",ink="#100e20",light="#fff3ba";
function stone(b,x,y,w,h,shine){
 b(x+2,y-1,w-4,h+2,ink);b(x,y+1,w,h-2,ink);
 b(x+1,y+2,w-2,h-4,"#454451");b(x+2,y,w-5,h-3,"#72757a");
 b(x+3,y,w-6,2,"#b2b6aa");b(x+3,y+3,3,h-7,"#91948e");
 b(x+w-6,y+3,2,4,shine?"#c3ff78":"#474553");b(x+w-8,y+7,3,2,shine?"#80ee65":"#474553")
}
function wrap(b,x,y,w,h){
 b(x-1,y-1,w+2,h+2,ink);b(x,y,w,h,"#987254");
 for(let i=0;i<h-1;i+=3){b(x,y+i,w-1,2,"#dac598");b(x+1,y+i,w-3,1,"#fff1c4")}
}
function bolt(line,x,y,n,t){
 for(let i=0;i<n;i+=5)line(x+i,y+Math.sin(i+t*35)*3,x+i+5,y+Math.sin(i+5+t*35)*3,"#a4fcff",2)
}
export function actor(c,p,t,result){
 c.save();
 if(timeWarp(p)||p.bolt){
   if(!p.trail||t-p.trail[0]?.t>.36)p.trail=[];
   if(!p.trail.length||t-p.trail.at(-1).t>.035)p.trail.push({t,x:p.x,y:p.y});
   p.trail=p.trail.filter(v=>t-v.t<.18);
   for(const v of p.trail){
     c.globalAlpha=.22*(1-(t-v.t)/.18);
     actor(c,{...p,ult:0,bolt:0,x:v.x,y:v.y},t,result);
   }
   c.globalAlpha=1;
 }else p.trail=[];
 if(p.grey)c.filter="grayscale(85%)";
 if(p.c.tier===2){secondActor(c,p,t);c.restore();mark(c,p);return}
 if(p.c.name==="KNIGHT"){drawKnight(c,p,t,result);c.restore();mark(c,p);return}
 const {box:b,line:l,glow}=brush(c),a=p.at,k=a?.k,f=a?Math.sin(Math.PI*Math.min(1,a.t/a.total)):0,
 step=p.walk?Math.round(Math.sin(t*16)*4):0,hand=p.guard?-30:-19;
 c.translate(X(p.x),F-Math.round(p.y*U));c.scale(p.face,1);
 if(giant(p))c.scale(2,2);
 if(!p.hp)c.rotate(-1.45);
 if(p.stun)c.rotate(-.16);
 if(p.roll){
 c.save();c.translate(0,-18);c.rotate(p.x/0.46);stone(b,-16,-16,32,32,p.ult);
 for(let i=0;i<6;i++){c.rotate(Math.PI/3);stone(b,-8,-20,16,10,p.ult);b(-5,-21,7,3,"#71ae50")}
 c.restore();for(let i=0;i<10;i++)b(-Math.sign(p.spin)*(i*3+4),-((t*32+i*3)%9),3,3,"#baa583");c.restore();return
 }
 const titan=p.c.name==="TITAN",volt=p.c.name==="VOLT";
 for(const d of [-1,1]){
 const x=d*(titan?9:5)+step*d;
 if(titan)stone(b,x-6,-15,14,14,p.ult);
 else{b(x-4,-16,8,15,ink);b(x-3,-13,6,9,volt?"#25305a":"#b69961");b(x-4,-7,8,2,volt?blue:gold);b(x-4,-4,11,4,ink)}
 }
 c.translate(0,p.land?3:Math.round(Math.sin(t*4)));
 if(titan){
 stone(b,-15,-38,30,26,p.ult);stone(b,-9,-51,18,16,p.ult);
 for(let i=-1;i<=1;i++){b(i*6-4,-52+Math.abs(i),8,4,"#47843d");b(i*6-2,-54,5,3,"#97cb53")}
 b(-6,-45,15,4,ink);b(-4,-44,4,2,"#beff67");b(4,-44,4,2,"#beff67");
 for(const d of [-1,1]){
 const x=d*16+(k==="light"&&d===1?29*f:k==="heavy"?22*f:0);
 const y=k==="storm"?-17-44*f:k==="heavy"?-19-24*Math.sin(a.t/a.total*Math.PI*2):hand;
 l(d*14,-31,x,y,"#474553",10);stone(b,d*17-8,-40,17,15,p.ult);
 b(d*17-6,-41,12,4,"#578f42");b(d*17-4,-42,6,2,"#bbe06b");stone(b,x-8,y-7,17,16,p.ult)
 }
 if(k==="storm"&&!a.used)stone(b,-15,-30-38*Math.min(1,a.t*a.rate),30,26);
 if(p.ult)glow(0,-30,25,"#7bf84260");
 }else if(volt){
 if(timeWarp(p)||p.bolt){glow(0,-22,35,"#297affbb");for(let i=0;i<5;i++)bolt(l,-48,-10-i*7,53,t+i)}
 b(-9,-32,18,20,ink);b(-6,-30,12,13,"#263467");b(-7,-16,15,3,blue);
 l(3,-30,-2,-24,light,2);l(-2,-24,3,-24,blue,2);l(3,-24,-2,-18,light,2);
 b(-9,-45,18,13,ink);b(-7,-44,12,5,"#293557");
 for(let i=0;i<4;i++){l(-6+i*4,-44,-14+i*4,-49-i%2*3,"#8793ae",4);l(-6+i*4,-45,-14+i*4,-50-i%2*3,"#edf7ff")}
 b(-3,-39,4,2,"#77fcff");b(5,-39,4,2,"#77fcff");b(-10,-34,19,4,blue);l(-8,-33,-29,-29+step,blue,4);
 for(const d of [-1,1]){
 const x=d*12+(d>0&&a?.a.basic?15*f:0);
 l(d*6,-28,x,hand,ink,7);b(x-4,hand-4,8,8,"#3568ce");glow(x,hand,10,"#32cfffaa");bolt(l,x-4,hand,8,t)
 }
 if(a?.a.basic)bolt(l,12,hand,(a.a.reach*40-12)*f,t)
 }else{
 wrap(b,-8,-33,16,21);b(-11,-17,22,6,"#174d94");b(-11,-17,22,2,gold);
 b(-11,-46,22,20,ink);wrap(b,-7,-43,14,12);b(-5,-39,13,4,ink);b(-3,-38,3,2,light);b(5,-38,3,2,light);
 for(let i=0;i<6;i++)for(const d of [-1,1])b(d*9-2,-45+3*i,5,3,i%2?gold:"#235da8");
 b(-10,-47,21,4,gold);b(-3,-50,6,6,"#ffa82c");b(-8,-31,17,4,gold);b(-4,-29,9,5,"#2950ae");
 const x=15+f*7,y=k==="storm"?-9+f*9:-6;
 wrap(b,-13,hand-7,6,13);l(5,-25,x,-21,"#e8c690",5);b(x,y-37,3,38,gold);
 glow(x,y-40,13,"#ffab3199");l(x-7,y-42,x,y-36,gold,2);l(x+7,y-42,x,y-36,gold,2);b(x-3,y-45,8,7,gold);b(x-1,y-44,4,5,blue)
 }
 c.restore();mark(c,p)
}
function mark(c,p){
 const {line:l,box:b}=brush(c),x=X(p.x),y=F-p.y*U-(giant(p)?52:24);
 if(p.mark){l(x+4,y-8,x-3,y,gold,3);l(x-3,y,x+3,y,gold,3);l(x+3,y,x-3,y+8,gold,3)}
 if(p.guard&&p.c.name!=="KNIGHT")b(x+p.face*18,y-12,3,26,"#acfaff");
}
function glyph(c,g,x,y,n){
 c.save();c.font=n+"px Hiero, serif";c.fillStyle=gold;c.textAlign="center";c.shadowColor="#ff8d00";c.shadowBlur=6;c.fillText(g,x,y+n*.3);c.restore()
}
export function field(c,g,t){
 scenery(c,g,t);
 const {box:b,glow}=brush(c);
 if(g.p.some(timeWarp))b(0,0,480,220,"#07113185");
 if(g.p.some(p=>p.ult&&p.c.name==="PHARAOH")||g.rain.length){
 b(0,0,480,220,"#180c28af");glow(240,75,60,"#ff8b21dd");
 c.fillStyle="#190e21";c.beginPath();c.arc(240,75,23,0,Math.PI*2);c.fill();
 for(let i=0;i<70;i++)b((i*71+t*41)%480,(i*23+t*17)%220,2,1,"#ffc46588")
 }
 for(const r of g.rain){b(X(r.x)-22,F-3,44,3,gold);glow(X(r.x),F,23,"#ffb900ab");glyph(c,r.glyph,X(r.x),F-18-r.time*305,36)}
 for(const m of g.army){let x=X(m.x);wrap(b,x-5,F-21,10,19);b(x-4,F-17,8,3,ink);b(x-2,F-16,5,1,gold);b(x-6,F-25,12*m.hp/200,2,gold)}
 for(const s of g.shots){
 let x=X(s.x),y=F-s.y*U-20;
 if(s.glyph){for(let i=1;i<13;i++)b(x-i*s.dir*2,y+5*Math.sin(i+t*24),2,1,"#ffce67ab");glyph(c,s.glyph,x,y,s.k==="light"?17:28)}
 if(s.a.kind==="rock")stone(b,x-11,y-11,22,22)
 }
}
