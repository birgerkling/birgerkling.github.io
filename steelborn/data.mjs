export const classes = {
  SPEED: "#49BDEB",
  DAMAGE: "#E05252",
  TANK: "#65B85D",
  CONTROL: "#A37AE5",
};
export const rules = {
  tick: 600,
  width: 10.4,
  parry: 0.2,
  break: 0.5,
  buffer: 0.3,
  stunDecay: 0.15,
  minStun: 0.25,
  pushTime: 0.16,
};
const attack = (
  damage,
  start,
  active,
  recovery,
  reach,
  stun,
  push,
  move,
  stop,
  shake,
  sound,
  extra = {},
) => ({
  damage,
  start,
  active,
  recovery,
  reach,
  stun,
  push,
  move,
  stop,
  shake,
  sound,
  parry: true,
  ...extra,
});
export const attacks = {
  light: attack(70, 0.1, 0.05, 0.2, 1.25, 0.4, 0.25, 0.5, 0.04, 2, "slash", {
    basic: 1,
    cancel: true,
  }),
  heavy: attack(140, 0.3, 0.1, 0.3, 1.75, 0.65, 0.75, 0.25, 0.08, 5, "heavy", {
    basic: 2,
  }),
  rise: attack(100, 0.15, 0.1, 0.2, 1.25, 0.9, 0.1, 0.25, 0.065, 4, "rise", {
    cd: 8,
    launch: 1.75,
  }),
  storm: attack(
    50,
    0.25,
    0.05,
    0.25,
    Infinity,
    0.25,
    0,
    0.25,
    0.02,
    1,
    "storm",
    {
      cd: 10,
      ground: true,
      parry: true,
      projectile: { speed: 6, w: 0.75, h: 0.9 },
    },
  ),
};
export const knight = {
  name: "KNIGHT",
  type: "DAMAGE",
  weapon: "Longsword",
  sprite: "knight",
  hp: 1000,
  speed: 3,
  dash: { distance: 2, time: 0.2, cd: 2 },
  jump: { height: 1.5, time: 0.8 },
  attacks,
  ult: {
    need: 750,
    wind: 0.5,
    time: 10,
    speed: 1.5,
    damage: 1.5,
    haste: 1.5,
    cd: 0.5,
    taken: 0.8,
  },
};

