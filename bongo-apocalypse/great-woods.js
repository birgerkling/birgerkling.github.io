'use strict';
globalThis.createGreatWoods = ({T,scene,material,shape,box,solid,random,pick,rock}) => {
  const locations={castle:{x:-150,z:-125},cave:{x:150,z:-125},tree:{x:0,z:0},volcano:{x:-100,z:75},hills:{x:150,z:175}};
  const pine=new T.ConeGeometry(1,1,7), log=new T.CylinderGeometry(1,1,1,8);
  const groundColors=[0x659642,0x719d48,0x588d3c,0x799e47];
  const hills=[
    [112,143,21,14],[152,165,32,25],[187,184,23,17],[123,203,22,12],[174,222,17,8],[208,137,18,5]
  ];
  function ground(x,z){
    let y=0;
    for(const [hx,hz,r,h] of hills){
      const d=Math.hypot(x-hx,z-hz)/r;
      if(d<1)y=Math.max(y,h*(1-d*d)**1.5);
    }
    return y;
  }
  const routes=[
    [[0,0],[-30,-25],[-70,-55],[-100,-92],[-150,-105]],
    [[0,0],[32,-28],[85,-54],[111,-91],[150,-103]],
    [[0,0],[-43,34],[-74,66],[-100,75]],
    [[0,0],[28,53],[77,96],[112,132],[150,175]],
    [[-150,-105],[-80,-140],[5,-115],[78,-135],[150,-103]],
    [[-74,66],[-5,100],[53,111],[112,132]],
    [[150,-103],[160,-43],[182,16],[159,68],[112,132]]
  ];
  const segments=[];
  for(const path of routes)for(let i=1;i<path.length;i++)segments.push([path[i-1],path[i]]);
  function segmentDistance(x,z,a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],t=T.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
    return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
  }
  function onPath(x,z){return segments.some(([a,b])=>segmentDistance(x,z,a,b)<3.1);}
  const terrain=new T.BufferGeometry(), vertices=[], colors=[];
  const cell=3.125;
  for(let z=-250;z<250;z+=cell)for(let x=-250;x<250;x+=cell){
    for(const face of [[[x,z],[x,z+cell],[x+cell,z]],[[x+cell,z],[x,z+cell],[x+cell,z+cell]]]){
      const color=new T.Color(pick(groundColors));
      for(const [px,pz] of face){vertices.push(px,ground(px,pz),pz);colors.push(color.r,color.g,color.b);}
    }
  }
  terrain.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  scene.add(new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})));
  const pathVertices=[];
  for(const [a,b] of segments){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,n=Math.ceil(len/3);
    for(let i=0;i<n;i++){
      const points=[];
      for(const t of [i/n,(i+1)/n])for(const side of [-1,1]){
        const x=a[0]+dx*t+nx*2.2*side,z=a[1]+dz*t+nz*2.2*side;
        points.push([x,ground(x,z)+.035,z]);
      }
      for(const j of [0,2,1,1,2,3])pathVertices.push(...points[j]);
    }
  }
  const pathGeo=new T.BufferGeometry();
  pathGeo.setAttribute('position',new T.Float32BufferAttribute(pathVertices,3));pathGeo.computeVertexNormals();
  scene.add(new T.Mesh(pathGeo,new T.MeshStandardMaterial({color:0xaf9765,side:T.DoubleSide,flatShading:true})));
  function clearLand(x,z){
    return Math.hypot(x,z)>19&&Math.hypot(x-locations.castle.x,z-locations.castle.z)>34&&
      Math.hypot(x-locations.cave.x,z-locations.cave.z)>26&&Math.hypot(x-locations.volcano.x,z-locations.volcano.z)>42;
  }
  const trees=[];
  for(let z=-244;z<245;z+=6.5)for(let x=-244;x<245;x+=6.5){
    const tx=x+(random()-.5)*5,tz=z+(random()-.5)*5;
    if(!clearLand(tx,tz)||onPath(tx,tz)||random()<(ground(tx,tz)>2?.75:.29))continue;
    const h=5+random()*7,w=1.15+random()*1.2,y=ground(tx,tz);
    trees.push({x:tx,z:tz,y,h,w});
    solid(tx,tz,.85,.85,y+h*.81,y);
  }
  function instances(geometry,color,entries,transform){
    const mesh=new T.InstancedMesh(geometry,material(color),entries.length),dummy=new T.Object3D();
    entries.forEach((entry,i)=>{transform(dummy,entry,i);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);return mesh;
  }
  instances(log,0x66432d,trees,(o,t)=>{o.position.set(t.x,t.y+t.h*.25,t.z);o.scale.set(.34,t.h*.51,.34);o.rotation.set(0,0,0);});
  for(let i=0;i<3;i++)instances(pine,[0x225d32,0x347a38,0x498f43][i],trees,(o,t)=>{
    o.position.set(t.x,t.y+t.h*(.47+i*.20),t.z);
    o.scale.set(t.w*(1-i*.23),t.h*.54,t.w*(1-i*.23));o.rotation.set(0,t.x*.05,0);
  });
  for(let i=0;i<170;i++){
    const x=(random()-.5)*480,z=(random()-.5)*480;
    if(!clearLand(x,z)||onPath(x,z))continue;
    const y=ground(x,z),w=1.1+random()*2.7,h=.8+random()*2.3;
    shape(scene,rock,pick([0x77796b,0x929388,0x646c64]),x,y+h*.43,z,w,h*.65,w*.8).rotation.y=random()*6;
    solid(x,z,w*1.4,w*1.2,y+h,y);
  }
  function block(x,z,w,d,top,bottom,color,step=false){
    box(scene,color,x,(top+bottom)/2,z,w,top-bottom,d);solid(x,z,w,d,top,bottom,step);
  }
  const climbPaths=[];
  function stairPath(points,color,width=3.1){
    const steps=[];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(Math.max(length/.68,Math.abs(b.y-a.y)/.24)));
      for(let j=1;j<=n;j++){
        const t=j/n,point={x:T.MathUtils.lerp(a.x,b.x,t),z:T.MathUtils.lerp(a.z,b.z,t),y:T.MathUtils.lerp(a.y,b.y,t)};
        const m=box(scene,color,point.x,point.y-.12,point.z,width,.24,Math.max(.65,length/n+.18));
        m.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
        const sx=Math.abs(Math.cos(m.rotation.y))*width+Math.abs(Math.sin(m.rotation.y))*.7;
        const sz=Math.abs(Math.sin(m.rotation.y))*width+Math.abs(Math.cos(m.rotation.y))*.7;
        solid(point.x,point.z,sx,sz,point.y,point.y-.24,true);
        steps.push(point);
      }
    }
    climbPaths.push([points[0],...steps]);
    return climbPaths.at(-1);
  }
  // Ancient tree, walkable spiral rising exactly 25 m.
  shape(scene,log,0x795033,0,20,0,5,40,5);
  solid(0,0,8,8,38);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,x=Math.cos(a)*7,z=Math.sin(a)*7;
    const root=shape(scene,rock,0x7a4e30,x,1,z,3.6,1.4,1.3);root.rotation.y=-a;
  }
  for(let i=0;i<22;i++){
    const a=i*2.39996,r=3+random()*10,h=35+random()*8;
    shape(scene,rock,pick([0x30752c,0x4c942f,0x69a63a]),Math.cos(a)*r,h,Math.sin(a)*r,7,5+random()*2,7);
  }
  const spiral=[{x:8.5,y:0,z:0}];
  for(let i=1;i<=115;i++){
    const a=i/115*Math.PI*4.5;
    spiral.push({x:Math.cos(a)*8.5,y:25*i/115,z:Math.sin(a)*8.5});
  }
  const treePath=stairPath(spiral,0xa77745,3.2);
  const treeEnd=treePath.at(-1);
  shape(scene,rock,0x559438,0,43,0,7,7,7);
  block(treeEnd.x-1.7,treeEnd.z,6,7,25,24.65,0xad8150,true);
  for(const side of [-1,1])box(scene,0x754821,treeEnd.x-1.7+side*2.85,25.7,treeEnd.z,.18,1.35,6.8);
  for(let i=0;i<treePath.length;i+=4){
    const p=treePath[i],a=Math.atan2(p.z,p.x),r=10;
    box(scene,0x775033,Math.cos(a)*r,p.y+.55,Math.sin(a)*r,.15,1.1,.15);
  }
  // Castle: open courtyard, crenellated walls, keep and four towers.
  const cx=locations.castle.x,cz=locations.castle.z,stone=0x85877e,trim=0xa6a39a;
  for(const side of [-1,1]){
    block(cx+side*17,cz,1.1,34,5,0,stone);
    block(cx,cz-17,34,1.1,5,0,stone);
    block(cx+side*10,cz+17,14,1.1,5,0,stone);
    block(cx+side*15.5,cz,3.8,32,5.15,4.85,trim,true);
    block(cx,cz+15.5,30,3.4,5.15,4.85,trim,true);
  }
  block(cx,cz-15.5,30,3.4,5.15,4.85,trim,true);
  for(const side of [-1,1])for(const end of [-1,1]){
    const x=cx+side*17,z=cz+end*17;
    for(const edge of [-1,1]){
      if(edge===-side){
        for(const endSide of [-1,1])block(x+edge*3.4,z+endSide*2.45,.6,2.1,10.1,0,stone);
        block(x+edge*3.4,z,.6,2.8,5.15,3.2,stone);
      }else block(x+edge*3.4,z,.6,7,10.1,0,stone);
      block(x,z+edge*3.4,7,.6,10.1,5.25,stone);
    }
    block(x+side*2.7,z,1.7,7,10.0,9.75,trim,true);
    const roof=shape(scene,pine,0xa13e36,x,13.4,z,4.4,4.9,4.4);
    box(scene,0x693a2d,x,15.5,z,.16,2,.16);
    box(scene,0xd34d43,x+.65,16.1,z,1.3,.65,.07);
    const path=[{x:x-side*7.7,y:5.15,z:z-end*1.2},{x:x-side*3.9,y:5.15,z:z},{x:x-side*1.5,y:7.35,z:z},{x:x+side*2.1,y:10.2,z:z+end*1.2}];
    block(x-side*6,z-end*1.2,5.4,3.1,5.15,4.85,trim,true);
    // Tower access stays on the inner side of the courtyard walls.
    stairPath(path,trim,1.8);
  }
  for(let i=-15;i<=15;i+=3)for(const s of [-1,1]){
    box(scene,trim,cx+i,5.5,cz+s*17,1.3,.95,1.15);
    box(scene,trim,cx+s*17,5.5,cz+i,1.15,.95,1.3);
  }
  const keepZ=cz-4;
  for(const y of [0,5,10]){
    for(const side of [-1,1]){
      block(cx+side*8,keepZ,.7,12,y+5,y,stone);
      block(cx+side*5,keepZ+6,6,.7,y+5,y,stone);
    }
    block(cx,keepZ-6,16,.7,y+5,y,stone);
    block(cx,keepZ+6,4,.7,y+5,y+3.2,stone);
    if(y>0)block(cx,keepZ,16,12,y,y-.28,trim,true);
    for(const side of [-1,1]){
      box(scene,0x493d35,cx+side*5,y+2.6,keepZ+6.37,1.25,1.9,.08);
      box(scene,0xa63e38,cx+side*7,y+2.8,keepZ+6.45,1,2.1,.08);
    }
  }
  block(cx,keepZ,16,12,15,14.65,trim);
  const castlePath=stairPath([
    {x:cx-12,y:0,z:cz+9},{x:cx-12,y:5,z:cz-7},{x:cx-9.5,y:5,z:cz-7},
    {x:cx-9.5,y:5,z:keepZ+7.3},{x:cx-6,y:5,z:keepZ+7.3},
    {x:cx-4,y:5,z:keepZ+7.3},{x:cx+3,y:5,z:keepZ+7.3},
    {x:cx+10,y:5,z:keepZ+7.3},{x:cx+10,y:10,z:keepZ-8},
    {x:cx+13.5,y:10,z:keepZ-8},{x:cx+13.5,y:10,z:keepZ+7.3},{x:cx+6,y:10,z:keepZ+7.3},
    {x:cx,y:10,z:keepZ+7.3}
  ],0x9e927d,2.8);
  block(cx,keepZ+7,5.5,2.8,5,4.7,trim,true);
  block(cx,keepZ+7,5.5,2.8,10,9.7,trim,true);
  const wallPath=stairPath([{x:cx-1,y:0,z:cz+12},{x:cx+12.5,y:5.15,z:cz+12},{x:cx+15.5,y:5.15,z:cz+12}],trim,2.4);
  // Add inside-corner landings so the tower walls do not interrupt the wall walk.
  block(cx+12.4,cz-13.7,5.8,5.2,5.15,4.85,trim,true);
  block(cx+12.4,cz+14.8,5.8,2.8,5.15,4.85,trim,true);
  // Join the tower routes to the ground-level wall staircase for enemy navigation.
  for(let i=1;i<=4;i++){
    const tower=climbPaths[i],entry=tower[0];
    const z=cz+(entry.z>cz?15.5:-15.5);
    const approach=entry.z>cz?
      [{x:cx+12.4,y:5.15,z:cz+12},{x:cx+12.4,y:5.15,z}]:
      [{x:cx+15.5,y:5.15,z:cz-10},{x:cx+12.4,y:5.15,z:cz-10},{x:cx+12.4,y:5.15,z}];
    const corners=[wallPath.at(-1),...approach,{x:entry.x,y:5.15,z},entry],connector=[];
    for(let j=1;j<corners.length;j++){
      const a=corners[j-1],b=corners[j],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)));
      for(let k=1;k<=n;k++)connector.push({x:T.MathUtils.lerp(a.x,b.x,k/n),z:T.MathUtils.lerp(a.z,b.z,k/n),y:5.15});
    }
    climbPaths[i]=[...wallPath,...connector,...tower.slice(1)];
  }
  // Walk-in cave; rocky façade surrounds a clear entrance and interior.
  const sx=locations.cave.x,sz=locations.cave.z;
  for(const side of [-1,1]){
    block(sx+side*9,sz,3,23,9,0,0x696d66);
    for(let i=0;i<6;i++){
      shape(scene,rock,pick([0x646960,0x858a81]),sx+side*(8.2+random()*2),3+random()*3,sz-10+i*4,3.5,5,4);
    }
  }
  block(sx,sz-11,20,3,10,0,0x646860);
  block(sx,sz,18,24,11,8,0x777b70);
  for(let i=0;i<12;i++)shape(scene,rock,pick([0x767a72,0x85897d]),sx-9+i*1.7,9.7+random()*2,sz-4,3.5,3.3,9);
  const caveLight=new T.PointLight(0xffb95c,4,25,1.4);caveLight.position.set(sx,5,sz);scene.add(caveLight);
  const salami=[];
  function addSalami(x,z){
    const model=new T.Group();scene.add(model);model.position.set(x,.18,z);
    shape(model,log,0x9d3529,0,.05,0,.32,.14,.32);
    shape(model,log,0xd96757,0,.13,0,.27,.035,.27);
    for(let i=0;i<4;i++){const a=i*1.57;shape(model,rock,0xffd3a8,Math.sin(a)*.15,.16,Math.cos(a)*.15,.045,.022,.045);}
    salami.push({x,z,model});
  }
  function newSalami(){addSalami(sx+(random()-.5)*13,sz-8+random()*16);}
  let nextSalami=5;
  function reset(){for(const item of salami)item.model.removeFromParent();salami.length=0;for(let i=0;i<20;i++)newSalami();nextSalami=5;}
  function snapshot(){return {salami:salami.map(({x,z})=>({x,z})),nextSalami};}
  function restore(state){if(!state)return;for(const item of salami)item.model.removeFromParent();salami.length=0;for(const item of state.salami)addSalami(item.x,item.z);nextSalami=state.nextSalami;}
  // Active volcano: crater, radial flowing lava and smoke.
  const vx=locations.volcano.x,vz=locations.volcano.z;
  const volcanoGeo=new T.BufferGeometry(),v=[];
  const rings=[[4,20],[12,17],[22,8],[34,0]];
  for(let i=0;i<24;i++){
    const a=i/24*Math.PI*2,b=(i+1)/24*Math.PI*2;
    for(let j=1;j<rings.length;j++){
      const p=(r,t)=>[vx+Math.cos(t)*r[0],r[1],vz+Math.sin(t)*r[0]];
      for(const point of [p(rings[j-1],a),p(rings[j],a),p(rings[j-1],b),p(rings[j-1],b),p(rings[j],a),p(rings[j],b)])v.push(...point);
    }
  }
  volcanoGeo.setAttribute('position',new T.Float32BufferAttribute(v,3));volcanoGeo.computeVertexNormals();
  const mountain=new T.Mesh(volcanoGeo,new T.MeshStandardMaterial({color:0x514f4a,flatShading:true,side:T.DoubleSide}));scene.add(mountain);
  solid(vx,vz,40,40,19);
  const lavaMaterial=new T.MeshBasicMaterial({color:0xff5a14,transparent:true,opacity:.9,side:T.DoubleSide});
  const molten=new T.Mesh(new T.CircleGeometry(4,20),lavaMaterial);molten.rotation.x=-Math.PI/2;molten.position.set(vx,19.95,vz);scene.add(molten);
  const lavaDisk=new T.Mesh(new T.CircleGeometry(40,48),lavaMaterial);lavaDisk.rotation.x=-Math.PI/2;lavaDisk.position.set(vx,.08,vz);scene.add(lavaDisk);lavaDisk.visible=false;
  const channels=[];
  for(let i=0;i<9;i++){
    const a=i*2.39996,verts=[];
    const row=[[3.5,20.1],[11,17.1],[22,8.1],[34,.15],[40,.1]];
    for(let j=1;j<row.length;j++){
      const p=(r,side)=>[vx+Math.cos(a)*r[0]+Math.sin(a)*side*r[0]*.035,r[1],vz+Math.sin(a)*r[0]-Math.cos(a)*side*r[0]*.035];
      for(const point of [p(row[j-1],-1),p(row[j],-1),p(row[j-1],1),p(row[j-1],1),p(row[j],-1),p(row[j],1)])verts.push(...point);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    const m=new T.Mesh(geo,lavaMaterial);m.visible=false;scene.add(m);channels.push(m);
  }
  const smoke=[];
  for(let i=0;i<12;i++){const m=shape(scene,rock,0x69635b,vx,23,vz,2,2,2);m.visible=false;smoke.push(m);}
  function eruption(time){const phase=time%60;return {warning:time>=57&&phase>=57,active:time>=60&&phase<10};}
  function visuals(time){
    const state=eruption(time);lavaDisk.visible=state.active;
    channels.forEach(m=>m.visible=state.active);
    smoke.forEach((m,i)=>{m.visible=state.active||state.warning;const f=(time*.7+i/12)%1;m.position.set(vx+Math.sin(i+time)*f*5,21+f*24,vz+f*8);m.scale.setScalar(1.2+f*3);});
    lavaMaterial.color.setHex(state.active?0xff6714:0xff8e30);
    return state;
  }
  function update(time,dt,position,damagePlayer,damageEnemy,bongos,collect){
    const state=visuals(time);
    if(state.active){
      if(Math.hypot(position.x-vx,position.z-vz)<=40)damagePlayer(dt*20);
      for(const enemy of [...bongos])if(Math.hypot(enemy.model.position.x-vx,enemy.model.position.z-vz)<=40)damageEnemy(enemy,dt*20);
    }
    for(let i=salami.length-1;i>=0;i--){
      const item=salami[i];item.model.rotation.y=time*.9;
      if(position.y<1.4&&Math.hypot(position.x-item.x,position.z-item.z)<1.15){
        item.model.removeFromParent();salami.splice(i,1);collect();
      }
    }
    if(time>=nextSalami){nextSalami=time+5;if(salami.length<20)newSalami();}
    return state;
  }
  function weight(x,z){
    if(onPath(x,z))return 0;
    if(Math.hypot(x-vx,z-vz)<42||Math.hypot(x-sx,z-sz)<23)return 0;
    if(Math.hypot(x,z)<30)return .5;
    if(Math.hypot(x-cx,z-cz)<42)return 2;
    return 1;
  }
  function pathTo(player){
    if(player.y-ground(player.x,player.z)<.6)return null;
    let choice=null,cost=Infinity;
    for(const path of climbPaths)for(let i=0;i<path.length;i++){
      const p=path[i],dy=Math.abs(p.y-player.y),d=Math.hypot(p.x-player.x,p.z-player.z);
      if(dy>1.6||d>12||dy*3+d>=cost)continue;
      cost=dy*3+d;choice={path,index:i};
    }
    return choice;
  }
  function follow(enemy,target,dt){
    const pos=enemy.model.position;
    let index=enemy.woodsPath,indexPath=enemy.woodsPathIndex;
    if(indexPath!=null&&climbPaths[indexPath]&&!target){
      target={path:climbPaths[indexPath],index:0};
    }
    if(!target)return false;
    const path=target.path,pathIndex=climbPaths.indexOf(path);
    if(indexPath!==pathIndex||index==null){
      let closest=-1,best=2.1;
      for(let i=0;i<path.length;i++){
        const p=path[i],d=Math.hypot(pos.x-p.x,pos.z-p.z);
        if(d<best&&Math.abs(pos.y-p.y)<.65){best=d;closest=i;}
      }
      if(closest<0)return false;
      index=closest;enemy.woodsPathIndex=pathIndex;
    }
    const destIndex=target.index;
    if(index===destIndex){
      enemy.woodsPath=index;
      if(destIndex===0&&pos.y<.3){delete enemy.woodsPath;delete enemy.woodsPathIndex;return false;}
      return false;
    }
    const next=index+Math.sign(destIndex-index),p=path[next];
    const dx=p.x-pos.x,dy=p.y-pos.y,dz=p.z-pos.z,d=Math.hypot(dx,dy,dz),step=enemy.speed*dt;
    if(d<=step){pos.set(p.x,p.y,p.z);enemy.woodsPath=next;}
    else{pos.x+=dx/d*step;pos.y+=dy/d*step;pos.z+=dz/d*step;enemy.woodsPath=index;}
    return true;
  }
  for(const [name,point] of [['Bongo Castle',locations.castle],['Salami Cave',locations.cave],['Mega Volcano',locations.volcano],['Downer Hills',locations.hills],['Center Tree',locations.tree]]){
    const label=document.createElement('canvas');label.width=512;label.height=96;
    const ctx=label.getContext('2d');ctx.fillStyle='#57371f';ctx.fillRect(3,3,506,90);
    ctx.strokeStyle='#dbaa64';ctx.lineWidth=6;ctx.strokeRect(6,6,500,84);
    ctx.fillStyle='#fff2cf';ctx.font='bold 40px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,256,49);
    const texture=new T.CanvasTexture(label);texture.colorSpace=T.SRGBColorSpace;
    const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:true}));
    sprite.scale.set(13,2.45,1);
    const offset=name==='Center Tree'?12: name==='Downer Hills'?0: name==='Mega Volcano'?40:22;
    const z=point.z+offset,x=point.x;
    sprite.position.set(x,ground(x,z)+3.4,z);scene.add(sprite);
  }
  reset();
  return {ground,onPath,weight,update,reset,snapshot,restore,visuals,eruption,pathTo,follow,locations,
    centerHeal:position=>Math.hypot(position.x,position.z)<=30,
    spawn:{x:0.7,z:13}};
};

