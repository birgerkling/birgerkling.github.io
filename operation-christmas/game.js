'use strict';
const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x192f52);
scene.fog = new THREE.FogExp2(0x243652, .005);
const camera = new THREE.PerspectiveCamera(69, 1, .06, 400);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
$('world').append(renderer.domElement);
const canvas = renderer.domElement;
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
scene.add(new THREE.HemisphereLight(0xe0e8ff, 0xb29ca4, 1.47));
const moon = new THREE.DirectionalLight(0x9dbfff, .85);
moon.position.set(-32, 54, 25);
moon.castShadow = true;
Object.assign(moon.shadow.camera, {left:-65,right:65,top:65,bottom:-65,far:170});
moon.shadow.mapSize.set(2048,2048);
scene.add(moon);
function group(parent, x=0,y=0,z=0) {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(x,y,z);
  return g;
}
const materials = new Map();
const geometries = new Map();
function geometry(key,create) {
  if(!geometries.has(key)) geometries.set(key,create());
  return geometries.get(key);
}
function mesh(parent, geometry, color, x,y,z, glow=false) {
  const id = color + ':' + glow;
  if (!materials.has(id)) materials.set(id,new THREE.MeshStandardMaterial({color, flatShading:true, emissive:glow ? color : 0, emissiveIntensity:.75}));
  const m = new THREE.Mesh(geometry,materials.get(id));
  m.position.set(x,y,z);
  m.castShadow = !glow;
  m.receiveShadow = !glow;
  parent.add(m);
  return m;
}
const box = (g,w,h,d,c,x,y,z,e) => mesh(g,geometry('box:'+w+':'+h+':'+d,()=>new THREE.BoxGeometry(w,h,d)),c,x,y,z,e);
const cone = (g,r,h,c,x,y,z,s=7) => mesh(g,geometry('cone:'+r+':'+h+':'+s,()=>new THREE.ConeGeometry(r,h,s)),c,x,y,z);
const ball = (g,r,c,x,y,z,e) => mesh(g,geometry('ball:'+r,()=>new THREE.IcosahedronGeometry(r,0)),c,x,y,z,e);
function light(g,x,y,z,c,intensity,distance) {
  const l = new THREE.PointLight(c,intensity,distance,1.3);
  l.position.set(x,y,z);
  g.add(l);
  return l;
}
const gold=0xffc15d, red=0xb31f38, timber=0x613326, snow=0xe5edff, glass=0xffc56a;
const items=['Leksaksbil','Nallebjörn','Cykel'];
const icons=['🚗','🧸','🚲'];
const colors=[0xc82f50,0x3665af,0x238463];
const lengths=[4,8,12];
const workshop=group(scene);
const doorwayHalfWidth=1.8;
const doorwayZ=6;
box(scene,410,.4,410,snow,0,-.23,0);
box(workshop,14,.18,12,0x89583d,0,.03,0);
for(let i=-6;i<=6;i++) box(workshop,.025,.02,12,0x4b2f27,i,.13,0);
for (let i=0;i<10;i++) {
  const y=.29+i*.47;
  box(workshop,14,.45,.32,timber,0,y,-6);
  for(const side of [-1,1]){
    box(workshop,7-doorwayHalfWidth,.45,.32,timber,side*(7+doorwayHalfWidth)/2,y,doorwayZ);
  }
  for(const x of [-7,7]) {
    if(i<3||i>6) box(workshop,.32,.45,12,timber,x,y,0);
    else for(const z of [-4,4]) box(workshop,.32,.45,4,timber,x,y,z);
  }
}
box(workshop,14.4,.28,12.4,0x49312b,0,4.85,0);
for(const x of [-7,7]) {
  const pane=box(workshop,.09,1.9,4,0x6894c0,x,2.4,0);
  pane.material=new THREE.MeshStandardMaterial({color:0x719fcd,transparent:true,opacity:.22});
  for(const z of [-2,0,2]) box(workshop,.2,2,.1,timber,x,2.4,z);
  for(const y of [1.4,2.4,3.4]) box(workshop,.2,.1,4.15,timber,x,y,0);
}
const doors=[-1,1].map(side=>{
  const hinge=group(workshop,side*doorwayHalfWidth,0,doorwayZ);
  box(hinge,doorwayHalfWidth,3.45,.16,0x733e29,-side*doorwayHalfWidth/2,1.73,0);
  box(hinge,.14,.12,.19,gold,-side*(doorwayHalfWidth-.22),1.48,-.13);
  return hinge;
});
box(workshop,2.2,1.15,.88,timber,-3.15,.57,-3.45);
box(workshop,3.35,.17,1.46,0xab704a,-3.15,1.23,-3.45);
box(workshop,2.64,.025,.91,0x992e3d,-3.15,1.33,-3.45);
const sackModel=group(workshop,-.4,0,-3.63);
function sack(g) {
  const bag=ball(g,.79,red,0,.63,0);
  bag.scale.set(.88,1.07,.83);
  cone(g,.37,.45,red,0,1.42,0);
  box(g,.45,.065,.45,gold,0,1.22,0);
}
sack(sackModel);
function tree(g,x,z,size,decorated=false) {
  const t=group(g,x,0,z);
  t.scale.setScalar(size);
  box(t,.25,.6,.25,timber,0,.3,0);
  for(let i=0;i<3;i++) {
    cone(t,1.12-i*.22,1.37,decorated?0x236347:0x244d56,0,.94+i*.55,0);
    if(!decorated) cone(t,.78-i*.14,.83,snow,0,1.19+i*.55,0);
    else for(let j=0;j<7;j++){
      const a=j*.898+i;
      ball(t,.085,[gold,0xff4961,0x5ddcee][j%3],Math.sin(a)*(.9-i*.17),.64+i*.55,Math.cos(a)*(.9-i*.17),true);
    }
  }
  if(decorated) ball(t,.17,gold,0,2.8,0,true);
  else t.traverse(part=>{part.castShadow=false;});
}
tree(workshop,4.48,-3.85,1.33,true);
light(workshop,4.1,2.4,-3.13,0xffbd73,3.8,8);
box(workshop,3.5,.025,4.1,0x7d263c,1.15,.135,.76);
for(const side of [-1,1]) {
  box(workshop,.065,.028,3.95,gold,1.15+1.57*side,.138,.76);
  box(workshop,3.19,.028,.065,gold,1.15,.138,.76+1.82*side);
}
for (const x of [-4.6,-2.5,-.4,1.7,3.8,5.9]) {
  box(workshop,.13,.14,11.8,0x552f26,x,4.69,0);
}
for(let i=0;i<30;i++){
  const x=-5.95+i*.41, y=3.63+Math.cos(i*Math.PI/6)*.17;
  const branch=ball(workshop,.15,0x31543d,x,y,-5.75);
  branch.scale.set(1.7,.76,.53);
  if(i%2===0)ball(workshop,.063,[0xff604d,gold,0x71d7c6][i%3],x,y-.1,-5.6,true);
}
for(const side of [-1,1]){
  const roof=box(workshop,8.2,.25,12.85,0x362a30,side*3.48,6.12,0);
  roof.rotation.z=-side*.34;
  const roofSnow=box(workshop,8.23,.14,12.65,snow,side*3.48,6.31,0);
  roofSnow.rotation.z=roof.rotation.z;
  box(workshop,.18,4.5,.25,0x75513c,side*6.57,2.27,-5.72);
}
for(const [x,z] of [[-4.45,-3.2],[-2.08,-3.48]]){
  mesh(workshop,new THREE.CylinderGeometry(.13,.13,.16,10),0xdab170,x,1.43,z);
  mesh(workshop,new THREE.CylinderGeometry(.122,.122,.13,10),x<-3?0xcc355f:0x42a176,x,1.445,z);
}
const chimneyX=1.55;
box(workshop,3,2.75,.7,0x625364,chimneyX,1.375,-5.55);
box(workshop,1.75,1.42,.74,0x201c24,chimneyX,.76,-5.14);
box(workshop,3.13,.16,1.05,0x906648,chimneyX,1.65,-5.08);
for(let row=0;row<5;row++)for(let brick=0;brick<7;brick++){
  const x=chimneyX-1.3+brick*.43+(row%2)*.12,y=.29+row*.48;
  if((Math.abs(x-chimneyX)>.92||row>2)&&Math.abs(x-chimneyX)<1.43)
    box(workshop,.38,.31,.06,(brick+row)%3===0?0x83747c:0x726270,x,y,-5.173);
}
box(workshop,.43,.13,1.08,0x522a2a,chimneyX,.22,-4.88).rotation.y=.52;
box(workshop,.43,.13,.89,0x753b30,chimneyX,.245,-4.82).rotation.y=-.77;
for(const x of [chimneyX-.91,chimneyX+.87]){
  box(workshop,.19,.3,.06,0xc93248,x,1.46,-4.52).rotation.z=.22;
  box(workshop,.23,.09,.067,0xffeee0,x-.035,1.58,-4.52).rotation.z=.22;
}
const flames=[];
for(let i=0;i<6;i++) {
  const f=mesh(workshop,geometry('flame:'+i%3,()=>new THREE.ConeGeometry(.23,.55+(i%3)*.17,5)),i%2?0xff842e:0xf9cb52,chimneyX+(i-2.5)*.22,.47,-4.72,true);
  flames.push(f);
}
const hearth=light(workshop,chimneyX,1.17,-4.45,0xff771f,8.4,13);
for(const x of [-4.7,4.7]){
  box(workshop,.52,.52,.52,glass,x,3.64,-.2,true);
  light(workshop,x,3.45,-.2,0xffbd63,9.5,15);
}
for (const x of [-5,-3,-1,1,3,5]) ball(workshop,.09,x%3===0?0xff4b67:gold,x,4.09,5.58,true);
function gift(parent,i,x,y,z) {
  const g=group(parent,x,y,z), w=[.31,.45,.65][i], h=[.23,.38,.54][i];
  box(g,w,h,w,colors[i],0,h*.5,0);
  box(g,.075,h+.012,w+.014,gold,0,h*.5,0);
  box(g,w+.014,h+.012,.075,gold,0,h*.5,0);
  for(const dir of [-1,1]) {
    const bow=ball(g,.105,gold,.075*dir,h+.045,0);
    bow.scale.y=.5;
  }
  return g;
}
const display=items.map((_,i)=>gift(workshop,i,-4.23+i*.96,1.34,-3.48));
for (const g of display) g.visible=false;
const village=group(scene);
const homes=[{x:-26,z:33},{x:30,z:49},{x:4,z:89}].map((h,i)=>{
  const g=group(village,h.x,0,h.z);
  box(g,9,4.1,7,[0x78495a,0x355d64,0x826042][i],0,2,0);
  for(const s of [-1,1]){
    const roof=box(g,5.9,.26,7.8,0x293950,s*2.35,4.98,0);
    roof.rotation.z=-s*.48;
    const cap=box(g,5.74,.22,7.65,snow,s*2.35,5.16,0);
    cap.rotation.z=roof.rotation.z;
    for(const z of [-3.53,3.53]){
      box(g,1.45,1.46,.1,glass,s*2.8,2.28,z,true);
      box(g,.09,1.6,.15,timber,s*2.8,2.28,z);
      box(g,1.55,.09,.15,timber,s*2.8,2.28,z);
    }
  }
  box(g,1.3,2.35,.12,timber,0,1.19,-3.54);
  box(g,2,2.72,2,0x793f46,2,5.87,0);
  for(const s of [-1,1]){
    box(g,.21,.35,2.12,0xae6c66,2+s*.98,7.2,0);
    box(g,2.12,.35,.21,0xae6c66,2,7.2,s*.98);
  }
  box(g,1.72,.05,1.72,0x271f2b,2,7.06,0);
  light(g,0,2,-4.1,0xffae58,2,8);
  const label=document.createElement('span');
  label.className='label'; label.hidden=true;
  $('labels').append(label);
  return {...h, cx:h.x+2, rim:7.39, label, delivered:false, index:i};
});
let seed=387;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
for(let i=0;i<135;i++){
  const x=(rand()-.5)*230,z=(rand()-.33)*220;
  if(Math.hypot(x,z)<16||homes.some(h=>Math.hypot(h.x-x,h.z-z)<12)) continue;
  tree(village,x,z,.84+rand()*1.75);
}
for(let i=0;i<95;i++){
  const st=ball(village,.23,0xc9dfff,(rand()-.5)*290,60+rand()*55,(rand()-.5)*240,true);
  st.castShadow=false;
}
const snowPositions=new Float32Array(1050);
for(let i=0;i<snowPositions.length;i++) snowPositions[i]=i%3===1?rand()*60:(rand()-.5)*160;
const snowGeo=new THREE.BufferGeometry();
snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPositions,3));
const flakes=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xe8f5ff,size:.085,transparent:true,opacity:.77}));
scene.add(flakes);

