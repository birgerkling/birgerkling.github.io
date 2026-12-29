import {X,F,U} from './arena.mjs';
const gold='#ffc446',white='#fffbe6',silver='#d2e4ff',pi=Math.PI;
const images={};
for(const id of ['sun','death','chronos','colossus']){
 const img=images[id]=new Image();img.src='steelborn/'+id+'.png';
}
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
 else if(e.type==='mirror')c.drawImage(images.death,x-62,y-48,100,67);
 else if(e.type==='chime'||e.type==='rewind'){
  for(let j=-1;j<2;j++)dial(c,240+120*j,121,63,a*(e.type==='rewind'?-8:5));
 }else if(e.type==='return')spear(c,x+e.face*100*(1-a),y,38);
 else{glow(c,x,y,90,'#fff686ff');ring(c,x,y,4+100*a,white,4)}
 for(let j=0;j<18;j++){const d=(e.type==='rewind'?1-a:a)*(50+j*3);c.fillStyle=j%2||e.type==='mirror'?white:gold;c.fillRect(x+Math.cos(j*7)*d,y+Math.sin(j*7)*d,3,3)}
 c.restore()
 }
 c.restore()
}
export function avatar(c,p,t){
 const id=p.c.id,img=images[id],death=id==='death',sun=id==='sun',tank=id==='colossus',h=tank?78:68,w=h*img.width/(img.height||1),offset=death?.596:sun?.55:.5;
 if(!img.naturalWidth)return;
 const x=X(p.x),y=F-Math.round(p.y*U),a=p.at,u=a?a.t/a.total:0,hit=Math.sin(pi*u),heavy=a?.k==='heavy',shine=death?silver:gold;
 c.save();c.imageSmoothingEnabled=false;c.translate(x,y);c.scale(p.face,1);
 if(p.frozen){dial(c,0,-33,44,0);c.filter='grayscale(1)'}
 if(p.ult||p.spectral){
 glow(c,0,-38,65,shine+'aa');ring(c,0,-42,39,shine,2);
 if(sun||death)for(let i=0;i<16;i++)line(c,37*Math.cos(pi*i/8),-42+37*Math.sin(pi*i/8),50*Math.cos(pi*i/8),-42+50*Math.sin(pi*i/8),shine,2);
 if(sun){c.translate(0,-6);c.filter='brightness(1.7)'}
 }
 if(p.spectral)c.globalAlpha=.5;
 if(death&&(p.walk||p.dash)&&!p.frozen){
 c.save();c.globalAlpha=.22;for(let i=1;i<=3;i++)c.drawImage(img,-w*offset-i*10,-h,w,h);c.restore()
 }
 if(!p.hp)c.rotate(1.35);else if(p.stun)c.rotate(-.16);else if(p.guard)c.scale(1,.86);
 const stride=p.walk&&!p.frozen?Math.sin(t*21)*4:0;
 c.translate(hit*5,-Math.abs(stride)*.55);
 const cut=sun?.735:tank?.67:1;
 if(sun||tank){
 // Draw the weapon independently around the grip for swings and thrusts.
 const dx=w*(cut-offset);
 c.drawImage(img,0,0,img.width*cut,img.height,-w*offset,-h,w*cut,h);
 if(!sun||!p.busy.rise){
 c.save();c.translate(dx+6,-h*.5);
 if(sun&&a){spear(c,-26,0,32+hit*(a.a.reach*40-dx));if(heavy)glow(c,hit*64,0,27,'#fff093da')}
 else{
 const swing=p.cast?1.98*(p.cast/.28):heavy?hit*2.15:hit*1.48;
 c.rotate(swing);c.scale(1,1+hit*.72);
 c.drawImage(img,img.width*cut,0,img.width*(1-cut),img.height,-6,-h*.5,w*(1-cut),h);
 if(tank&&p.ult)for(let j=0;j<7;j++)line(c,j*4-7,-27+Math.sin(j+t*40)*5,j*4-3,-27+Math.sin(j+1+t*40)*5,white,2);
 c.restore()
 }
 if(sun&&a)c.restore()
 }
 }else{
 c.rotate(death?hit*.33:p.cast?-.17:hit*.15);
 c.drawImage(img,-offset*w,-h,w,h);
 if(death&&a){c.strokeStyle=silver;c.lineWidth=heavy?5:3;c.beginPath();c.arc(0,-34,a.a.reach*U*hit,-1.2+u,.34+u);c.stroke()}
 }
 if(p.ult||sun||tank&&p.hp<p.c.hp||p.spectral||death&&p.walk){
 for(let j=0;j<17;j++){c.fillStyle=j%2?white:shine;c.fillRect(Math.sin(j*31)*36,-(j*17+t*39)%80,2,2)}
 }
 c.restore()
}