Object.assign(knight,{price:0,skills:["Rising Blade","Crimson Tornado","Crimson Awakening"],gain:[1,1]});
const basic=(n,d,r,t,h,p,extra={})=>attack(d,t*.35,t*.2,t*.45,r,h,p,n===1?.5:.25,.025*n,n*2,n===1?"slash":"heavy",{basic:n,cancel:n===1,...extra});
const skill=(kind,cd,damage=0,start=.1,extra={})=>attack(damage,start,.04,.12,1,.28,.2,0,.03,3,"rise",{kind,cd,...extra});
const ult=(need,time,speed,damage,haste,taken)=>({need,time,speed,damage,haste,taken,wind:0,cd:1});
export const titan={name:"TITAN",type:"TANK",price:500,hp:2500,speed:2,dash:{distance:1.25,cd:3,time:.3},jump:{height:1.25,time:.95},gain:[.5,1.5],skills:["Boulder Roll","Boulder Throw","Ancient Mountain"],ult:ult(1500,12,.75,1.25,1,.5),attacks:{
light:basic(1,60,1.3,.42,.42,.32),heavy:basic(2,120,1.55,.8,.68,.85),
rise:skill("roll",14,50,0,{ground:true,push:.75,parry:false}),storm:skill("rock",10,200,1,{ground:true,stun:.8,push:2,reach:Infinity,projectile:{speed:5,w:.55,h:.78}})}};
export const volt={name:"VOLT",type:"SPEED",price:400,hp:800,speed:5,dash:{distance:3.5,cd:.8,time:.15},jump:{height:2,time:.65},gain:[1.5,.5],skills:["Lightning Dash","Electric Mark","Time Breaker"],ult:ult(750,8,2,1,1.5,1),attacks:{
light:basic(1,40,1.5,.2,.24,.14),heavy:basic(2,90,2,.4,.42,.45),
rise:skill("bolt",5,50,0,{parry:false}),storm:skill("mark",12)}};
export const glyphs=Array.from("𓋹𓆣𓇳𓃭𓊽𓆫𓉳𓉴"), randomGlyph=()=>glyphs[Math.floor(Math.random()*8)];
export const pharaoh={name:"PHARAOH",type:"CONTROL",price:600,hp:1200,speed:2.7,dash:{distance:1.8,cd:2,time:.23},jump:{height:1.45,time:.82},gain:[1,1],skills:["Ancient Curse","Mummy Army","Eclipse of Ra"],ult:ult(900,10,1,1,1,1),attacks:{
light:basic(1,50,4,.4,.29,0,{projectile:{speed:9,w:.25,h:.7}}),heavy:basic(2,85,5,.65,.48,.25,{blockedPush:0,projectile:{speed:4,w:.45,h:.85}}),
rise:skill("curse",20),storm:skill("army",25,0,.2,{ground:true})}};
for(const f of [knight,titan,volt,pharaoh])f.tier=1;
function second(name,type,price,hp,speed,dash,jump,passive,skills,attacks,need,duration,gain,damage=1){
 return {tier:2,name,type,price,hp,speed,dash:{distance:dash[0],time:dash[1],cd:dash[2]},
 jump:{height:jump[0],time:jump[1]},passive,skills,attacks,gain,ult:ult(need,duration,1,damage,1,1)};
}
export const inferno=second("INFERNO","DAMAGE",1200,1400,3.2,[2,.2,2],[1.55,.8],
 "Burning Blade",["Infernal Pact","Lava Floor","Devil’s Doom"],{
 light:basic(1,110,1.7,.36,.38,.28),heavy:basic(2,180,2.1,.68,.6,.7),
 rise:skill("pact",15,0,0),storm:skill("lava",18,0,.2)
},1200,10,[1.5,.5],2);
export const ogre=second("OGRE","TANK",1400,3500,2.2,[1.5,.25,3],[1.3,.9],
 "Thick Skin",["Groundbreaker","Feast","Brutal Wrath"],{
 light:basic(1,80,1.55,.42,.4,.32),heavy:basic(2,150,2.05,.74,.62,.9),
 rise:skill("quake",12,60,.8,{ground:true,parry:false,shake:6}),
 storm:skill("feast",20,50,2,{ground:true,projectile:{speed:6,w:.4,h:.77},reach:Infinity})
},2000,8,[.5,1.5],1.5);
export const cyburai=second("CYBURAI","SPEED",1100,1200,4.6,[3,.16,1],[1.9,.68],
 "Momentum",["Phantom Slash","Cyber Cross","Phantom Orbit"],{
 light:basic(1,65,1.45,.15,.19,.15),heavy:basic(2,120,1.85,.30,.34,.38),
 rise:skill("phantom",8,140,.13,{stun:.42,push:.5}),
 storm:skill("cross",10,100,.18,{projectile:{speed:10,w:.52,h:.88},reach:Infinity})
},1000,10,[1.5,.5]);
export const warden=second("WARDEN","CONTROL",1300,1800,3,[2,.22,2],[1.5,.8],
 "Prison Rules",["Chain Curse","Soul Swap","Chain Apocalypse"],{
 light:basic(1,85,3,.4,.36,.22),heavy:basic(2,145,4,.63,.54,.56),
 rise:skill("chain",15,75,.18,{reach:Infinity,projectile:{speed:9,w:.42,h:.86}}),
 storm:skill("swap",10,50,0,{parry:false,push:0})
},1500,12.5,[1,1]);
function divine(id,name,type,price,hp,speed,dash,jump,passive,skills,attacks,need,duration,gain,damage=1){
 const f=second(name,type,price,hp,speed,dash,jump,passive,skills,attacks,need,duration,gain,damage);
 return {...f,id,tier:3};
}
export const sun=divine("sun","SUN WARRIOR","DAMAGE",2500,2200,3.55,[2.25,.18,2],[1.6,.76],
 "Solar Energy",["Sun Spear","Meteor Strike","Solar God"],{
 light:basic(1,160,2.1,.31,.32,.28),heavy:basic(2,280,2.55,.61,.52,.65),
 rise:skill("spear",12,400,0,{push:2,reach:Infinity,projectile:{speed:12,w:.75,h:.72}}),storm:skill("meteor",21,500,0,{push:2})
},2000,12,[1.5,.5],2);
sun.ult.haste=1.5;
export const colossus=divine("colossus","COLOSSUS","TANK",2200,5000,2.1,[1.6,.26,3],[1.4,.95],
 "Eternal Restoration",["Ancient Pillars","Olympus Blessing","Zeus Incarnate"],{
 light:basic(1,120,1.9,.45,.4,.4),heavy:basic(2,240,2.25,.78,.62,.9),
 rise:skill("pillars",15,150,0,{push:.72,launch:1.2,stun:.55}),storm:skill("bless",20,0,0)
},2500,10,[.5,1.5]);
export const death=divine("death","DEATH","SPEED",2300,1800,5.1,[3,.15,1],[1.95,.68],
 "Soul Meter · Spectral Form",["Mirror Step","Soul Release","Final Judgement"],{
 light:basic(1,100,1.7,.16,.19,.16),heavy:basic(2,200,2.08,.32,.33,.4),
 rise:skill("mirror",8,0,0),storm:skill("release",12,100,0,{push:.12,stun:.14})
},1800,10,[1.5,.5],1.5);
death.ult.speed=1.5;
export const chronos=divine("chronos","CHRONOS","CONTROL",2400,2600,3,[1.85,.2,2],[1.45,.82],
 "Temporal Dominance",["Time Stop","Rewind","Divine Hourglass"],{
 light:basic(1,120,Infinity,.4,.25,.12,{kind:"clock",projectile:{speed:9,w:.42,h:.7}}),
 heavy:basic(2,205,Infinity,.74,.43,.42,{kind:"clock",projectile:{speed:5.7,w:.74,h:.9}}),
 rise:skill("freeze",18,0,0),storm:skill("rewind",22,0,0)
},2000,10,[1,1]);
export const roster={knight,titan,volt,pharaoh,inferno,ogre,cyburai,warden,sun,colossus,death,chronos};
export function opponent(id,random=Math.random){
 const pool=Object.keys(roster).filter(key=>roster[key].tier===roster[id].tier);
 return pool[Math.floor(random()*pool.length)];
}
