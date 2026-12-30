'use strict';

globalThis.createPirateIsland = ({T, scene, shape, box, solid, random, pick, rock}) => {
  const land = (x,z) => (x/224)**2 + (z/169)**2 <= 1;
  const jungle = (x,z) => land(x,z) && x < -76 && z > 16;
  const spawn = {x:23,z:104};
  const trees = [];
  const cone = new T.ConeGeometry(1,1,7);
  const trunk = new T.CylinderGeometry(.72,1,1,7);
  const sphere = new T.SphereGeometry(1,12,8);
  const wood = 0x805031;
  const sand = 0xebc787;
  const leaf = [0x204f36,0x296044,0x38764a,0x56834b];

  box(scene,0x318eab,0,-1.2,0,1200,1,1200);
  shape(scene,new T.CylinderGeometry(1,1,1,64),sand,0,-.52,0,225,1,170);
  shape(scene,new T.CylinderGeometry(1,1,1,64),0x6a9750,-34,-.24,-35,173,.43,113);
  for (let i=0;i<260;i++) {
    const x=random()*425-212,z=random()*316-158;
    if(land(x,z)) shape(scene,rock,z>35?0xcda875:0x76985b,x,-.06,z,.7+random()*2,.12,1+random()*2);
  }

  function building(x,z,w,d,h,color) {
    box(scene,color,x,h/2,z,w,h,d);
    solid(x,z,w,d,h);
    const roof=shape(scene,new T.CylinderGeometry(0,1,1,4,1),0x583f36,x,h+1.5,z,w*.76,3,d*.76);
    roof.rotation.y=Math.PI/4;
    box(scene,0x503b33,x,1.35,z+d/2+.03,1.75,2.7,.12);
    for(const side of [-1,1]) box(scene,0xffd69a,x+side*w*.3,h*.61,z+d/2+.04,1.2,1.05,.14);
  }
  for(let i=0;i<12;i++){
    const x=83+(i%4)*19+(Math.floor(i/4)%2)*4,z=-103+Math.floor(i/4)*24;
    building(x,z,8+random()*3,9,4+random()*3,pick([0xe5aa6d,0xc97961,0xafbd8d,0x8db3aa]));
  }
  for(const [x,z] of [[-60,-19],[-37,-31],[-11,-43],[12,-28],[-22,0],[27,-5]]){
    building(x,z,12,10,5,0xa37e59);
  }

  // Graveyard on the east side of the beach road.
  for(let i=0;i<28;i++){
    const x=68+(i%7)*7,z=40+Math.floor(i/7)*8;
    const stone=box(scene,0x858991,x,.64,z,1.15,1.28,.45);
    stone.rotation.z=(random()-.5)*.24;
    if(i%3===0)box(scene,0x999ca4,x,1.04,z,1.65,.32,.49);
    solid(x,z,1.15,.45,1.25);
  }

  // Wreck with a broad walking deck and a step-free gangplank.
  const ship={x:-58,z:-108};
  const deck={left:-73,right:-43,near:-122,far:-94};
  shape(scene,rock,0x513627,ship.x,.75,ship.z,18,3.8,15);
  box(scene,wood,ship.x,3.85,ship.z,30,.3,28);
  for(let i=0;i<20;i++)box(scene,i%2?0xa57448:0x9b6941,-72.25+i*1.5,4,ship.z,1.45,.08,27.8);
  for(const x of [-73,-43]){
    box(scene,wood,x,4.55,ship.z,.42,1.1,28);
    solid(x,ship.z,.42,28,5.1,4);
  }
  box(scene,wood,ship.x,4.55,-122,30,1.1,.42);
  solid(ship.x,-122,30,.42,5.1,4);
  for(const x of [-68.5,-47.5]){
    box(scene,wood,x,4.55,-94,9,1.1,.42);
    solid(x,-94,9,.42,5.1,4);
  }
  const ramp=box(scene,wood,ship.x,1.92,-86,10,.23,Math.hypot(16,4));
  ramp.rotation.x=Math.atan2(4,16);
  for(const x of [-63,-53]){
    box(scene,0x543a2e,x,10,ship.z,.65,12,.65);
    box(scene,0xd1b795,x,12,ship.z,8,7,.25);
    box(scene,0x312c36,x+1.45,16,ship.z,2.9,1.5,.18);
  }
  function ground(x,z){
    if(x>=deck.left&&x<=deck.right&&z>=deck.near&&z<=deck.far)return 4.04;
    if(Math.abs(x-ship.x)<=5&&z>=-94&&z<=-78)return (-78-z)*4.04/16;
    return 0;
  }

  // Open entrance, roof, and a chamber with a clear walkable floor.
  const cave={x:-151,z:-39};
  shape(scene,rock,0x969187,cave.x,8.35,cave.z+9.4,8.6,3.55,3.65);
  for(const side of [-1,1]){
    shape(scene,rock,0x858078,cave.x+side*7.5,4,cave.z,4.5,6,13);
    solid(cave.x+side*8,cave.z,7,23,10);
    shape(scene,sphere,0x322d2d,cave.x+side*4,7,cave.z+12.3,2.25,1.52,.75);
    shape(scene,cone,0xd9cfaf,cave.x+side*3.1,4.4,cave.z+10,1,2.2,1).rotation.z=Math.PI;
  }
  shape(scene,cone,0x494649,cave.x,6.65,cave.z+12.4,.95,1.55,.48);
  box(scene,0x686460,cave.x,8,cave.z,12,3,23);
  solid(cave.x,cave.z,12,23,9.5,6.5);
  box(scene,0x57534f,cave.x,3,cave.z-11.5,12,6,1);
  solid(cave.x,cave.z-11.5,12,1,6);
  for(const z of [-36,-44]){
    box(scene,0x98633e,cave.x+4,1,z,.35,2,.35);
    shape(scene,rock,0xffa43f,cave.x+4,2.2,z,.24,.5,.24);
    const light=new T.PointLight(0xff9d46,16,12);
    light.position.set(cave.x+4,2.3,z);
    scene.add(light);
  }

  for(let z=25;z<=133;z+=10)for(let x=-199;x<-81;x+=10){
    const tx=x+random()*5,tz=z+random()*5;
    if(!jungle(tx,tz)||!land(tx-4,tz+4))continue;
    const h=5+random()*5;
    shape(scene,trunk,wood,tx,h/2,tz,.85,h,.85);
    solid(tx,tz,1.35,1.35,h);
    for(let i=0;i<3;i++){
      const angle=i*Math.PI*2/3;
      shape(scene,rock,pick(leaf),tx+Math.sin(angle)*2,h+.65,tz+Math.cos(angle)*2,3.5,2.1,3.1);
    }
    shape(scene,cone,pick(leaf),tx,h+2.6,tz,3.25,4,3.25);
    trees.push({x:tx,z:tz,y:h+.4});
  }

  function weight(x,z){
    if(!land(x,z))return 0;
    if(x>65&&z<-45)return .28;
    if(x>50&&z>23&&z<82)return 2.8;
    if(x>-73&&x<43&&z>-59&&z<18)return 7;
    return 1;
  }
  function area(x,z){
    if(jungle(x,z))return 'Jungle';
    if(Math.hypot(x-cave.x,z-cave.z)<22)return 'Skull Cave';
    if(Math.hypot(x-ship.x,z-ship.z)<30)return 'Pirate Ship';
    if(x>65&&z<-45)return 'Town';
    if(x>50&&z>23&&z<82)return 'Graveyard';
    if(x>-73&&x<43&&z>-59&&z<18)return 'Bongo Spawn';
    return z>17?'Beach':'Pirate Island';
  }
  return {spawn,land,jungle,trees,ground,weight,area};
};