const sleigh=group(scene,0,0,10.6);
sleigh.rotation.y=Math.PI;
box(sleigh,2.05,.26,2.85,red,0,.39,0);
box(sleigh,1.9,.8,.28,red,0,.75,1.13);
for(const s of [-1,1]){
  box(sleigh,.17,.57,2.7,red,s*.99,.69,0);
  box(sleigh,.11,.11,3.13,gold,s*.99,.13,-.04);
  const runner=box(sleigh,.11,.11,.66,gold,s*.99,.33,-1.8);
  runner.rotation.x=.58;
  box(sleigh,.12,.08,2.67,gold,s*.99,.997,0);
}
sack(group(sleigh,0,.43,.76));
const deer=[];
for(const s of [-1,1]){
  const d=group(sleigh,s*.82,.42,-3.25);
  deer.push(d);
  const body=ball(d,.58,0xad6d45,0,.7,0);
  body.scale.set(.71,.84,1.45);
  box(d,.39,.66,.37,0xad6d45,0,.95,-.47).rotation.x=.32;
  box(d,.45,.36,.66,0xbb8157,0,1.23,-.68);
  ball(d,.115,s===1?0xff3448:0x442d35,0,1.22,-1.04,s===1);
  box(d,.55,.13,.22,red,0,.87,-.57);
  ball(d,.09,gold,0,.77,-.65);
  for (const side of [-1,1]){
    for(const z of [-.42,.35]) box(d,.13,.66,.13,0x865839,side*.26,.34,z);
    box(d,.18,.12,.2,0x402d36,side*.26,.03,-.42);
    box(d,.09,.43,.09,0xb99f79,side*.17,1.59,-.57).rotation.z=-side*.34;
    box(d,.075,.22,.07,0xb99f79,side*.29,1.68,-.57).rotation.z=-side*.64;
    box(d,.04,.075,.076,0x221b28,side*.233,1.29,-.79);
  }
  const harness=box(sleigh,.045,.045,2.55,0xc59563,s*.82,.98,-1.96);
  harness.rotation.x=.1;
}
const symbols=['↑','↓','←','→'];
const arrows=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const patterns=lengths.map(n=>Array.from({length:n},()=>Math.floor(rand()*4)));
const wrapped=[false,false,false], packed=[false,false,false];
const progress=[0,0,0];
const touch=matchMedia('(pointer:coarse)').matches;
const keys=new Set();
let phase='intro', yaw=0, pitch=-.07, selected=0, wrapping=0, hint='', action=null, noticeUntil=0, speed=0;
let drop=null, fireworks=0, soundtrack;
const flightTimeMs=90000;
const maxAttempts=2;
let attempt=0, flightDeadline=0;
const particles=[];
camera.position.set(-1.7,1.65,2.3);
function tell(text,seconds=2.8){
  $('notice').textContent=text;
  noticeUntil=performance.now()+seconds*1000;
}
function count(list){return list.filter(Boolean).length;}
function playChime(good){
  try{
    soundtrack ||= new (window.AudioContext||window.webkitAudioContext)();
    [587, good?784:392,good?1174:294].forEach((hz,i)=>{
      const tone=soundtrack.createOscillator(), gain=soundtrack.createGain(), t=soundtrack.currentTime+i*.088;
      tone.frequency.value=hz;
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.exponentialRampToValueAtTime(.11,t+.018);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.31);
      tone.connect(gain);gain.connect(soundtrack.destination);tone.start(t);tone.stop(t+.32);
    });
  }catch{}
}
function renderWrap(){
  const p=progress[wrapping];
  $('wrap-count').textContent='Paket '+(wrapping+1)+' av 3 · '+p+'/'+lengths[wrapping];
  $('wrap-title').textContent=icons[wrapping]+' '+items[wrapping];
  $('sequence').replaceChildren(...patterns[wrapping].map((k,i)=>{
    const el=document.createElement('span');
    el.textContent=symbols[k];
    el.className=i===p?'current':i<p?'done':'';
    return el;
  }));
}
function wrap(){
  wrapping=wrapped.indexOf(false);
  if(wrapping<0)return;
  document.exitPointerLock?.();
  renderWrap();
  $('wrap').showModal();
}
function wrapPress(index){
  if(!$('wrap').open||patterns[wrapping][progress[wrapping]]!==index)return;
  progress[wrapping]++;
  if(progress[wrapping]===lengths[wrapping]){
    wrapped[wrapping]=true;
    display[wrapping].visible=true;
    $('wrap').close();
    tell(items[wrapping]+' är färdiginslagen!');
    return;
  }
  renderWrap();
}
symbols.forEach((s,i)=>{
  const b=document.createElement('button');b.textContent=s;
  b.addEventListener('click',()=>wrapPress(i));
  $('arrows').append(b);
});
$('back').onclick=()=>$('wrap').close();
const cargo=items.map((name,i)=>{
  const b=document.createElement('button');
  b.textContent=(i+1)+' '+icons[i]; b.title=name; b.setAttribute('aria-label',name);
  b.onclick=()=>choose(i);
  $('cargo').append(b);
  return b;
});
function choose(i){if(phase==='fly'&&!homes[i].delivered&&!drop)selected=i;}
function beginFlight(){
  if(attempt>=maxAttempts)return;
  attempt++;
  flightDeadline=performance.now()+flightTimeMs;
  if(drop)returnGift();
  homes.forEach(home=>{home.delivered=false;});
  selected=0;
  speed=0;
  viewOffset=0;
  keys.clear();
  sleigh.position.set(0,0,10.6);
  phase='fly';
  yaw=Math.PI;
  pitch=-.12;
  camera.position.set(0,2.2,10.9);
  tell(touch?'Styrspak: flyg och sväng. Dra för att se dig omkring.':'W accelererar · S bromsar · A/D svänger · Space stiger · Shift sjunker',8);
}
function endAttempt(){
  phase='timeout';
  speed=0;
  keys.clear();
  if(drop)returnGift();
  document.exitPointerLock?.();
  const canRetry=attempt<maxAttempts;
  $('timeout-text').textContent=canRetry
    ? 'Ett försök kvar. Alla tre paket ligger redo i säcken.'
    : 'Båda försöken är slut. Du kan starta en ny omgång från lucka 6.';
  $('fly-again').hidden=!canRetry;
  $('timeout').showModal();
}
$('fly-again').onclick=()=>{
  $('timeout').close();
  beginFlight();
  if(!touch)canvas.requestPointerLock?.()?.catch?.(()=>{});
};
function releaseGift(){
  if(drop||homes[selected].delivered||sleigh.position.y<7.42)return;
  drop={index:selected, model:gift(scene,selected,sleigh.position.x,sleigh.position.y+.1,sleigh.position.z),vy:0, state:'fall', timer:0};
}
function burst(x,y,z,colorset,amount){
  for(let i=0;i<amount;i++){
    const m=ball(scene,.08+i%3*.02,colorset[i%colorset.length],x,y,z,true);
    particles.push({m,x:(rand()-.5)*8,y:2+rand()*8,z:(rand()-.5)*8,t:.55+rand()*.8});
  }
}
function returnGift(){
  scene.remove(drop.model);
  drop=null;
}
function saveWin(){
  const saved=burgerAdvent.completeChristmas();
  $('save-status').textContent=saved?'Dina fem julskins är upplåsta.':'Det gick inte att spara belöningen. Försök igen.';
  $('retry').hidden=saved;
}
$('retry').onclick=saveWin;
function finish(){
  phase='win';
  fireworks=5;
  document.exitPointerLock?.();
  saveWin();
  $('win').showModal();
}
function updateDrop(dt){
  if(!drop)return;
  const g=drop.model;
  if(drop.state==='fall'){
    const prev=g.position.y;
    drop.vy-=17*dt;
    g.position.y+=drop.vy*dt;
    g.rotation.y+=dt*1.1;
    const h=homes.find(home=>prev>=home.rim&&g.position.y<=home.rim&&Math.abs(g.position.x-home.cx)<.88&&Math.abs(g.position.z-home.z)<.88);
    if(h){
      if(h.index===drop.index){
        h.delivered=true;
        burst(h.cx,h.rim,h.z,[0x71ff9f,0x38da73,0xe0ff91],26);
        playChime(true);
        returnGift();
        tell('✓ Rätt paket levererat!');
        selected=homes.findIndex(home=>!home.delivered);
        if(selected<0)finish();
      }else{
        drop.state='reject'; drop.timer=1.6; drop.vy=9; drop.vx=2.4;
        tell('Poff! Skorstenen ville ha '+items[h.index].toLowerCase()+'.');
        burst(h.cx,h.rim,h.z,[0xffd18a,0xff8f72],12);playChime(false);
      }
    }else if(g.position.y<=.03||homes.some(home=>prev>5.9&&g.position.y<=5.9&&Math.abs(g.position.x-home.x)<4.4&&Math.abs(g.position.z-home.z)<3.6)){
      drop.state='miss';drop.timer=2;tell('Miss! Paketet är tillbaka om två sekunder.');
    }
  }else{
    if(drop.state==='reject'){
      drop.vy-=16*dt;
      g.position.y=Math.max(.02,g.position.y+drop.vy*dt);
      g.position.x+=drop.vx*dt;
      g.rotation.z+=dt*8;
    }
    drop.timer-=dt;
    if(drop.timer<=0)returnGift();
  }
}
const stick={x:0,y:0,id:null};
function touchMove(e){
  const b=$('stick').getBoundingClientRect(), x=(e.clientX-b.left-b.width/2)/40,y=(e.clientY-b.top-b.height/2)/40;
  const d=Math.max(1,Math.hypot(x,y));
  stick.x=x/d;stick.y=-y/d;
  $('stick').firstElementChild.style.transform='translate('+stick.x*32+'px,'+(-stick.y*32)+'px)';
}
$('stick').onpointerdown=e=>{stick.id=e.pointerId;$('stick').setPointerCapture(e.pointerId);touchMove(e);};
$('stick').onpointermove=e=>{if(stick.id===e.pointerId)touchMove(e);};
$('stick').onlostpointercapture=()=>{stick.id=null;stick.x=stick.y=0;$('stick').firstElementChild.style.transform='';};
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};
  b.onlostpointercapture=()=>keys.delete(b.dataset.key);
}
let drag=null;
function look(dx,dy){
  if(phase==='walk')yaw-=dx*.0026;
  else if(phase==='fly')viewOffset=THREE.MathUtils.clamp(viewOffset-dx*.0026,-1.5,1.5);
  pitch=THREE.MathUtils.clamp(pitch-dy*.0026,-1.44,1.15);
}
let viewOffset=0;
canvas.onpointerdown=e=>{
  if(phase!=='walk'&&phase!=='fly')return;
  if(e.pointerType==='touch'||document.pointerLockElement!==canvas){
    drag=e.pointerId;canvas.setPointerCapture(e.pointerId);
  }
  if(e.pointerType==='mouse'&&document.pointerLockElement!==canvas){
    canvas.requestPointerLock?.()?.catch?.(()=>{});
  }
};
canvas.onlostpointercapture=()=>{drag=null;};
let pointerX=0,pointerY=0;
canvas.addEventListener('pointerdown',e=>{pointerX=e.clientX;pointerY=e.clientY;});
canvas.onpointermove=e=>{
  if(drag===e.pointerId&&document.pointerLockElement!==canvas){
    look(e.clientX-pointerX,e.clientY-pointerY);pointerX=e.clientX;pointerY=e.clientY;
  }
};
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&!$('wrap').open)look(e.movementX,e.movementY);});
$('action').onclick=()=>action?.();
addEventListener('keydown',e=>{
  if($('wrap').open){
    const i=arrows.indexOf(e.code);
    if(i>=0){e.preventDefault();if(!e.repeat)wrapPress(i);}
    return;
  }
  if(!['walk','fly'].includes(phase))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='KeyE')action?.();
  if(/^Digit[123]$/.test(e.code))choose(Number(e.code.slice(-1))-1);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>keys.clear());
