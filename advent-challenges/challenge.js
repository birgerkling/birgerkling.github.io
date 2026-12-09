'use strict';
const $=id=>document.getElementById(id);
const race=new URLSearchParams(location.search).get('mode')==='race';
const day=race?20:13, title=race?'Operation Sleigh Race':'Operation Snowball';
$('name').textContent=$('title').textContent=title;
$('door-number').textContent='ADVENT CHALLENGE · LUCKA '+day;
const instructions=race?'Kör tre varv och kom topp tre bland 20 tävlande. WASD eller piltangenter styr släden. Håll Space i kurvor för att drifta.':'Blått mot rött. Först till 20 elimineringar vinner. WASD för att gå, musen för att sikta och klick för att kasta snöbollar.';
$('description').textContent=burgerAdvent.available(day)?instructions:'Utmaningen öppnar den '+day+' december.';
$('start').disabled=!burgerAdvent.available(day);
const T=THREE;
const scene=new T.Scene();
scene.background=new T.Color(0x82a8ca);
scene.fog=new T.FogExp2(0x9ab8d2,.004);
const camera=new T.PerspectiveCamera(67,1,.08,330);
camera.rotation.order='YXZ';
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
const canvas=renderer.domElement;
$('world').append(canvas);
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
addEventListener('resize',resize);resize();
scene.add(new T.HemisphereLight(0xdcf1ff,0x61738d,1.5));
const sun=new T.DirectionalLight(0xffe0b2,1.25);
sun.position.set(-20,25,-25);scene.add(sun);
const mats={};
function shape(g,geo,c,x,y,z){
  const m=new T.Mesh(geo,mats[c]??=(new T.MeshStandardMaterial({color:c,flatShading:true})));
  m.position.set(x,y,z);g.add(m);return m;
}
const boxes=new Map();
function box(g,w,h,d,c,x,y,z){
  const key=[w,h,d].join(',');
  if(!boxes.has(key))boxes.set(key,new T.BoxGeometry(w,h,d));
  return shape(g,boxes.get(key),c,x,y,z);
}
const cone=new T.ConeGeometry(1,1,7), ball=new T.IcosahedronGeometry(1,0), disc=new T.CircleGeometry(1,14);
function shadow(g,r,x,z){
  const m=shape(g,disc,0xb6cbdc,x,.024,z);m.rotation.x=-Math.PI/2;m.scale.setScalar(r);
}
function tree(x,z,size){
  box(scene,.24*size,.7*size,.23*size,0x78523f,x,.35*size,z);
  for(let i=0;i<3;i++){
    shape(scene,cone,0x234f4d,x,(.9+i*.48)*size,z).scale.set((.8-i*.15)*size,1.15*size,(.8-i*.15)*size);
    shape(scene,cone,0xf4f8ff,x,(1.08+i*.48)*size,z).scale.set((.62-i*.12)*size,.91*size,(.62-i*.12)*size);
  }
  shadow(scene,size,x,z);
}
box(scene,345,.32,345,0xe5f2ff,0,-.17,0);
const rng=(()=>{let seed=47;return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);})();
const keys=new Set();
let playing=false, result=null, clock=0, yaw=0, pitch=0, throwHeld=false;
const touch=matchMedia('(pointer:coarse)').matches;
const inputs=race?[[['KeyA','←'],['KeyD','→']],[['KeyS','Bromsa'],['Space','Drift'],['KeyW','Gas']]]:[[ ['KeyW','↑'],['KeyA','←'],['KeyS','↓'],['KeyD','→'] ],[['Fire','Kasta']]];
for(const list of inputs){
  const group=document.createElement('div');$('input').append(group);
  for(const [key,text] of list){
    const button=document.createElement('button');button.textContent=text;group.append(button);
    button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);keys.add(key);};
    button.onlostpointercapture=()=>keys.delete(key);
  }
}
const keyAliases={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'};
addEventListener('keydown',e=>{if(playing&&['KeyW','KeyA','KeyS','KeyD','Space',...Object.keys(keyAliases)].includes(e.code)){e.preventDefault();keys.add(keyAliases[e.code]??e.code);}});
addEventListener('keyup',e=>keys.delete(keyAliases[e.code]??e.code));
addEventListener('blur',()=>{keys.clear();throwHeld=false;});
function look(dx,dy){if(!race&&playing){yaw-=dx*.0026;pitch=T.MathUtils.clamp(pitch-dy*.0026,-1.15,1.15);}}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)look(e.movementX,e.movementY);});
let drag=null;
canvas.onpointerdown=e=>{
  if(!playing||race)return;
  if(e.pointerType==='touch'){canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};}
  else {throwHeld=true;canvas.requestPointerLock?.()?.catch?.(()=>{});}
};
canvas.onpointermove=e=>{if(drag){look(e.clientX-drag.x,e.clientY-drag.y);drag={x:e.clientX,y:e.clientY};}};
canvas.onlostpointercapture=()=>{drag=null;};
addEventListener('pointerup',()=>{throwHeld=false;});
const cover=[], actors=[], snowballs=[], racers=[];
const score=[0,0];
const teamColors=[0x2388ce,0xbd3b51];
let player=null;
function blocked(x,z,padding=.35){
  return cover.some(c=>Math.abs(x-c.x)<c.w/2+padding&&Math.abs(z-c.z)<c.d/2+padding);
}
function sight(x,z,tx,tz){
  const dist=Math.hypot(tx-x,tz-z),steps=Math.ceil(dist/1.1);
  for(let j=1;j<steps;j++)if(blocked(x+(tx-x)*j/steps,z+(tz-z)*j/steps,0))return false;
  return true;
}
function makeSnowMap(){
  for(const [x,z,w,d] of [[-11,0,9,2],[13,-4,9,2],[-8,-16,3,7],[9,17,3,8],[0,-25,7,2],[0,26,8,2],[-22,16,5,4],[22,-17,4,5]]){
    cover.push({x,z,w,d});
    box(scene,w,1.65,d,0xc0d9eb,x,.82,z);
    box(scene,w+.15,.3,d+.15,0xf8fdff,x,1.65,z);
    for(let i=-Math.floor(w/2);i<Math.floor(w/2);i+=2)box(scene,.9,.42,d,0xe7f5ff,x+i,1.96,z);
    shadow(scene,Math.max(w,d)*.58,x,z);
  }
  for(let i=0;i<55;i++){
    const a=rng()*Math.PI*2,r=35+rng()*37;
    tree(Math.sin(a)*r,Math.cos(a)*r,1.4+rng()*2.2);
  }
  for(let i=0;i<10;i++){
    const model=new T.Group();scene.add(model);
    const team=i<5?0:1;
    shape(model,ball,teamColors[team],0,.87,0).scale.set(.54,.72,.44);
    shape(model,ball,0xffd5ba,0,1.59,0).scale.setScalar(.32);
    shape(model,ball,teamColors[team],0,1.73,0).scale.set(.35,.25,.35);
    for(const x of [-.22,.22])box(model,.22,.46,.25,0x2d3e51,x,.26,0);
    const a={i,team,model,x:0,z:0,hp:100,ready:0,respawn:0};
    actors.push(a);
    if(i===0)player=a;
    resetActor(a);
  }
}
function resetActor(a){
  a.x=(a.i%5-2)*3.3;
  a.z=a.team? -30:30;
  a.hp=100;a.respawn=0;a.ready=clock+(a.i?0.35+rng()*.45:0);
}
function moveActor(a,dx,dz){
  const x=T.MathUtils.clamp(a.x+dx,-32,32),z=T.MathUtils.clamp(a.z+dz,-33,33);
  if(!blocked(x,a.z))a.x=x;
  if(!blocked(a.x,z))a.z=z;
}
function launch(a,dx,dy,dz){
  a.ready=clock+1;
  const mesh=shape(scene,ball,0xfaffff,a.x+dx*.6,1.55+dy*.6,a.z+dz*.6);
  mesh.scale.setScalar(.16);
  snowballs.push({mesh,team:a.team,dx:dx*28,dy:dy*28,dz:dz*28,life:2});
}
function snowStep(dt){
  for(const a of actors){
    if(a.hp===0){a.model.visible=false;if(clock>=a.respawn)resetActor(a);else continue;}
    a.model.visible=a!==player;
    a.model.position.set(a.x,0,a.z);
    if(a===player){
      const vx=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
      const vz=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
      const f=dt*7/Math.max(1,Math.hypot(vx,vz));
      moveActor(a,(vx*Math.cos(yaw)-vz*Math.sin(yaw))*f,(-vx*Math.sin(yaw)-vz*Math.cos(yaw))*f);
      if((throwHeld||keys.has('Fire')||keys.has('Space'))&&clock>=a.ready)launch(a,-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
    }else{
      const targets=actors.filter(t=>t.hp>0&&t.team!==a.team).sort((u,v)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(a.x-v.x,a.z-v.z));
      const target=targets[0];
      if(!target)continue;
      const dx=target.x-a.x,dz=target.z-a.z,dist=Math.hypot(dx,dz)||1;
      const clear=sight(a.x,a.z,target.x,target.z);
      let angle=Math.atan2(dx,dz)+(dist<10?.95*Math.sin(clock+a.i):0);
      if(blocked(a.x+Math.sin(angle)*2,a.z+Math.cos(angle)*2)) {
        const offsets=a.i%2?[.85,-.85,1.6,-1.6,2.4,-2.4]:[-.85,.85,-1.6,1.6,-2.4,2.4];
        angle+=offsets.find(d=>!blocked(a.x+Math.sin(angle+d)*2,a.z+Math.cos(angle+d)*2))??Math.PI;
      }
      moveActor(a,Math.sin(angle)*dt*(clear?3.3:5.1),Math.cos(angle)*dt*(clear?3.3:5.1));
      a.model.rotation.y=Math.atan2(dx,dz);
      if(clear&&dist<31&&clock>=a.ready){
        const aim=Math.atan2(dx,dz)+(rng()-.5)*.11;
        launch(a,Math.sin(aim),7*dist/(2*28*28),Math.cos(aim));
      }
    }
  }
  for(let i=snowballs.length-1;i>=0;i--){
    const b=snowballs[i],p=b.mesh.position;
    p.x+=b.dx*dt;p.y+=b.dy*dt;p.z+=b.dz*dt;b.dy-=7*dt;b.life-=dt;
    const target=actors.find(a=>a.team!==b.team&&a.hp>0&&Math.hypot(a.x-p.x,a.z-p.z)<.62&&p.y>.25&&p.y<1.98);
    if(target&&!(p.y<2&&blocked(p.x,p.z,0))){
      target.hp=Math.max(0,target.hp-20);
      if(!target.hp){
        target.respawn=clock+5;
        if(++score[b.team]===20){void finish(b.team===0,b.team===0?'Blå laget vann!':'Röda laget vann.');return;}
      }
      b.life=0;
    }
    if(b.life<=0||p.y<0||(p.y<2&&blocked(p.x,p.z,0))){scene.remove(b.mesh);snowballs.splice(i,1);}
  }
  camera.position.set(player.x,1.68,player.z);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  $('hud').innerHTML='<b class="team-blue">BLÅ '+score[0]+'</b> · <b class="team-red">RÖD '+score[1]+'</b><small>'+
    (player.hp?'HP '+player.hp+' / 100':'Respawn om '+Math.max(0,Math.ceil(player.respawn-clock))+' s')+'</small>';
}
const radiusX=55,radiusZ=35, tau=Math.PI*2, laps=3;
const track=(a,lane=0)=>new T.Vector3((radiusX+lane)*Math.sin(a),0,(radiusZ+lane)*Math.cos(a));
const boost=[.95,3.55,5.25], ice=[1.85,4.0];
function band(a,markers,width){return markers.some(marker=>Math.abs(a-marker)<width);}
function makeRaceMap(){
  const geometry=new T.BufferGeometry(),vertices=[];
  for(let i=0;i<120;i++){
    const a=i/120*tau,b=(i+1)/120*tau;
    const v=[track(a,-7),track(a,7),track(b,-7),track(b,7)];
    for(const j of [0,1,2,2,1,3])vertices.push(v[j].x,.027,v[j].z);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  const road=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x9cbfd1,side:T.DoubleSide}));
  scene.add(road);
  for(let i=0;i<84;i++){
    const a=i/84*tau;
    const mark=track(a,i%2?7.2:-7.2);
    box(scene,.32,.75,.32,i%3?0x9e364a:0xeed77e,mark.x,.38,mark.z);
    if(!band(a,[0,3.14],.21)){
      const p=track(a,i%2?11+rng()*8:-12-rng()*8);
      tree(p.x,p.z,1.6+rng()*3.2);
    }
    if(band(a,boost,.12)||band(a,ice,.13)){
      const p=track(a,band(a,boost,.12)?-2:2);
      const plate=box(scene,2.8,.055,2.9,band(a,boost,.12)?0x72e7ae:0xc2f4ff,p.x,.066,p.z);
      plate.rotation.y=a;
    }
  }
  for(let i=0;i<8;i++){
    const x=(i-3.5)*5,z=13+rng()*7;
    box(scene,4,2.7,3.5,0xa36b5f,x,1.33,z);
    const roof=box(scene,4.4,.75,4,0xf7fbff,x,3,z);roof.rotation.z=.17;
    box(scene,.95,.8,.08,0xffce70,x,1.62,z+1.79);
  }
  for(let i=0;i<20;i++){
    const model=new T.Group();
    scene.add(model);
    const color=i===0?0xc9234a:[0x306acf,0x3e986f,0xcb8b45,0x8946a4][i%4];
    box(model,1.25,.27,2.2,color,0,.29,0);
    for(const s of [-1,1])box(model,.1,.1,2.35,0xf8ca75,s*.46,.094,0);
    shape(model,ball,color,0,.82,.16).scale.set(.37,.55,.37);
    shape(model,ball,0xffd5b9,0,1.33,.16).scale.setScalar(.28);
    racers.push({model,i,a:0,lane:0,speed:0,time:null,boost:0,drift:0,steer:0});
  }
}
function raceStep(dt){
  const p=racers[0];
  const turn=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  const drift=keys.has('Space')&&turn!==0;
  if(drift)p.drift=Math.min(1.25,p.drift+dt);
  else if(p.drift>0){if(p.drift>=.6)p.boost=1.5;p.drift=0;}
  for(const r of racers){
    if(r.time!==null)continue;
    const a=(r.a%tau+tau)%tau;
    if(r===p){
      const icy=band(a,ice,.19);
      r.steer+=(turn-r.steer)*Math.min(1,dt*(icy?3.2:9));
      r.lane=T.MathUtils.clamp(r.lane+r.steer*(drift?7:5.3)*dt,-9.6,9.6);
      if(band(a,boost,.1)&&Math.abs(r.lane+2)<1.6)r.boost=Math.max(r.boost,.75);
      r.boost=Math.max(0,r.boost-dt);
      const top=(Math.abs(r.lane)>7?12:keys.has('KeyW')?23.6:15)+(r.boost?7:0);
      const desired=keys.has('KeyS')?6:top;
      r.speed+=T.MathUtils.clamp(desired-r.speed,-22*dt,12*dt);
    }else{
      const target=(r.i%5-2)*2.1+Math.sin(clock*.6+r.i)*.8;
      r.lane+=(target-r.lane)*dt*.9;
      const top=17+r.i*.26+Math.sin(a*2+r.i)*.8;
      r.speed=Math.min(top,r.speed+dt*(6+r.i*.22));
    }
    const metric=Math.hypot((radiusX+r.lane)*Math.cos(a),(radiusZ+r.lane)*Math.sin(a));
    const advance=r.speed*dt/metric, previous=r.a;
    r.a+=advance;
    if(r.a>=laps*tau)r.time=clock-dt*(1-(laps*tau-previous)/advance);
    const v=track(r.a,r.lane), ahead=track(r.a+.05,r.lane);
    r.model.position.copy(v);
    r.model.rotation.y=Math.atan2(ahead.x-v.x,ahead.z-v.z);
  }
  const position=1+racers.slice(1).filter(r=>r.time!==null||r.a>p.a).length;
  $('hud').innerHTML='Plats '+position+' / 20 · Varv '+Math.min(laps,Math.max(1,1+Math.floor(p.a/tau)))+' / '+laps+'<small>'+Math.round(p.speed*3.6)+' km/h'+(p.boost?' · BOOST!':'')+'</small>';
  const follow=track(p.a-.14,p.lane);
  camera.position.set(follow.x,6.1,follow.z);
  const target=track(p.a+.16,p.lane);
  camera.lookAt(target.x,1,target.z);
  if(p.time!==null){
    const rank=1+racers.slice(1).filter(r=>r.time!==null&&r.time<p.time).length;
    void finish(rank<=3,'Du kom på plats '+rank+' av 20.');
  }
}
async function finish(won,message){
  playing=false;result=won;
  document.exitPointerLock?.();
  let saved=false;
  if(won){
    const save=()=>burgerAdvent.completeChallenge(day);
    try{saved=navigator.locks?await navigator.locks.request('burgerblox:advent:2026:claim',save):save();}catch{}
  }
  $('title').textContent=won?'Utmaningen klar!':'Försök igen';
  $('description').textContent=message+(won?(saved?' Dina fem belöningar är upplåsta.':' Belöningen gick inte att spara. Försök igen.'):'');
  $('start').textContent='Spela igen';
  $('menu').showModal();
}
function start(){
  if(!burgerAdvent.available(day))return;
  $('menu').close();$('hud').hidden=false;$('input').hidden=!touch;$('aim').hidden=race;
  clock=0;result=null;score.fill(0);keys.clear();throwHeld=false;yaw=0;pitch=0;
  for(const b of snowballs)scene.remove(b.mesh);snowballs.length=0;
  actors.forEach(resetActor);
  racers.forEach(r=>Object.assign(r,{a:r.i===0?0:-Math.floor(r.i/4)*.042,lane:(r.i%4-1.5)*2,speed:0,time:null,boost:0,drift:0,steer:0}));
  playing=true;
  if(!race&&!touch)canvas.requestPointerLock?.()?.catch?.(()=>{});
}
if(race){makeRaceMap();raceStep(0);}else{makeSnowMap();snowStep(0);}
$('start').onclick=start;
$('menu').addEventListener('cancel',e=>e.preventDefault());
$('menu').showModal();
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(playing){clock+=dt;if(race)raceStep(dt);else snowStep(dt);}
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

