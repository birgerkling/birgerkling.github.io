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
light:basic(1,50,4,.4,.29,.15,{projectile:{speed:9,w:.25,h:.7}}),heavy:basic(2,85,5,.65,.48,.5,{projectile:{speed:4,w:.45,h:.85}}),
rise:skill("curse",20),storm:skill("army",25,0,.2,{ground:true})}};
export const roster={knight,titan,volt,pharaoh};