for(const id of ['intro','timeout','win'])$(id).addEventListener('cancel',e=>e.preventDefault());
$('intro').showModal();
$('start').disabled=!burgerAdvent.christmasAvailable();
if($('start').disabled)$('intro-text').textContent='Lucka 6 är spelbar 6–24 december 2026.';
$('start').onclick=()=>{
  if(!burgerAdvent.christmasAvailable())return;
  $('intro').close();
  phase='walk';
  try {
    soundtrack = new (window.AudioContext||window.webkitAudioContext)();
    soundtrack.resume().catch(()=>{});
  } catch {}
  $('hud').hidden=false;
  $('reticle').hidden=touch;
  $('touch').hidden=!touch;
  if(!touch)canvas.requestPointerLock?.()?.catch?.(()=>{});
};
function interact(label,callback){hint=label;action=callback;}
function updateWalk(dt){
  if($('wrap').open)return;
  const x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+stick.x;
  const z=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)+stick.y;
  const speed=4.4*dt/Math.max(1,Math.hypot(x,z));
  const pos=camera.position;
  const exitOpen=packed.every(Boolean);
  function walkable(a,b){
    if(Math.abs(a)>6.63||b<-5.65||b>12.2)return false;
    if(Math.abs(b-doorwayZ)<.24&&(!exitOpen||Math.abs(a)>doorwayHalfWidth-.16))return false;
    return !(a>-5&&a<-1.49&&b>-4.29&&b<-2.62);
  }
  const nx=pos.x+(x*Math.cos(yaw)-z*Math.sin(yaw))*speed;
  const nz=pos.z+(-x*Math.sin(yaw)-z*Math.cos(yaw))*speed;
  if(walkable(nx,pos.z))pos.x=nx;
  if(walkable(pos.x,nz))pos.z=nz;
  if(Math.hypot(pos.x+3.15,pos.z+3.45)<2.7&&!wrapped.every(Boolean))interact('Slå in nästa paket',wrap);
  else if(wrapped.every(Boolean)&&!packed.every(Boolean)&&Math.hypot(pos.x+.4,pos.z+3.63)<2.3){
    interact('Lägg '+items[packed.indexOf(false)].toLowerCase()+' i säcken',()=>{
      const i=packed.indexOf(false);
      packed[i]=true;display[i].visible=false;
      tell(packed.every(Boolean)?'Säcken är full. Gå ut till släden!':items[i]+' ligger i säcken.');
    });
  }else if(packed.every(Boolean)&&Math.hypot(pos.x,pos.z-10.6)<2.9)interact('Sätt dig i släden',beginFlight);
  doors[0].rotation.y=exitOpen?-Math.PI/2:0;
  doors[1].rotation.y=exitOpen?Math.PI/2:0;
}
function updateFly(dt){
  const turn=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+stick.x;
  yaw-=turn*1.45*dt;
  const throttle=Math.max(0,Math.min(1,(keys.has('KeyW')?1:0)+stick.y));
  const braking=keys.has('KeyS')||stick.y<-.3;
  const target=braking?0:20*throttle;
  const rate=braking?27:throttle?10:9;
  speed+=THREE.MathUtils.clamp(target-speed,-rate*dt,rate*dt);
  const s=sleigh.position;
  const up=(keys.has('Space')?1:0)-(keys.has('ShiftLeft')||keys.has('ShiftRight')?1:0);
  const nextX=THREE.MathUtils.clamp(s.x-Math.sin(yaw)*speed*dt,-100,100);
  const nextZ=THREE.MathUtils.clamp(s.z-Math.cos(yaw)*speed*dt,-30,145);
  const floor=(x,z)=>homes.some(h=>Math.abs(h.x-x)<5.4&&Math.abs(h.z-z)<4.5)?7.42:Math.abs(x)<8&&Math.abs(z)<7?5.4:0;
  if(s.y>=floor(nextX,nextZ)){s.x=nextX;s.z=nextZ;}
  s.y=THREE.MathUtils.clamp(s.y+up*dt*6,floor(s.x,s.z),50);
  sleigh.rotation.y=yaw;
  camera.position.set(s.x,s.y+1.97,s.z);
  if(!drop&&s.y>=7.42)interact('Släpp '+items[selected].toLowerCase(),releaseGift);
}
function status(){
  if(phase==='walk'){
    $('mission').textContent=!wrapped.every(Boolean)?'Slå in paket vid arbetsbordet · '+count(wrapped)+'/3':!packed.every(Boolean)?'Packa säcken · '+count(packed)+'/3':'Gå ut genom dörren till släden';
  }
  if(phase==='fly'){
    const s = sleigh.position;
    const chimney = homes.find(h => !h.delivered && Math.hypot(s.x-h.cx,s.z-h.z) < 3.5);
    const alignment = chimney && s.y >= 7.42 && Math.abs(s.x-chimney.cx)<.88 && Math.abs(s.z-chimney.z)<.88;
    const seconds=Math.max(0,Math.ceil((flightDeadline-performance.now())/1000));
    const remaining=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    $('mission').textContent=remaining+' · Försök '+attempt+'/'+maxAttempts+' · Levererat '+homes.filter(h=>h.delivered).length+'/3 · Höjd '+s.y.toFixed(1)+' m · '+speed.toFixed(0)+' m/s'+
      (alignment?' · '+icons[chimney.index]+' Rakt över skorstenen':chimney?' · '+icons[chimney.index]+' Skorsten nära':'');

  }
  $('cargo').hidden=phase!=='fly';
  if(phase==='fly')cargo.forEach((b,i)=>{
    b.disabled=homes[i].delivered||Boolean(drop);
    b.classList.toggle('selected',i===selected);
    b.setAttribute('aria-pressed',String(i===selected));
    b.textContent=homes[i].delivered?'✓ '+icons[i]:(i+1)+' '+icons[i]+(i===selected?' '+items[i]:'');
  });
  $('near').hidden=!hint;
  $('action').textContent=(touch?'':'E · ')+hint;
  $('flight').hidden=phase!=='fly';
}
const point=new THREE.Vector3();
function updateLabels(){
  for(const h of homes){
    const distance=Math.hypot(camera.position.x-h.cx,camera.position.z-h.z);
    const aligned=distance<.92&&sleigh.position.y>=7.42;
    point.set(h.cx,8.5,h.z).project(camera);
    h.label.hidden=!['fly','win'].includes(phase)||point.z>1||point.z<0||Math.abs(point.x)>1||Math.abs(point.y)>1;
    if(!h.label.hidden){
      h.label.textContent=h.delivered?'✓ '+items[h.index]:icons[h.index]+' '+items[h.index]+(aligned?' · Släpp här':' · '+Math.round(distance)+' m');
      h.label.classList.toggle('done',h.delivered);
      h.label.classList.toggle('ready',aligned);
      h.label.style.left=(point.x*.5+.5)*100+'%';
      h.label.style.top=(-point.y*.5+.5)*100+'%';
    }
  }
}
let previous=performance.now(), fireAt=0;
function frame(now){
  const dt=Math.min(.05,(now-previous)/1000);
  previous=now;
  hint='';action=null;
  if(phase==='walk')updateWalk(dt);
  if(phase==='fly'){
    if(now>=flightDeadline)endAttempt();
    else{
      updateFly(dt);
      updateDrop(dt);
    }
  }
  if(phase==='win'){
    if(fireworks>0&&now>fireAt){
      const h=homes[(fireworks-1)%3];
      burst(h.x,12+rand()*9,h.z,[0xff536c,0x43f2ad,gold,0x8ddfff],48);
      const dir=camera.getWorldDirection(new THREE.Vector3());
      burst(camera.position.x+dir.x*10+(rand()-.5)*4,camera.position.y+dir.y*10+1,camera.position.z+dir.z*10,[0xff536c,0x43f2ad,gold,0x8ddfff],32);
      fireAt=now+530;fireworks--;
    }
  }
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];p.t-=dt;
    p.y-=dt*7;p.m.position.x+=p.x*dt;p.m.position.y+=p.y*dt;p.m.position.z+=p.z*dt;
    if(p.t<=0){scene.remove(p.m);particles.splice(i,1);}
  }
  if(now>noticeUntil)$('notice').textContent='';
  hearth.intensity=8.4+Math.sin(now*.009)*1.1;
  flames.forEach((f,i)=>f.scale.y=.65+.35*Math.sin(now*.009+i*1.7)**2);
  deer.forEach((d,i)=>d.position.y=.42+(phase==='fly'?Math.sin(now*.006+i)*.07:0));
  for(let i=1;i<snowPositions.length;i+=3){
    snowPositions[i]-=dt*(.9+(i%7)*.15);
    if(snowPositions[i]<0)snowPositions[i]=58;
  }
  snowGeo.attributes.position.needsUpdate=true;
  camera.rotation.set(pitch,yaw+viewOffset,0,'YXZ');
  camera.updateMatrixWorld();
  status();updateLabels();
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
