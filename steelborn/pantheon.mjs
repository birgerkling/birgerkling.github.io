import {brush,X,F,U} from './arena.mjs';
const gold='#ffc446',white='#fffbe6',silver='#d2e4ff',pi=Math.PI;
let sparks=[];
export function clearSky(){sparks=[]}
export function burst(e,t){
 if(['mirror','thunder','solar','pillar','meteor','rewind','return','chime'].includes(e.type))sparks.push({...e,t});
}
function line(c,x,y,u,v,col,w=1){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function ring(c,x,y,r,col,w=1,h=r){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(x,y,r,h,0,0,pi*2);c.stroke()
}
function glow(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function dial(c,x,y,r,t){
 c.save();c.translate(x,y);c.rotate(t);
 ring(c,0,0,r,gold,2);ring(c,0,0,r*.82,white);
 for(let i=0;i<12;i++){line(c,0,r*.63,0,r,gold);c.rotate(pi/6)}
 line(c,0,0,0,-r*.76,white,2);line(c,0,0,r*.46,r*.3,gold,2);c.restore()
}
function bolt(c,x,y,t){
 for(let j=0;j<12;j++){
  const u=i=>x+Math.sin(i*12+t*34)*(12-i)*1.6;
  line(c,u(j),y*j/12,u(j+1),y*(j+1)/12,gold,5);
  line(c,u(j),y*j/12,u(j+1),y*(j+1)/12,white,2)
 }
}
function spear(c,x,y,l){
 line(c,x,y,x+l,y,'#833619',5);line(c,x,y-1,x+l,y-1,gold,2);
 for(let i=0;i<16;i++)line(c,x+l-i,y-i*.37,x+l-i,y+i*.37,i%4?gold:white,2);
 glow(c,x+l-12,y,14,'#ffb820bb')
}
export function heavens(c,g,t){
 const grey=g.p.some(p=>p.c.id==='death'&&p.ult);
 c.canvas.style.filter=grey?'grayscale(1)':'';
 if(!g.divine)return;
 c.save();
 for(const p of g.p){
 const id=p.c.id;
 if(!p.ult)continue;
 if(id==='death'||id==='sun'){
 c.fillStyle=grey?'#00000066':'#ffb73338';c.fillRect(0,0,480,270);
 glow(c,240,12,290,grey?'#f2ffffaa':'#fff59cca');
 for(let i=-6;i<=6;i++)line(c,240+i*21,0,195+i*45,220,'#ffffef26',14)
 }else if(id==='colossus'){
 c.fillStyle='#06132c99';c.fillRect(0,0,480,270);
 for(let i=0;i<18;i++)glow(c,i*30,14+Math.sin(t+i)*12,66,'#19223fff');
 if(t%1.5<.12)bolt(c,240+Math.sin(Math.floor(t/1.5))*170,83,t)
 }else{
 glow(c,240,114,115,'#bb5a04ab');
 const a=p.ult/10;
 for(const d of [-1,1]){
 line(c,199,116+62*d,281,116+62*d,gold,6);
 for(const side of [-1,1])line(c,240,116,240+side*37,116+d*60,white,2);
 for(let j=1;j<=57;j++)if(d<0?j<58*Math.sqrt(a):j>57*Math.sqrt(a))line(c,240-j*.56,116+d*j,240+j*.56,116+d*j,'#ffba31cb');
 }
 line(c,240,116,240,116+57*Math.sqrt(a),white,2);
 for(let j=0;j<40;j++){c.fillStyle=gold;c.fillRect(240+Math.sin(j*82)*72,180-(t*32+j*23)%130,2,2)}
 }
 }
 for(const s of g.shots){
 const x=X(s.x),y=F-s.y*U-21;
 if(s.a.kind==='clock'){glow(c,x,y,23,'#f78515cc');dial(c,x,y,s.k==='light'?8:15,s.distance*2)}
 if(s.a.kind==='spear'){c.save();c.translate(x,y);c.scale(s.dir,1);spear(c,-42,0,56);c.restore()}
 }
 for(const o of g.objects){
 const x=X(o.x);
 if(o.kind==='meteor'){
  const y=F-o.time*235;
  ring(c,x,F,120,gold,2,12);ring(c,x,F,120*o.time,white,1,9);
  glow(c,x,y,58,'#ff4700ff');glow(c,x,y,28,'#ffffccff');
  for(let i=0;i<10;i++)line(c,x+Math.sin(i)*16,y,x+Math.sin(i)*22,y-45-i*3,'#ffba3588',3)
 }
 if(o.kind==='pillar'&&o.time<.27)for(let i=-3;i<4;i++)line(c,x,F,x+i*11,F+Math.sin(i*4)*7,gold,2);
 if(o.kind==='soul'){
  const y=F-21-o.y*U;glow(c,x,y,17,'#e1faffdd');c.fillStyle=white;c.fillRect(x-5,y-6,10,12);
  for(const d of [-1,1]){c.fillStyle='#2e3147';c.fillRect(x+d*2-1,y-2,2,3);c.fillStyle=silver;c.fillRect(x+d*3-1,y+6,3,3)}
 }
 }
 sparks=sparks.filter(e=>t-e.t<.48);
 for(const e of sparks){
 const a=(t-e.t)/.48,x=X(e.x),y=F-e.y*U;
 c.save();c.globalAlpha=1-a;
 if(e.type==='pillar'){
  const h=110*Math.min(1,a*6);
  c.fillStyle='#804828';c.fillRect(x-19,F-h,38,h);
  for(let j=-2;j<=2;j++)line(c,x+j*7,F-h,x+j*7,F,gold,3);
  line(c,x-24,F-h,x+24,F-h,white,7)
 }else if(e.type==='thunder')bolt(c,x,y,t);
 else if(e.type==='mirror'){c.translate(x,y+20);c.scale(e.face,1);figure(c,{c:{id:'death'},face:e.face,busy:{}},e.t)}
 else if(e.type==='chime'||e.type==='rewind'){
  for(let j=-1;j<2;j++)dial(c,240+120*j,121,63,a*(e.type==='rewind'?-8:5));
 }else if(e.type==='return')spear(c,x+e.face*100*(1-a),y,38);
 else{glow(c,x,y,90,'#fff686ff');ring(c,x,y,4+100*a,white,4)}
 for(let j=0;j<18;j++){const d=(e.type==='rewind'?1-a:a)*(50+j*3);c.fillStyle=j%2||e.type==='mirror'?white:gold;c.fillRect(x+Math.cos(j*7)*d,y+Math.sin(j*7)*d,3,3)}
 c.restore()
 }
 c.restore()
}
// Match sprites are drawn at native arena resolution. The portrait assets
// are reserved for selection. All joints use the simulation's attack phase.
const faces={
 sun:[
 '...g...w...g....','w..gg.wgw.gg....','.wwggwwgwwgg..w.','..wwmggwggmwww..',
 'wwwmmgwwwgmgggg.','..wwmmgggmwwwwg.','wwmmmgggggmmmmg.','.wwmmgdddddggggg',
 '...wmggddwwddd..','..wmmggmdddggg..','...mggmmmdgmwg..','....gmmwwmgmw...',
 '.....mmwwmgm....','.......mmgm.....'],
 colossus:[
 '...rrrrrrr......','..rrrrrbbrrr....','.rrrbbgggbbrr...','rrbbgggggggbr...',
 'rb.ggwwwwgggg...','b.gwwgggmmmmgg..','..gggmmgggggggg.','..gmgmgdddddg...',
 '..gmgmgdwwddgw..','..gmggggddgggg..','..gmmgmgdddgmg..','...gmgmgdddgmg..',
 '...gmmmgdddgmg..','....gmgmggggg...','.....gmmmmm.....'],
 death:[
 '.....mmmmmm.....','....mssssssmm...','...mssdddddssm..','..mssdddddddsm..',
 '..msdddddddddsm.','.msddddddddddsm.','.msdddwwwwwwwdsm','msdddwwwwwwwwwdm',
 'msdddsddwwwddsdm','msdddswwdsdwwsdm','msddddswwdwwsdm.','.msdddswwwwwsdm.',
 '..mssddwdwdwdm..','...mmssddddsm...','......mmmmmm....'],
 chronos:[
 '.......g........','......gwg.......','.....gmwmg......','....gmsmsmg.....',
 '...gmssggsmg....','..gmssgddgsmg...','.gmssgddddgmg...','.gmsgddddwdgg...',
 'gmsgddddgwgdgg..','gmgdddggwwwgggg.','gmgdddddgwgddg..','gmgddddddwddg...',
 '.gmgdddddddg....','..gmggdddgg.....','....gmgggm......']
};
const mix=(a,b,u)=>a+(b-a)*u;
function figure(c,p,t){
 const {box:b,line:l,poly}=brush(c),id=p.c.id,sun=id==='sun',tank=id==='colossus',death=id==='death',time=id==='chronos';
 const ink='#100e1a',rim=death?'#dceaff':tank?'#ffd18d':'#ffe587',metal=death?'#808ba5':tank?'#ba693a':sun&&p.ult?'#fffbdc':'#e39a28',
 shade=death?'#34394d':tank?'#683329':'#8c471c',cloth=death?'#242839':time?'#50192c':'#a31834',light=death?'#fff':tank?'#ffcd76':white;
 const a=p.at,heavy=a?.k==='heavy',cast=p.cast>0,slam=cast&&p.castKind==='pillars',air=!!(p.y||p.v),
 run=p.walk&&!p.stun&&!p.dash&&!air,phase=t*(tank?11:death?22:16),stride=run?Math.sin(phase)*Math.sign(p.walk)*p.face:0;
 const u=a?a.t/a.total:cast?1-p.cast/.28:0;
 const load=Math.sin(pi*Math.min(1,u/.28)),swing=Math.max(0,Math.min(1,(u-.21)/.2)),recover=Math.max(0,(u-.51)/.49);
 const extend=swing*(1-recover),wind=load*(1-swing),guard=!!p.guard;
 const lean=Math.round(p.stun?-4:p.dash?8:guard?-2:extend*(heavy?7:4)-wind*3+stride*2);
 const bounce=Math.round((run?Math.abs(stride)*2:Math.sin(t*3)*.65)+(guard?4:p.dash?5:air?-2:0)+(heavy||slam?extend*4:0));
 const y=(tank?-40:-34)+bounce,w=tank?16:10;
 function beam(x,y,u,v,r,color){l(x-r,y-r,u-r,v-r,color,r*2+1)}
 function armor(x,y,w,h,base=metal){
  b(x-w,y-h-1,2*w+1,2*h+3,ink);b(x-w-1,y-h+1,2*w+3,2*h-1,ink);
  b(x-w,y-h,2*w+1,2*h+1,shade);b(x-w+1,y-h,2*w-1,2*h-1,base);
  b(x-w+1,y-h,2*w-2,1,rim);b(x-w+1,y-h+1,2,h,rim);b(x-w+3,y-h,2,1,white)
 }
 function limb(x,y,u,v,r){
  beam(x,y,u,v,r+1,ink);beam(x,y,u,v,r,shade);beam(x,y,u,v,r-1,metal);l(x-r+1,y,u-r+1,v,rim)
 }
 if(!tank){
  const tail=-(p.dash?53:run?41:death?37:30),flap=Math.sin(t*7)*4-(air||run?9:0);
  for(let i=0;i<3;i++){
   const h=y+4+i*8,v=h+flap+7+i*2;
   poly([[lean,h-7],[-16,h-3],[tail+8,v-5],[tail-3,v+6],[tail+11,v+1],[tail+5,v+9],[-8,h+9],[lean,h+4]],ink);
   poly([[lean,h-6],[-15,h-2],[tail+9,v-4],[tail+1,v+2],[tail+16,v-1],[-8,h+7]],cloth);
   l(tail+7,v,-12,h+2,death?shade:i===2?metal:'#da3945')
  }
 }
 for(const d of [-1,1]){
  const foot=d*(tank?10:7)+(p.dash?d*9:air?d*5:stride*d*10),lift=air?(d>0?10:4):run?Math.max(0,d*Math.cos(phase))*7:0;
  const knee=mix(foot,d*4,.45)+3+lift*.65,ky=-12-lift*.73+bounce*.42;
  limb(d*4,y+15,knee,ky,tank?5:3);limb(knee,ky,foot,-5-lift,tank?4:3);
  armor(knee,ky,tank?5:3,3);armor(foot+2,-3-lift,tank?7:5,2);
  b(foot-3,-1-lift,11,1,ink)
 }
 const hx=lean+2,hy=y-(tank?17:16);
 if(sun||time){
  if(time)dial(c,hx,hy,14,t*.18);
  else{
   ring(c,hx,hy,13,rim,2);
   for(let i=0;i<8;i++){const a=i*pi/4;l(hx+12*Math.cos(a),hy+12*Math.sin(a),hx+17*Math.cos(a),hy+17*Math.sin(a),gold,2)}
  }
 }
 b(lean-6,y-13,14,12,ink);b(lean-4,y-12,10,9,shade);b(lean+3,y-10,3,7,metal);
 armor(lean,y+6,w,10,time||death?cloth:metal);
 for(let i=0;i<3;i++)for(let d of [-1,1]){
  const v=y+1+i*4;l(lean,v+3,lean+d*(w-2),v,shade,2);l(lean,v+2,lean+d*(w-2),v,rim)
 }
 armor(lean,y+14,w,2,ink);
 for(let d=-1;d<=1;d++){
  const x=lean+d*5;
  poly([[x-3,y+15],[x+3,y+15],[x+d*4+4,y+22],[x+d*4,y+25],[x+d*4-4,y+22]],ink);
  b(x-2+d,y+16,5,6,cloth);l(x-2+d,y+22,x+2+d,y+22,rim)
 }
 armor(lean+1,y+14,3,2);armor(lean+1,y+1,3,3,light);
 if(sun)glow(c,lean+1,y+1,10,'#fff291cc');
 const pal={d:ink,m:death||time?shade:tank?'#90462d':'#9b7890',w:light,s:death?'#525a72':'#393045',r:'#bd2339',b:'#62152e',g:metal};
 const head=faces[id];
 head.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.'){
  const x=hx+i-8,v=hy+j-7;
  if(row[i-1]==='.'||!i)b(x-1,v,1,1,ink);
  if(!row[i+1]||row[i+1]==='.')b(x+1,v,1,1,ink);
  b(x,v,1,1,pal[row[i]])
 }});
 if(tank){b(hx-5,hy+7,10,2,shade);l(hx-4,hy-6,hx-12,hy-4,'#9b1d30',3);l(hx-12,hy-3,hx-15,hy+3,cloth,3)}
 if(!tank){b(lean-7,y-9,15,5,cloth);l(lean-5,y-9,lean+3,y-7,death?metal:'#f13f51')}

 // Grip, shaft and blade share one local coordinate system.
 const two=(heavy&&!time)||slam,attack=!!a||slam;
 const angle=guard?-1.57:sun?mix(-1.36,0,extend):tank?-.95-1.42*wind+extend*(heavy||slam?1.39:.93):death?-.99-1.15*wind+extend*(heavy?1.56:1.04):-1.42+.45*extend;
 const gx=lean+(guard?13:tank?17:13)+extend*(sun?12:5)-wind*6;
 const gy=y+(guard?-1:7)+stride*2-wind*14-(tank&&attack?7*extend:0)+ (time&&cast?extend*6:0);
 const length=sun?41+extend*(heavy?27:16):tank?29+extend*16:death?32+extend*12:32;
 const point=(d,n=0)=>[gx+Math.cos(angle)*d-Math.sin(angle)*n,gy+Math.sin(angle)*d+Math.cos(angle)*n];
 function arm(side,x,v){
  const sx=lean+side*(w-1),sy=y-2,ex=(sx+x)/2-3,ey=(sy+v)/2+7-extend*6;
  limb(sx,sy,ex,ey,tank?5:3);limb(ex,ey,x,v,tank?4:2);
  armor(sx,sy,tank?7:5,tank?5:3);armor(x,v,tank?5:3,tank?4:3,death?rim:metal)
 }
 arm(-1,...(two?point(-13):guard?[lean+7,y-7]:[lean-w-3-stride*5+extend*4,y+12+stride*3]));
 if(time){
  const x=lean-w-4-stride*5,v=y-2+Math.sin(t*5)*2;
  glow(c,x,v,10,'#ffc844bb');l(x-4,v-5,x+4,v-5,rim,2);l(x-4,v+5,x+4,v+5,rim,2);
  l(x-3,v-4,x+3,v+4,white);l(x+3,v-4,x-3,v+4,white)
 }
 if(!(sun&&p.busy.rise&&!a)){
  const end=point(length);
  if(attack&&extend>.15&&!sun){
   for(let j=1;j<=4;j++){
    const r=length+(tank?9:4);
    l(...point(r,-j*4),...point(r-4,-j*4-7),death?'#e4faff88':'#ffc53888',2)
   }
  }
  beam(...point(-21),...end,2,ink);beam(...point(-20),...end,1,death?metal:tank||sun?cloth:shade);
  l(...point(-20,-1),...point(length,-1),rim);
  for(let n of [-18,-7,7,length-7])beam(...point(n,-2),...point(n,2),1,metal);
  if(sun){
   poly([point(length-6,-6),point(length+12),point(length-6,6),point(length-3)],gold);
   l(...point(length-5),...point(length+10),white,2);
   if(p.ult||extend>.2)glow(c,...end,16,'#ffb620dd')
  }else if(tank){
   const [x,v]=end;armor(x,v,13,9,shade);
   for(let i=-2;i<=2;i++){b(x+i*5-1,v-4,3,10,metal);b(x+i*5-1,v-4,1,9,rim)}
   b(x-12,v+6,25,2,rim);poly([[x-14,v-5],[x,v-13],[x+14,v-5]],rim);
   poly([[x-9,v-6],[x,v-11],[x+9,v-6]],shade);
   if(p.ult){glow(c,x,v,24,'#ffcd5677');l(x-13,v-6,x-3,v,white,2);l(x-3,v,x+10,v-7,white,2)}
  }else if(death){
   const blade=[[0,-9],[5,-3],[7,9],[4,19],[-5,26],[-16,29],[-7,21],[-3,12],[-4,3]];
   poly(blade.map(([x,v])=>point(length+x,v)),metal);
   for(let j=4;j<8;j++)l(...point(length+blade[j][0],blade[j][1]),...point(length+blade[j+1][0],blade[j+1][1]),white,2);
   armor(...end,3,3,shade);if(p.ult)glow(c,...end,26,'#e6f4ff99')
  }else{glow(c,...end,14,'#ffc040aa');dial(c,...end,9,t*.9)}
 }
 arm(1,gx,gy)
}
export function avatar(c,p,t){
 const id=p.c.id,death=id==='death',sun=id==='sun',x=X(p.x),y=F-Math.round(p.y*U),shine=death?silver:gold;
 if(p.frozen)t=0;
 c.save();c.translate(x,y);c.scale(p.face,1);
 if(p.frozen){dial(c,0,-33,44,0);c.filter='grayscale(1)'}
 if(p.ult||p.spectral){
  glow(c,0,-38,65,shine+'aa');ring(c,0,-42,39,shine,2);
  if(sun||death)for(let i=0;i<16;i++)line(c,37*Math.cos(pi*i/8),-42+37*Math.sin(pi*i/8),50*Math.cos(pi*i/8),-42+50*Math.sin(pi*i/8),shine,2);
  if(sun)c.translate(0,-6)
 }
 if(p.spectral)c.globalAlpha=.5;
 if(death&&(p.walk||p.dash)&&!p.frozen){
  c.save();c.globalAlpha=.18;c.translate(-15*Math.sign((p.dd&&p.dash?p.dd:p.walk)||p.face)*p.face,0);figure(c,p,t-.075);c.restore()
 }
 if(!p.hp)c.rotate(1.48);
 figure(c,p,t);
 if(p.ult||sun||id==='colossus'&&p.hp<p.c.hp||p.spectral||death&&p.walk){
  for(let j=0;j<17;j++){c.fillStyle=j%2?white:shine;c.fillRect(Math.sin(j*31)*36,-(j*17+t*39)%80,2,2)}
 }
 c.restore()
}
