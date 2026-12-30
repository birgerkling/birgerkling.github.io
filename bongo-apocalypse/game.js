/* global THREE */
'use strict';
const screen = document.querySelector('#screen');
const start = document.querySelector('#start');
const hud = document.querySelector('#hud');
const status = document.querySelector('#status');

function showError(message) {
  status.textContent = message;
  status.hidden = false;
}

try {
  createGame();
} catch (error) {
  console.error(error);
  start.disabled = true;
  showError('Spelet behöver en webbläsare med WebGL aktiverat.');
}

function createGame() {
  const T = THREE;
  let savedMap=null;
  const roundStorageKey='burgerblox:bongo-round:v1';
  try {
    const saved=JSON.parse(sessionStorage.getItem(roundStorageKey));
    if(saved?.playerHealth>0)savedMap=saved.mapId??'city';
  }catch{}
  const selectedMap=new URLSearchParams(location.search).get('map');
  let mapId=savedMap??selectedMap;
  if(!mapId)try{mapId=localStorage.getItem('burgerblox:bongo-map');}catch{}
  mapId=['woods','pirate'].includes(mapId)?mapId:'city';
  const woodsSelected=mapId==='woods';
  const pirateSelected=mapId==='pirate';
  const scene = new T.Scene();
  scene.background = new T.Color(0xd3a084);
  scene.fog = new T.FogExp2(woodsSelected?0xb4d9b4:0xd3a084, woodsSelected?.0042:.0065);
  if(woodsSelected)scene.background.setHex(0x9ed0ef);
  if(pirateSelected){scene.background.setHex(0x8dcadf);scene.fog.color.setHex(0x9ccbd3);scene.fog.density=.0035;}
  const camera = new T.PerspectiveCamera(61, 1, 0.08, 540);
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  document.body.prepend(renderer.domElement);

  const skyLight = new T.HemisphereLight(woodsSelected?0xeaf7ff:0xffe3bf, woodsSelected?0x536947:0x57594e, 2.0);
  scene.add(skyLight);
  const sun = new T.DirectionalLight(0xffce9c, 2.25);
  sun.position.set(-58, 12, 19);
  scene.add(sun);

  const daylightSky = scene.background.clone();
  const daylightFog = scene.fog.color.clone();
  const daylightSun = sun.color.clone();
  const nightSky = new T.Color(0x212e53);
  const nightFog = new T.Color(0x303b55);
  const nightSun = new T.Color(0x8dacf4);

  function dayNightState(seconds) {
    const phaseTime = seconds % 480;
    if (phaseTime < 240) return { phase: 'day', darkness: 0 };
    if (phaseTime < 270) return { phase: 'evening', darkness: (phaseTime - 240) / 30 };
    if (phaseTime < 450) return { phase: 'night', darkness: 1 };
    return { phase: 'morning', darkness: (480 - phaseTime) / 30 };
  }

  function updateDayNight(seconds) {
    const { darkness } = dayNightState(seconds);
    scene.background.copy(daylightSky).lerp(nightSky, darkness);
    scene.fog.color.copy(daylightFog).lerp(nightFog, darkness);
    skyLight.intensity = T.MathUtils.lerp(2.0, 0.85, darkness);
    sun.intensity = T.MathUtils.lerp(2.25, 0.72, darkness);
    sun.color.copy(daylightSun).lerp(nightSun, darkness);
  }

  const materials = new Map();
  const cube = new T.BoxGeometry();
  const obstacles = [];
  const stairways = [];
  const mapEdge = 250;
  let seed = 219733;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pick = (values) => values[Math.floor(random() * values.length)];

  function material(color) {
    if (!materials.has(color)) {
      materials.set(color, new T.MeshStandardMaterial({ color, flatShading: true, roughness: 1 }));
    }
    return materials.get(color);
  }

  function shape(parent, geometry, color, x, y, z, sx, sy, sz) {
    const mesh = new T.Mesh(geometry, material(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  }

  function box(parent, color, x, y, z, w, h, d) {
    return shape(parent, cube, color, x, y, z, w, h, d);
  }

  function solid(x, z, w, d, height, bottom = 0, step = false) {
    obstacles.push({ left: x - w / 2, right: x + w / 2, near: z - d / 2, far: z + d / 2, height, bottom, step });
  }

  const rock = new T.DodecahedronGeometry(1, 0);
  let woods=null;
  let pirate=null;
  if (!woodsSelected && !pirateSelected) {
  const dirt = [0x6d6750, 0x786c50, 0x777359];
  const walls = [0x6d6c62, 0x78705a, 0x8d6d59, 0x777a6f, 0x9f886b];
  const asphalt = 0x3d4140;
  box(scene, 0x837956, 0, -0.23, 0, 500, 0.36, 500);
  for (let street = -4; street <= 4; street++) {
    const center = street * 52;
    box(scene, asphalt, center, -0.045, 0, 8, 0.12, 500);
    box(scene, asphalt, 0, -0.043, center, 500, 0.12, 8);
    for (let i = -242; i <= 242; i += 6) {
      if (Math.abs(i - Math.round(i / 52) * 52) < 6) continue;
      const line = pick([0x94835c, 0x776e51, 0xafa074]);
      box(scene,line,center,0.022,i,0.11,0.015,2);
      box(scene,line,i,0.023,center,2,0.015,0.11);
    }
  }

  function building(x, z, w, d, h) {
    const color = pick(walls);
    const front = z + d / 2;
    const floors = h > 8 ? 2 : 1;
    const roof = floors === 2 ? 6.6 : 3.5;
    const t = 0.38;
    const entrance = 4;
    box(scene,0x514b3c,x+roof*0.8,0.019,z-roof*0.35,w+roof*1.6,0.012,d+roof*0.7);
    function segment(cx, cz, width, depth, top, bottom = 0, step = false) {
      box(scene,color,cx,(top + bottom) / 2,cz,width,top-bottom,depth);
      solid(cx,cz,width,depth,top,bottom,step);
    }
    for (const side of [-1,1]) {
      segment(x+side*(w+entrance)/4,front,(w-entrance)/2,t,roof);
      segment(x+side*w/2,z,t,d,roof);
      for (let y = 2; y < roof; y += 3.2) {
        box(scene,0x353b39,x+side*w/3,y,front+0.20,1.22,0.94,0.04);
        box(scene,0x313533,x+side*(w/2+0.2),y,z+0.8,0.04,0.95,1.24);
      }
    }
    segment(x,z-d/2,w,t,roof);
    segment(x,front,entrance,t,roof,2.7);
    box(scene,0x625e51,x,0.054,z,w,0.085,d);
    if (floors === 2) {
      stairways.push({x,z,w,d, stairX:x+w/2-1.28, bottom:front-1.13, top:front-7.89});
      segment(x-1.2,z,w-2.4,d,3.2,2.94);
      for (let stair = 0; stair < 13; stair++) {
        const top = (stair+1)*3.2/13;
        segment(x+w/2-1.28,z+d/2-1.65-stair*0.52,2.4,0.52,top,Math.max(0,top-0.28),true);
      }
      segment(x+w/2-1.27,z-d/2+0.6,2.35,1.25,3.2,2.94);
    }
    if (random() > .27) segment(x,z,w+0.12,d+0.12,roof+0.18,roof);
    else segment(x-w/4,z,w/2,d,roof+0.18,roof);
  }

  const twig = new T.CylinderGeometry(0.055, 0.14, 1, 5);
  function tree(x, z) {
    const y = 1.2 + random() * 0.6;
    box(scene, 0x4c4032, x, y / 2, z, 0.23, y, 0.23).rotation.z = 0.09;
    for (const side of [-1, 1]) {
      const branch = shape(scene, twig, 0x504437, x + side * 0.32, y * 0.86, z, 0.7, 1.2, 0.7);
      branch.rotation.z = side * -0.69;
    }
    solid(x, z, 0.27, 0.27, y);
  }

  for (let ix = -4; ix < 4; ix++) {
    for (let iz = -4; iz < 4; iz++) {
      const x = ix * 52 + 26 + (random() - 0.5) * 13;
      const z = iz * 52 + 26 + (random() - 0.5) * 13;
      box(scene, 0x858175, x, -0.006, z, 18, 0.14, 18);
      box(scene, pick(dirt), x, 0.066, z, 15.1, 0.055, 15.1);
      if ((ix === 0 && iz === -1) || random() > 0.22) {
        building(x - 6, z - 5, 11 + random() * 5, 12 + random() * 5, 4.1 + random() * 10.5);
        if (random() > 0.24) building(x + 10, z + 10, 10 + random() * 5, 10 + random() * 4, 4 + random() * 7);
      }
      for (let i = 0; i < 10; i++) {
        const size = 0.13 + random() * 0.45;
        const debris = shape(scene, rock, pick([0x57554c, 0x66634f, 0x87806c]), x - 8 + random() * 16, size * 0.37, z + (i % 2 ? 7.5 : -7.5), size, size * 0.58, size * 0.73);
        debris.rotation.set(random(), random() * 6, random());
      }
      if (random() > 0.35) tree(x + 7, z + 6.8);
    }
  }

  function wreck(x, z, color, across = false) {
    const car = new T.Group();
    scene.add(car);
    car.position.set(x, 0, z);
    if (across) car.rotation.y = Math.PI / 2;
    box(car, 0x292a25, 0.3, 0.023, -0.3, 2.12, 0.02, 3.5);
    box(car, color, 0, 0.48, 0, 1.53, 0.57, 3.18);
    box(car, 0x303936, 0, 0.88, 0.14, 1.26, 0.43, 1.49);
    box(car, color, 0, 1.105, 0.29, 1.29, 0.1, 1.12);
    box(car, 0x58483b, 0, 0.41, -1.62, 1.59, 0.15, 0.18);
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) box(car, 0x222323, side * 0.69, 0.29, end * 1.02, 0.34, 0.52, 0.54);
      box(car, 0x988665, side * 0.52, 0.62, -1.60, 0.34, 0.14, 0.06);
    }
    solid(x, z, across ? 3.4 : 1.78, across ? 1.78 : 3.4, 1.16);
  }

  wreck(-2.2, -73.5, 0x8b503a);
  wreck(2.5, -16.5, 0x656e68);
  wreck(16.4, 2.0, 0x9b704b, true);
  wreck(-23.5, -16, 0x795640);
  wreck(30, -51, 0x767952, true);
  wreck(-2.2, 34, 0x73807b);

  const grass = new T.ConeGeometry(1, 1, 3);
  for (let i = 0; i < 260; i++) {
    const x = (random() - 0.5) * 160;
    const z = (random() - 0.5) * 160;
    const strip = Math.min(Math.abs(x - Math.round(x / 26) * 26), Math.abs(z - Math.round(z / 26) * 26));
    if (strip < 3.5 || strip > 6) continue;
    const height = 0.14 + random() * 0.62;
    shape(scene, grass, pick([0x827348, 0x9d894c, 0x6e7047]), x, height / 2, z, 0.14, height, 0.12).rotation.z = random() * 0.5 - 0.25;
  }

  }else if(pirateSelected){
    pirate=globalThis.createPirateIsland({T,scene,shape,box,solid,random,pick,rock});
  }else{
    woods=globalThis.createGreatWoods({T,scene,material,shape,box,solid,random,pick,rock});
  }
  const groundAt=(x,z)=>woods?.ground(x,z)??pirate?.ground(x,z)??0;
  const spawn=woods?.spawn??pirate?.spawn??{x:.7,z:0};
  const pig = new T.Group();
  scene.add(pig);
  const torso = new T.Group();
  pig.add(torso);
  const body = new T.IcosahedronGeometry(1, 1);
  const ear = new T.ConeGeometry(1, 1, 3);
  shape(torso, body, 0xd8897e, 0, 1.16, 0.07, 0.43, 0.56, 0.33);
  const pigHeadStart=torso.children.length;
  shape(torso, body, 0xe69b91, 0, 1.83, -0.13, 0.42, 0.37, 0.39);
  const snout = new T.CylinderGeometry(1, 1, 1, 8);
  shape(torso, snout, 0xf5ada0, 0, 1.72, -0.47, 0.24, 0.23, 0.16).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    box(torso, 0x6e4543, side * 0.088, 1.73, -0.59, 0.065, 0.075, 0.018);
    shape(torso, body, 0x292220, side * 0.3, 1.91, -0.33, 0.048, 0.056, 0.046);
    const outer = shape(torso, ear, 0xe59b8c, side * 0.25, 2.17, -0.07, 0.17, 0.41, 0.14);
    outer.rotation.z = side * -0.29;
    shape(torso, ear, 0xb96561, side * 0.25, 2.18, -0.145, 0.102, 0.27, 0.085).rotation.z = outer.rotation.z;
  }
  const pigHead=torso.children.slice(pigHeadStart);
  shape(torso, new T.TorusGeometry(0.13, 0.04, 4, 9, Math.PI * 1.65), 0xe39788, 0.02, 1, 0.4, 1, 1, 1).rotation.z = -0.6;

  const pigTail=torso.children.at(-1);
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new T.Group();
    pig.add(leg);
    leg.position.set(side * 0.2, 0.86, 0.06);
    box(leg, 0xc77a70, 0, -0.33, 0, 0.23, 0.68, 0.23);
    box(leg, 0x513b37, 0, -0.755, -0.065, 0.25, 0.21, 0.36);
    legs.push(leg);
  }
  const leftArm = new T.Group();
  torso.add(leftArm);
  leftArm.position.set(-0.37, 1.45, 0.02);
  box(leftArm, 0xc77a70, -0.055, -0.22, -0.025, 0.19, 0.46, 0.2);
  const leftHoof = box(leftArm, 0x513b37, -0.055, -0.46, -0.035, 0.19, 0.16, 0.22);
  const rightArm = new T.Group();
  torso.add(rightArm);
  rightArm.position.set(0.4, 1.45, -0.12);
  box(rightArm, 0xc77a70, 0, -0.13, -0.2, 0.19, 0.22, 0.46);
  box(rightArm, 0x513b37, 0, -0.10, -0.43, 0.19, 0.18, 0.2);
  const handgun = new T.Group();
  rightArm.add(handgun);
  box(handgun, 0x2b2d32, 0, -0.01, -0.45, 0.13, 0.25, 0.13);
  box(handgun, 0x42454d, 0, 0.095, -0.56, 0.15, 0.14, 0.39);
  const candyGun = new T.Group();
  rightArm.add(candyGun);
  box(candyGun,0xbe1731,0,-0.01,-0.45,0.13,0.25,0.13);
  box(candyGun,0xffeee0,0,0.095,-0.56,0.15,0.14,0.39);
  for (const z of [-0.43,-0.55,-0.68]) {
    box(candyGun,0xd22940,0,0.095,z,0.154,0.144,0.048).rotation.y = .15;
  }
  const axe = new T.Group();
  rightArm.add(axe);
  box(axe, 0x79502e, 0, 0.16, -0.48, 0.11, 0.76, 0.12);
  box(axe, 0x525b65, 0, 0.5, -0.57, 0.17, 0.25, 0.44);
  box(axe, 0xb9c7cd, 0, 0.5, -0.80, 0.14, 0.29, 0.08);
  axe.visible = false;
  const flash = shape(rightArm, rock, 0xffce55, 0, 0.095, -0.83, 0.16, 0.14, 0.23);
  flash.material = new T.MeshBasicMaterial({ color: 0xffde81 });
  flash.visible = false;

  const shadow = new T.Mesh(new T.CircleGeometry(1, 18), new T.MeshBasicMaterial({
    color: 0x1a1916, transparent: true, opacity: 0.31, depthWrite: false
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.65, 0.96, 1);
  scene.add(shadow);

  // Merge the static boxes by material into instanced draws.
  scene.updateMatrixWorld(true);
  for (const mat of materials.values()) {
    const boxes = [];
    scene.traverse((object) => {
      if (object.geometry === cube && object.material === mat && pig.getObjectById(object.id) === undefined) boxes.push(object);
    });
    if (!boxes.length) continue;
    const instances = new T.InstancedMesh(cube, mat, boxes.length);
    boxes.forEach((object, index) => {
      instances.setMatrixAt(index, object.matrixWorld);
      object.removeFromParent();
    });
    scene.add(instances);
  }

  const keys = new Set();
  const controls = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']);
  let active = false;
  let played = false;
  const upgrades = globalThis.bongoUpgrades;
  let upgradeLevels = upgrades.create();
  let upgradeChoices = [];
  let upgradeFocus = 0;
  let upgradePointerLock = false;
  const upgradeMenu = document.querySelector('#upgrade-menu');
  const upgradeCards = ['one','two','three'].map(id => document.querySelector('#upgrade-' + id));
  for(let i=3;i<8;i++){
    const card=upgradeCards[2].cloneNode(true);
    card.removeAttribute('id');
    card.hidden=true;
    upgradeCards[2].parentNode.append(card);
    upgradeCards.push(card);
  }
  let megaOffer=false;
  let selectingUpgrade=false;
  const bonus = id => upgrades.bonus(upgradeLevels,id);
  const primaryRange = () => (tank ? 2.5 : kit.range) * (1 + bonus('range'));
  const primaryRate = () => (tank ? 0.5 : kit.rate) * (1 + bonus('rate'));
  const primaryDamage = () => kit.damage * (1 + bonus('damage'));
  const abilityCooldown = base => base * (1 - bonus('ability'));
  const numberText = value => String(Math.round(value * 100) / 100);
  function showPlayerHealth() {
    const ratio = playerHealth / maxPlayerHealth;
    playerHud.textContent = numberText(playerHealth) + ' / ' + numberText(maxPlayerHealth);
    healthMeter.max = maxPlayerHealth;
    healthMeter.value = playerHealth;
    healthMeter.dataset.health = ratio > 0.75 ? 'green' : ratio > 0.5 ? 'yellow' : ratio > 0.25 ? 'orange' : 'red';
  }
  function showWeaponDamage() {
    weaponHud.textContent = kit.weapon.toUpperCase() + ' · ' + numberText(primaryDamage()) + ' skada';
  }
  function primaryMultiplier() {
    const chance = bonus('crit');
    return (1 + bonus('damage')) * (chance > 0 && Math.random() < chance ? 2 : 1);
  }
  function hitWithWeapon(enemy, damage) {
    const heal = Math.min(enemy.hp,damage) * bonus('steal');
    damageBongo(enemy,damage);
    if (heal > 0) {
      playerHealth = Math.min(maxPlayerHealth,playerHealth+heal);
      showPlayerHealth();
    }
  }
  function installUpgrade(choice) {
    const previousCooldown = 1 - bonus('ability');
    const previousRegenInterval = upgrades.regeneration(upgradeLevels).interval;
    if (!upgrades.apply(upgradeLevels,choice)) return false;
    if (choice.id === 'regeneration') {
      nextHeal -= (previousRegenInterval - upgrades.regeneration(upgradeLevels).interval)/(woods?.centerHeal(position)?2:1);
    }
    if (choice.id === 'health') {
      const increasedMax = kit.hp * (1 + bonus('health'));
      playerHealth += increasedMax-maxPlayerHealth;
      maxPlayerHealth = increasedMax;
      showPlayerHealth();
    }
    if (choice.id === 'ability') {
      const ratio = (1 - bonus('ability')) / previousCooldown;
      const shorten = ready => ready > enemyTime ? enemyTime + (ready-enemyTime)*ratio : ready;
      rapidReady = shorten(rapidReady);
      grenadeReady = shorten(grenadeReady);
      medkitReady = shorten(medkitReady);
      quakeReady = shorten(quakeReady);
    }
    showWeaponDamage();
    return true;
  }
  function finishWave() {
    if (wave === waves.length) {
      won = true;
      saveProgress();
      setPlaying(false);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      showError('Du besegrade Mega Bongo och klarade alla 25 vågor!');
    } else queueWave(wave+1);
  }
  function offerWaveUpgrade() {
    progress.salami = Math.round((progress.salami + (milestones[wave] ?? 0)*salamiMultiplier())*100)/100;
    saveProgress();
    megaOffer = remainingMegaChoices()>0;
    const choices = upgrades.offer(upgradeLevels,Math.random,megaOffer?8:3);
    if (choices.length < 2) {
      if (choices.length === 1) installUpgrade(choices[0]);
      finishWave();
      return;
    }
    upgradeChoices = choices;
    upgradeFocus = 0;
    upgradePointerLock = document.pointerLockElement === renderer.domElement;
    if (upgradePointerLock) {
      dragLook = true;
      document.exitPointerLock();
    }
    keys.clear();
    dragging = fireHeld = padAttack = false;
    for (const release of touchRelease) release();
    showUpgradeCards(choices);
  }
  function showUpgradeCards(choices) {
    upgradeMenu.hidden = false;
    upgradeCards.forEach((card,index) => { card.hidden = index >= choices.length; });
    choices.forEach((choice,index) => {
      const card = upgradeCards[index];
      card.dataset.rarity = choice.rarity.toLowerCase();
      card.querySelector('.upgrade-icon').textContent = choice.icon;
      card.querySelector('.upgrade-name').textContent = choice.name + ' ' + choice.roman;
      card.querySelector('.upgrade-rarity').textContent = choice.rarity + ' ' + choice.roman;
      card.querySelector('.upgrade-effect').textContent = choice.intervals
        ? 'Läker ' + choice.value + ' HP var ' + choice.intervals[choice.level-1] + ' s'
        : choice.value + ' % ' + choice.effect;
    });
    upgradeCards[0].focus();
  }
  async function chooseUpgrade(index, controller = false) {
    const offer=upgradeChoices;
    const choice=offer[index];
    if (!choice || selectingUpgrade) return;
    if(megaOffer){
      selectingUpgrade=true;
      const spent=await updateAdventBongo(state=>{
        if(!state.days.includes(21)||(state.bongoMegaSpent??0)>=3)return false;
        state.bongoMegaSpent=(state.bongoMegaSpent??0)+1;
        return true;
      },()=>upgradeChoices===offer);
      selectingUpgrade=false;
      if(upgradeChoices!==offer)return;
      if(!spent){
        megaOffer=false;
        upgradeChoices=offer.slice(0,3);
        upgradeCards.forEach((card,i)=>{card.hidden=i>=upgradeChoices.length;});
        upgradeFocus=0;
        upgradeCards[0].focus();
        return;
      }
    }
    if (!installUpgrade(choice)) return;
    upgradeChoices = [];
    upgradeMenu.hidden = true;
    finishWave();
    if (active && upgradePointerLock && !controller && !touchMode) {
      dragLook = true;
      try { renderer.domElement.requestPointerLock()?.catch(() => {}); } catch {}
    }
  }
  upgradeCards.forEach((card,index) => card.addEventListener('click', () => chooseUpgrade(index)));

  const quitButton = document.querySelector('#quit-round');
  const mapButton=document.querySelector('#map-button');
  const mapDialog=document.querySelector('#map-dialog');
  mapButton.textContent='Karta: '+(pirateSelected?'Pirate Island':woodsSelected?'Great Woods':'Övergiven stad');
  mapButton.onclick=()=>mapDialog.showModal();
  document.querySelector('#map-close').onclick=()=>mapDialog.close();
  for(const button of mapDialog.querySelectorAll('[data-map]')){
    button.setAttribute('aria-pressed',String(button.dataset.map===mapId));
    button.onclick=()=>{
      if(played&&playerHealth>0&&!won)return;
      const choice=button.dataset.map;
      if(choice===mapId){mapDialog.close();return;}
      try{localStorage.setItem('burgerblox:bongo-map',choice);sessionStorage.removeItem(roundStorageKey);}catch{}
      const url=new URL(location.href);url.searchParams.set('map',choice);location.href=url.href;
    };
  }
  let dragLook = false;
  let dragging = false;
  let jumpRequested = false;
  let yaw = 0.21;
  let slope = 0.39;
  let vertical = 0;
  let grounded = true;
  let stride = 0;
  let shotUntil = 0;
  let flashUntil = 0;
  let fireHeld = false;
  let padAttack = false;
  const touchControls = document.querySelector('#touch-controls');
  const touchMove = {x:0,y:0};
  const touchLook = {x:0,y:0};
  let touchAttack = false;
  const touchRelease = [];
  let touchMode = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  function enableTouch() {
    touchMode = true;
    touchControls.setAttribute('data-enabled','true');
  }
  if (touchMode) enableTouch();
  document.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && !touchMode) enableTouch();
  });
  function bindTouchStick(selector, vector) {
    const stick = document.querySelector(selector);
    const knob = stick.querySelector('span');
    let pointer = null;
    function move(event) {
      const bounds = stick.getBoundingClientRect();
      const radius = bounds.width * 0.34;
      const dx = event.clientX - bounds.left - bounds.width/2;
      const dy = event.clientY - bounds.top - bounds.height/2;
      const scale = Math.max(radius,Math.hypot(dx,dy));
      vector.x=dx/scale;
      vector.y=dy/scale;
      knob.style.transform = 'translate(' + vector.x*radius + 'px,' + vector.y*radius + 'px)';
    }
    function release() {
      const previous = pointer;
      pointer = null;
      if (previous !== null && stick.hasPointerCapture(previous)) stick.releasePointerCapture(previous);
      vector.x=vector.y=0;
      knob.style.transform = '';
    }
    stick.addEventListener('pointerdown', event => {
      if (!active || pointer !== null) return;
      event.preventDefault();
      pointer = event.pointerId;
      stick.setPointerCapture(pointer);
      move(event);
    });
    stick.addEventListener('pointermove', event => { if (event.pointerId === pointer) move(event); });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      stick.addEventListener(type, event => { if (event.pointerId === pointer) release(); });
    }
    touchRelease.push(release);
  }
  function bindTouchAttack() {
    const attack = document.querySelector('#touch-attack');
    let pointer = null;
    function release() {
      const previous = pointer;
      pointer = null;
      touchAttack = false;
      if (previous !== null && attack.hasPointerCapture(previous)) attack.releasePointerCapture(previous);
    }
    attack.addEventListener('pointerdown', event => {
      if (!active || pointer !== null) return;
      event.preventDefault();
      pointer = event.pointerId;
      attack.setPointerCapture(pointer);
      touchAttack = true;
      if (tank) swingAxe();
      else if (classId === 'boxer' || classId === 'janitor') strike();
      else shoot();
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      attack.addEventListener(type, event => { if (event.pointerId === pointer) release(); });
    }
    touchRelease.push(release);
  }
  if (touchControls?.querySelector) {
    bindTouchStick('#touch-move',touchMove);
    bindTouchStick('#touch-look',touchLook);
    bindTouchAttack();
    for (const [selector,code] of [['#touch-reload','KeyR'],['#touch-ability1','Digit1'],['#touch-ability2','Digit2']]) {
      document.querySelector(selector).addEventListener('click', () => handleKeyDown({code}));
    }
    document.querySelector('#touch-jump').addEventListener('click', () => { if (active) jumpRequested=true; });
    document.querySelector('#touch-pause').addEventListener('click', () => {
      if (active) setPlaying(false);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
    });
  }
  let padAim = false;
  let padSide = 0;
  let padForward = 0;
  let padIndex = null;
  let previousPadButtons = [];
  const padStatus = document.querySelector('#pad-status');
  const padHud = document.querySelector('#pad-hud');
  const keyboardHud = document.querySelector('#keyboard-hud');
  const standardPad = {cross:0,circle:1,square:2,triangle:3,l1:4,r1:5,l2:6,r2:7,options:9,up:12,down:13,left:14,right:15};
  const rawDualShock = {...standardPad,cross:1,circle:2,square:0,triangle:3};
  function stickAxis(value) {
    const deadzone = 0.17;
    return Math.abs(value) <= deadzone ? 0 : Math.sign(value) * (Math.abs(value)-deadzone)/(1-deadzone);
  }
  function movementInput() {
    return {
      side: T.MathUtils.clamp(Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+padSide+touchMove.x,-1,1),
      forward: T.MathUtils.clamp(Number(keys.has('KeyW'))-Number(keys.has('KeyS'))+padForward-touchMove.y,-1,1)
    };
  }
  function pollController(dt) {
    padAim = false;
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    let pads;
    try { pads = Array.from(navigator.getGamepads()); } catch { return; }
    const supported = pad => pad && (pad.mapping === 'standard' || /054c|wireless controller|dualshock/i.test(pad.id));
    const pad = pads.find(p => supported(p) && p.index === padIndex) ?? pads.find(supported);
    const changed = padIndex !== (pad?.index ?? null);
    if (changed) {
      padIndex = pad?.index ?? null;
      previousPadButtons = [];
      padStatus.textContent = pad ? 'Handkontroll ansluten · Styrkors för klass · △ köp · ✕ spela' : 'DualShock 4: tryck på en knapp för att ansluta';
      padHud.hidden = !pad;
      keyboardHud.hidden = Boolean(pad);
    }
    padAttack = false;
    padSide = padForward = 0;
    if (!pad || document.hidden) return;
    const standard = pad.mapping === 'standard';
    const map = standard ? standardPad : rawDualShock;
    const down = pad.buttons.map(button => button.pressed || button.value > 0.55);
    const pressed = name => down[map[name]] && !previousPadButtons[map[name]];
    const pause = pressed('options');
    const confirm = pressed('cross');
    const quit = pressed('circle');
    const buy = pressed('triangle');
    const next = pressed('right') || pressed('down');
    const prev = pressed('left') || pressed('up');
    const reload = pressed('square');
    const first = pressed('l1');
    const second = pressed('r1');
    previousPadButtons = down;
    if (upgradeChoices.length) {
      if (prev || next) {
        upgradeFocus = (upgradeFocus + (next ? 1 : -1) + upgradeChoices.length) % upgradeChoices.length;
        upgradeCards[upgradeFocus].focus();
      }
      if (confirm) chooseUpgrade(upgradeFocus,true);
      return;
    }
    if (!active) {
      if (quit && played) { quitRound(); return; }
      if (!classPicker.disabled && (next || prev)) {
        const options = Array.from(classPicker.options).filter(option => !option.hidden);
        const index = Math.max(0,options.findIndex(option => option.value === classPicker.value));
        classPicker.value = options[(index + (next ? 1 : -1) + options.length) % options.length].value;
        showSelection();
      }
      if (!classPicker.disabled && buy) {
        buyButtons.find(button => button.dataset.buyClass === classPicker.value && !button.disabled && !button.hidden)?.click();
      }
      if (confirm || pause) beginPlay(true);
      return;
    }
    if (pause) {
      setPlaying(false);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      return;
    }
    padSide = stickAxis(pad.axes[0] ?? 0);
    padForward = -stickAxis(pad.axes[1] ?? 0);
    padAim = Boolean(down[map.l2]);
    const sensitivity = (Number(mouseSetting.value)||1) * (padAim ? 0.48 : 1);
    yaw -= stickAxis(pad.axes[2] ?? 0)*2.65*dt*sensitivity;
    slope = T.MathUtils.clamp(slope + stickAxis(pad.axes[!standard && pad.axes.length >= 6 ? 5 : 3] ?? 0)*1.6*dt*sensitivity,0.09,0.97);
    if (confirm) jumpRequested = true;
    if (reload) handleKeyDown({code:'KeyR'});
    if (first) handleKeyDown({code:'Digit1'});
    if (second) handleKeyDown({code:'Digit2'});
    padAttack = Boolean(down[map.r2]);
    if (tank && padAttack) swingAxe();
  }
  let rapidUntil = 0;
  let rapidReady = 0;
  let grenadeReady = 0;
  let grenade = null;
  let blastUntil = 0;
  const rapidHud = document.querySelector('#rapid-status');
  const grenadeHud = document.querySelector('#grenade-status');
  let turretNotice='';
  let turretNoticeUntil=0;
  const classPicker = document.querySelector('#class-picker');
  const classHud = document.querySelector('#class-status');
  const weaponHud = document.querySelector('#weapon-status');
  const attackHud = document.querySelector('#attack-status');
  const abilityOne = document.querySelector('#ability-one');
  const abilityTwo = document.querySelector('#ability-two');
  const classes = {
    soldier:{label:'Soldier', hp:100, speed:5, weapon:'Handgun', damage:10, rate:2, capacity:12, reload:1.5, range:25, abilities:['Rapid Fire','Grenade']},
    santa:{label:'Santa',hp:125,speed:3,weapon:'Snowball Launcher',damage:30,rate:1/0.75,capacity:4,reload:3,range:25,abilities:['Explosive Gift','Reindeer Rush']},
    caveman:{label:'Caveman',hp:130,speed:6,weapon:'Slingshot',damage:18,rate:1.2,range:30,cost:1100,abilities:['Super Rock','Mammoth']},
    boxer:{label:'Boxer',hp:140,speed:6,weapon:'Boxing Gloves',damage:20,rate:2,range:5,cost:300,abilities:['Uppercut','Dodge']},
    alien:{label:'Alien',hp:120,speed:4,weapon:'Dual Space Guns',damage:10,rate:2,capacity:20,reload:1.75,range:25,cost:1400,abilities:['Telekinesis','UFO']},
    pirate:{label:'Pirate',hp:145,speed:5,weapon:'Handgun',damage:15,rate:2,capacity:5,reload:1.5,range:25,cost:900,abilities:['Sword Sweep','Parrot Scream']},
    janitor:{label:'Janitor',hp:90,speed:4,weapon:'Broom',damage:10,rate:1.5,range:3,cost:800,abilities:['Sweep','Soap']},
    tank:{label:'Tank', hp:150, speed:2, weapon:'Axe', damage:20, cost:1200, abilities:['Medkit','Earthquake']},
    trapper:{label:'Trapper', hp:80, speed:7, weapon:'Bow', damage:25, rate:1, range:30, cost:2000, abilities:['Mine','Trap']},
    builder:{label:'Builder',hp:100,speed:5,weapon:'UZI',damage:6,rate:4,capacity:20,reload:1.5,range:20,cost:500,abilities:['Wooden Barricades','Turret']},
    engineer:{label:'Engineer', hp:120, speed:4, weapon:'Assault Rifle', damage:6, rate:6, capacity:30, reload:2, range:40, cost:3000, abilities:['Tesla Coil','Wall']}
  };
  let classId = 'soldier';
  let kit = classes.soldier;
  let tank = false;
  let rounds = 12;
  let reloadUntil = 0;
  let medkitFinish = 0;
  const ammoHud = document.querySelector('#ammo-status');
  const reloadHud = document.querySelector('#reload-hud');
  const reloadMeter = document.querySelector('#reload-meter');
  const soundSetting = document.querySelector('#sound-setting');
  const graphicsSetting = document.querySelector('#graphics-setting');
  const mouseSetting = document.querySelector('#mouse-setting');
  const settingsKey = 'burgerblox:bongo-settings:v1';
  let audioContext;
  try {
    const settings = JSON.parse(localStorage.getItem(settingsKey));
    if (settings) {
      soundSetting.checked = Boolean(settings.sound);
      graphicsSetting.value = settings.graphics;
      mouseSetting.value = settings.mouse;
    }
  } catch {}
  for (const control of [soundSetting,graphicsSetting,mouseSetting]) control.addEventListener('change', () => {
    try { localStorage.setItem(settingsKey,JSON.stringify({sound:soundSetting.checked,graphics:graphicsSetting.value,mouse:mouseSetting.value})); } catch {}
    resize();
  });
  function effectSound(frequency, length = 0.12) {
    if (!soundSetting.checked || !window.AudioContext) return;
    try {
      audioContext ??= new window.AudioContext();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      const tone = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(frequency,now);
      tone.frequency.exponentialRampToValueAtTime(frequency / 2,now + length);
      gain.gain.setValueAtTime(0.055,now);
      gain.gain.exponentialRampToValueAtTime(0.001,now + length);
      tone.connect(gain);gain.connect(audioContext.destination);
      tone.start();tone.stop(now + length);
    } catch {}
  }
  const devices = [];
  const bow = new T.Group();
  const rifle = new T.Group();
  rightArm.add(bow, rifle);
  shape(bow, new T.TorusGeometry(0.35, 0.045, 4, 10, Math.PI), 0x9b622f, 0, 0.12, -0.5, 1, 1, 1).rotation.z = Math.PI / 2;
  box(bow, 0xe7dcb3, 0, 0.12, -0.49, 0.035, 0.7, 0.035);
  box(rifle,0x444c4a,0,0.07,-0.69,0.17,0.17,0.72);
  box(rifle,0x242c2b,0,0.11,-1.12,0.08,0.08,0.25);
  box(rifle,0x4c5b40,0,-0.09,-0.64,0.13,0.24,0.16);
  const uzi=new T.Group();
  rightArm.add(uzi);
  box(uzi,0x33343b,0,.08,-.63,.24,.22,.45);
  box(uzi,0x22232a,0,.08,-.91,.12,.12,.18);
  box(uzi,0x292a2d,0,-.12,-.55,.16,.29,.17);
  box(uzi,0x45434a,0,.22,-.56,.08,.07,.24);
  box(uzi,0xe4a42a,.126,.085,-.61,.02,.09,.16);
  bow.visible = rifle.visible = uzi.visible = false;
  const outfits = {};
  const helmetDome = new T.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const helmetBrim = new T.CylinderGeometry(1, 1, 1, 10);
  function outfit(id, color, trim) {
    const group = new T.Group();
    torso.add(group);
    outfits[id] = group;
    shape(group, body, color, 0, 1.12, 0.06, 0.44, 0.47, 0.34);
    box(group,trim,0,0.86,0.045,0.75,0.12,0.49);
    return group;
  }
  function helmet(group, cap, brim) {
    shape(group,helmetDome,cap,0,2.06,-0.10,0.48,0.27,0.44);
    shape(group,helmetBrim,brim,0,2.065,-0.12,0.52,0.08,0.47);
  }
  const christmasSkin = () => globalThis.burgerChristmasSkins?.active('soldier') ?? false;
  const gingerGear = outfit('ginger',0x92502d,0xfff0d7);
  helmet(gingerGear,0xab6440,0xfff0d7);
  for (const side of [-1,1]) {
    const icing = shape(gingerGear,new T.TorusGeometry(.062,.014,5,11),0xfff0d7,side*.3,1.91,-.365,1,1,1);
    icing.rotation.y = side*-.23;
    box(gingerGear,0xfff0d7,side*.25,1.19,-.24,.045,.36,.065).rotation.z = side*.16;
  }
  for(const y of [1.01,1.17,1.33]) shape(gingerGear,rock,0xf33e4e,0,y,-.285,.053,.053,.04);
  const cookieColors = new Map([
    [0xe59b8c,0xa65f34],[0xf5ada0,0xb77241],[0xb96561,0x854925],
    [0xe39788,0xad6a3b],[0xc77a70,0x9b5733],[0x513b37,0x66371f],
    [0xe69b91,0xaa6234],[0xd8897e,0xa86436],
  ]);
  const cookieMeshes = [];
  pig.traverse(mesh => {
    const color = mesh.material?.color?.getHex();
    if (!cookieColors.has(color)) return;
    const original = mesh.material;
    const alternate = original.clone();
    alternate.color.setHex(cookieColors.get(color));
    cookieMeshes.push({mesh,original,alternate});
  });
  const soldierGear = outfit('soldier',0x53563b,0x353628);
  helmet(soldierGear,0x6a6946,0x4f4e34);
  box(soldierGear,0x8e8355,0,1.22,-0.28,0.13,0.57,0.06).rotation.z = -0.55;
  for (const x of [-0.24,0,0.24]) box(soldierGear,0x82744d,x,0.94,-0.27,0.18,0.23,0.12);
  box(soldierGear,0x434630,0,1.2,0.34,0.38,0.47,0.18);

  const alienGear=outfit('alien',0x375681,0x243b59);
  shape(alienGear,body,0x95d675,0,1.93,-.12,.41,.49,.35);
  box(alienGear,0x394765,0,1.37,.32,.54,.49,.29);
  box(alienGear,0x8be4dd,0,1.23,-.28,.19,.16,.07);
  for(const side of [-1,1]){
    shape(alienGear,body,0x1d2634,side*.198,2.01,-.405,.133,.188,.075).rotation.z=side*-.27;
    shape(alienGear,rock,0xe3fff5,side*.18,2.065,-.475,.045,.06,.02);
    box(alienGear,0x6da856,side*.23,2.33,-.1,.063,.34,.06).rotation.z=side*-.39;
    shape(alienGear,rock,0xa9f4b0,side*.29,2.49,-.1,.087,.09,.085);
  }
  const spaceGuns=[rightArm,leftArm].map((arm,index)=>{
    const gun=new T.Group();
    arm.add(gun);
    gun.position.set(index?-.055:0,index?-.46:-.1,index?-.11:-.47);
    box(gun,0x384759,0,.066,-.12,.17,.14,.35);
    box(gun,0x9cadbd,0,.08,-.28,.115,.10,.21);
    box(gun,0x67edcf,0,.155,-.15,.095,.044,.23);
    const muzzle=shape(gun,rock,0x70ffe5,0,.08,-.405,.13,.115,.2);
    muzzle.material=new T.MeshBasicMaterial({color:0x9effe4});
    muzzle.visible=false;
    return {gun,muzzle};
  });
  const pirateGear=outfit('pirate',0x783044,0x392724);
  shape(pirateGear,helmetDome,0x312a38,0,2.14,-.07,.5,.26,.4);
  const brim=shape(pirateGear,new T.CylinderGeometry(1,1,1,3),0x2a2330,0,2.19,-.09,.65,.16,.52);
  brim.rotation.y=Math.PI;
  box(pirateGear,0xddb46d,0,2.18,-.43,.57,.055,.05);

  const strap=shape(pirateGear,new T.TorusGeometry(.35,.023,4,14),0x34252a,0,1.94,-.13,1.17,1.1,1);
  strap.rotation.x=Math.PI/2-.16;
  const patch=shape(pirateGear,rock,0x232029,-.29,1.92,-.39,.11,.09,.055);
  patch.rotation.z=.15;
  for(const side of [-1,1]){
    box(pirateGear,0x9e4653,side*.19,1.32,-.252,.12,.33,.06).rotation.z=side*.29;
    box(pirateGear,0x632639,side*.25,.73,.11,.26,.54,.45).rotation.z=side*.19;
  }
  box(pirateGear,0xc79950,0,.86,-.23,.20,.14,.07);
  box(pirateGear,0x3c2b27,0,.86,-.273,.115,.072,.022);
  const holsteredPistol=new T.Group();
  pirateGear.add(holsteredPistol);
  holsteredPistol.position.set(.39,.8,.025);
  holsteredPistol.rotation.z=-.2;
  box(holsteredPistol,0x543a2d,.025,-.09,0,.17,.34,.23);
  box(holsteredPistol,0x42454d,.09,.09,-.01,.12,.13,.12);
  box(holsteredPistol,0x73503b,.095,.15,.07,.12,.21,.115).rotation.x=.6;

  const hookHand=new T.Group();
  leftArm.add(hookHand);
  const cuff=new T.CylinderGeometry(.13,.11,.15,8);
  shape(hookHand,cuff,0xa98351,-.055,-.45,-.03,1,1,1);
  const hook=shape(hookHand,new T.TorusGeometry(.11,.032,5,12,Math.PI*1.52),0xd3d9db,-.115,-.62,-.03,1,1,1);
  hook.rotation.z=.04;

  const pegLeg=new T.Group();
  const replacedLeg=legs[0];
  const standardLegParts=[...replacedLeg.children];
  replacedLeg.add(pegLeg);
  box(pegLeg,0x50313b,0,-.17,0,.245,.35,.245);
  shape(pegLeg,new T.CylinderGeometry(.115,.062,.5,7),0x9e673a,0,-.59,.015,1,1,1);
  shape(pegLeg,new T.CylinderGeometry(.121,.12,.075,7),0x775742,0,-.36,.015,1,1,1);
  shape(pegLeg,new T.CylinderGeometry(.069,.07,.065,7),0x53463e,0,-.82,.015,1,1,1);

  const cutlass=new T.Group();
  rightArm.add(cutlass);
  box(cutlass,0x775031,0,-.12,-.49,.082,.08,.23);
  shape(cutlass,new T.TorusGeometry(.10,.024,5,11,Math.PI),0xe0ad54,0,-.1,-.62,1,1,1).rotation.x=Math.PI/2;
  const blade=new T.Shape();
  blade.moveTo(-.055,0);
  blade.lineTo(.055,0);
  blade.quadraticCurveTo(.12,.33,.30,.70);
  blade.quadraticCurveTo(.07,.61,-.025,.40);
  blade.closePath();
  const cutlassBlade=shape(cutlass,new T.ExtrudeGeometry(blade,{depth:.027,bevelEnabled:false,curveSegments:5}),0xc8d7dc,0,-.105,-.61,1,1,1);
  cutlassBlade.rotation.x=-Math.PI/2;
  shape(pirateGear,rock,0x448958,.49,1.66,.08,.17,.28,.14);
  shape(pirateGear,rock,0xcf503e,.50,1.88,.02,.15,.15,.14);
  shape(pirateGear,rock,0xfbc45d,.50,1.85,-.13,.089,.061,.092);
  shape(pirateGear,rock,0x292333,.57,1.92,-.072,.035,.038,.034);
  shape(pirateGear,rock,0x387a9b,.51,1.43,.23,.09,.28,.077).rotation.x=.55;

  const tankGear = outfit('tank',0x403b3b,0x251f21);
  shape(tankGear,helmetBrim,0x6e4836,0,2.03,-0.12,0.45,0.14,0.39);
  box(tankGear,0x9ca1a7,0,0.85,-0.26,0.22,0.17,0.09);
  box(tankGear,0x4c494d,0,0.85,-0.313,0.12,0.08,0.025);
  for (const side of [-1,1]) {
    const plate = box(tankGear,0x60616b,side*0.43,1.47,0.02,0.32,0.2,0.48);
    plate.rotation.z = side * -0.25;
    shape(tankGear,ear,0xbab4b1,side*0.49,1.64,-0.09,0.1,0.22,0.1);
  }
  box(tankGear,0x67636a,0,1.19,0.35,0.51,0.57,0.14);

  const trapperGear = outfit('trapper',0x845537,0x533627);
  const hood = new T.TorusGeometry(0.35,0.10,5,12,Math.PI);
  shape(trapperGear,hood,0x52603a,0,1.86,-0.25,1.22,1.23,1.3);
  shape(trapperGear,helmetDome,0x3c4b31,0,1.98,0.06,0.46,0.35,0.29);
  shape(trapperGear,body,0x4c5a35,0,1.49,-0.02,0.46,0.15,0.35);
  box(trapperGear,0x51331f,0.28,1.25,0.38,0.20,0.69,0.20).rotation.z = -0.30;
  for (const x of [0.20,0.30,0.40]) {
    box(trapperGear,0xc39561,x,1.62,0.40,0.035,0.52,0.035).rotation.z = -0.30;
    box(trapperGear,0xd3c0aa,x+0.07,1.85,0.40,0.07,0.11,0.06);
  }

  const builderGear=outfit('builder',0xb83b35,0x633f2a);
  helmet(builderGear,0xffc12d,0xe8a01d);
  box(builderGear,0x593c2f,0,2.185,-.18,.82,.10,.32);
  for(const side of [-1,1]){
    shape(builderGear,helmetBrim,0x3d3538,side*.19,2.19,-.47,.154,.08,.154).rotation.x=Math.PI/2;
    shape(builderGear,helmetBrim,0x9bacc0,side*.19,2.19,-.517,.108,.03,.108).rotation.x=Math.PI/2;
    box(builderGear,0x805131,side*.22,1.27,-.28,.13,.42,.10);
    box(builderGear,0xf5b81c,side*.22,1.19,-.341,.15,.105,.034);
    box(builderGear,0xb97831,side*.36,.87,-.22,.23,.28,.17);
  }
  box(builderGear,0x765037,0,1.11,-.29,.50,.38,.12);
  box(builderGear,0x9b6a48,0,1.03,-.365,.28,.18,.035);
  box(builderGear,0x56351e,0,.86,0,.82,.12,.56);
  box(builderGear,0xd0bc9a,0,.86,-.30,.18,.16,.055);
  box(builderGear,0x493729,0,.86,-.332,.10,.08,.016);
  box(builderGear,0xa9a6a0,-.29,1.02,-.344,.075,.33,.06).rotation.z=-.32;
  box(builderGear,0xa9a6a0,-.34,1.17,-.344,.14,.09,.065).rotation.z=-.32;
  box(builderGear,0xbb7b29,.29,1.15,.34,.38,.49,.20);
  const builderClothing=[];
  for(const leg of legs){
    const trousers=new T.Group();leg.add(trousers);builderClothing.push(trousers);
    box(trousers,0x78503a,0,-.33,0,.25,.67,.25);
    box(trousers,0x9b6b45,0,-.63,0,.27,.12,.27);
  }
  const leftSleeve=new T.Group(),rightSleeve=new T.Group();
  leftArm.add(leftSleeve);rightArm.add(rightSleeve);builderClothing.push(leftSleeve,rightSleeve);
  box(leftSleeve,0xb83b35,-.055,-.12,-.025,.21,.29,.22);
  box(rightSleeve,0xb83b35,0,-.13,-.095,.23,.25,.27);
  for(const group of builderClothing)group.visible=false;

  const engineerGear = outfit('engineer',0xd16f27,0x563d2e);
  helmet(engineerGear,0xe6a638,0xf5c54e);
  for (const side of [-1,1]) {
    const mount = shape(engineerGear,helmetBrim,0x574537,side*0.15,2.17,-0.46,0.13,0.07,0.13);
    mount.rotation.x = Math.PI / 2;
    shape(engineerGear,helmetBrim,0x99a5b3,side*0.15,2.17,-0.503,0.092,0.021,0.092).rotation.x = Math.PI / 2;
  }
  for (const side of [-1,1]) box(engineerGear,0xffd568,0,1.00,side*0.30,0.63,0.085,0.055);
  box(engineerGear,0x746e69,0.2,1.24,-0.295,0.08,0.32,0.07).rotation.z = -0.30;

  const boxingGear = new T.Group();
  torso.add(boxingGear);
  outfits.boxer = boxingGear;
  box(boxingGear,0xbe353a,0,0.87,0.02,0.64,0.27,0.47);
  box(boxingGear,0xffeee0,0,0.97,-0.23,0.62,0.075,0.06);
  const glove = new T.Group();
  const offGlove = new T.Group();
  rightArm.add(glove);
  leftArm.add(offGlove);
  shape(glove,body,0xe54237,0,-0.08,-0.57,0.19,0.18,0.24);
  shape(offGlove,body,0xe54237,-0.05,-0.47,-0.085,0.19,0.18,0.20);
  box(glove,0xf5c4a4,0,-0.09,-0.38,0.22,0.16,0.065);
  box(offGlove,0xf5c4a4,-0.045,-0.33,-0.075,0.22,0.075,0.20);

  const janitorGear = outfit('janitor',0x405579,0x4d352b);
  shape(janitorGear,helmetDome,0x425478,0,2.035,-0.08,0.43,0.19,0.41);
  shape(janitorGear,helmetBrim,0x2d3b5a,0,2.03,-0.35,0.43,0.06,0.29);
  box(janitorGear,0x7890ad,-0.16,1.37,-0.29,0.09,0.32,0.06);
  box(janitorGear,0x7890ad,0.16,1.37,-0.29,0.09,0.32,0.06);
  box(janitorGear,0xe3b654,0.11,1.18,-0.30,0.16,0.10,0.045);
  const broom = new T.Group();
  rightArm.add(broom);
  broom.position.set(0,-0.1,-0.45);
  box(broom,0x9c6636,0,0,0,0.065,1.4,0.065);
  box(broom,0x5d7396,0,-0.70,0,0.28,0.09,0.16);
  for (let i=-2;i<=2;i++) {
    box(broom, i%2 ? 0xb48e4b : 0xe7bd68,i*0.058,-0.84,0,0.06,0.25,0.135).rotation.z = i * 0.06;
  }
  let dodgeUntil = 0;
  let meleePoseUntil = 0;
  let uppercutPoseUntil = 0;
  let leftPunch = false;
  let soap = null;

  const santaGear = outfit('santa',0xb42b32,0x392740);
  shape(santaGear,helmetBrim,0xffeee0,0,2.045,-0.10,0.46,0.11,0.43);
  const santaHat = shape(santaGear,ear,0xc93232,0.07,2.27,-0.09,0.42,0.50,0.39);
  santaHat.rotation.z = -0.27;
  shape(santaGear,body,0xfff3e8,0.17,2.53,-0.09,0.11,0.11,0.11);
  box(santaGear,0xffeee0,0,1.18,-0.30,0.095,0.45,0.07);
  box(santaGear,0xf3c863,0,0.91,-0.26,0.18,0.14,0.08);
  shape(santaGear,body,0x754533,0,1.23,0.40,0.44,0.52,0.28);
  box(santaGear,0xc19261,0,1.60,0.48,0.19,0.08,0.11);
  const launcher = new T.Group();
  rightArm.add(launcher);
  shape(launcher,helmetBrim,0x6a9fbe,0,0.08,-0.68,0.20,0.64,0.20).rotation.x = Math.PI/2;
  shape(launcher,helmetBrim,0xeafaff,0,0.08,-1.02,0.23,0.09,0.23).rotation.x = Math.PI/2;
  shape(launcher,helmetBrim,0x3e5e70,0,0.08,-1.07,0.15,0.02,0.15).rotation.x = Math.PI/2;
  const reloadBall = shape(torso,body,0xeefdff,0,0,0,0.14,0.14,0.14);
  reloadBall.visible = false;
  const reloadMagazine = box(torso,0x44464b,0,0,0,0.12,0.25,0.14);
  reloadMagazine.visible = false;
  const giftTravelSeconds = 0.25;
  const giftScale = 4;
  const giftModel = new T.Group();
  giftModel.scale.setScalar(giftScale);
  scene.add(giftModel);
  box(giftModel,0xbb343e,0,0,0,0.44,0.4,0.44);
  box(giftModel,0xffd770,0,0,0,0.105,0.415,0.445);
  box(giftModel,0xffd770,0,0,0,0.445,0.415,0.105);
  giftModel.visible = false;
  const snowball = shape(scene,body,0xeefdff,0,0,0,0.13,0.13,0.13);
  snowball.visible = false;
  const reindeer = new T.Group();
  scene.add(reindeer);
  shape(reindeer,body,0xaa724c,0,0.62,0,0.36,0.28,0.54);
  shape(reindeer,body,0x9c6846,0,0.88,-0.46,0.22,0.31,0.22);
  shape(reindeer,body,0xbe302f,0,0.83,-0.69,0.09,0.08,0.09);
  const deerLegs = [];
  for (const sign of [-1,1]) {
    box(reindeer,0x73543d,sign*0.15,1.24,-0.44,0.065,0.42,0.06).rotation.z = -sign*0.32;
    box(reindeer,0x73543d,sign*0.20,1.31,-0.44,0.16,0.055,0.06);
    for (const z of [-0.31,0.30]) deerLegs.push(box(reindeer,0x8c593e,sign*0.21,0.32,z,0.075,0.48,0.08));
  }
  reindeer.visible = false;
  let gift = null;
  let rush = null;
  let snowTrail = null;


  // Caveman: shared low-poly meshes, single companion per round.
  const hideGear=outfit('caveman',0xc68642,0x542e1b);
  for(let i=0;i<9;i++) shape(hideGear,rock,0x522d22,Math.sin(i*2.4)*.31, .94+i*.048,-.24,.063,.045,.045);
  for(let i=-3;i<=3;i++) shape(hideGear,rock,0x57321e,i*.113,2.06-Math.abs(i)*.041,.01,.17,.22,.35);
  box(hideGear,0xffefd2,.26,2.22,0,.49,.068,.07).rotation.z=.34;
  for(const side of [-1,1])shape(hideGear,rock,0xffefd2,.26+side*.22,2.22+side*.08,0,.08,.08,.08);
  const sling=new T.Group(); rightArm.add(sling);sling.visible=false;
  box(sling,0x724022,0,.08,-.55,.09,.38,.09);
  for(const side of [-1,1]){
    box(sling,0xa05d28,.105*side,.35,-.55,.08,.34,.08).rotation.z=-side*.64;
    box(sling,0xffda73,.1*side,.48,-.41,.03,.03,.35).rotation.y=-side*.62;
  }
  shape(sling,rock,0x56514c,0,.48,-.27,.1,.1,.1);
  const beast=new T.Group(),skull=new T.Group(),feet=[];
  scene.add(beast);beast.visible=false;beast.add(skull);skull.position.set(0,1.76,-1.16);
  shape(beast,rock,0x76432b,0,1.58,.2,1.26,1.22,1.75);
  box(beast,0x572c1c,0,2.61,.12,1.38,.22,1.22);
  box(beast,0xca7936,0,2.75,.12,1.18,.1,1.04);
  shape(skull,rock,0x985732,0,.17,-.28,1.01,1.03,.86);
  for(const side of [-1,1]){
    shape(skull,rock,0x653724,side*.95,.18,-.12,.43,.75,.32);
    shape(skull,rock,0x241815,side*.46,.3,-1,.1,.12,.1);
    shape(skull,rock,0xffe6aa,side*.5,.34,-1.078,.033,.036,.035);
    for(let i=0;i<6;i++){
      const angle=i*.34-.42;
      const tusk=box(skull,0xfff0c1,side*(.56+.06*i),-.5+.68*(1-Math.cos(angle)), -1.25-.68*Math.sin(angle),.21-i*.027,.21-i*.027,.32);
      tusk.rotation.x=angle;tusk.rotation.y=-side*.22;
    }
    for(const z of [-.68,1]){
      const foot=new T.Group();beast.add(foot);foot.position.set(.66*side,1.12,z);
      box(foot,0x6d3924,0,-.52,0,.55,1.16,.64);box(foot,0x49332a,0,-1,0,.61,.23,.69);feet.push(foot)
    }
  }
  for(let i=0;i<6;i++)shape(skull,rock,0x8c4b2d,0,.04-i*.24,-1.01-i*.061,.29-i*.016,.27,.25);
  const pebble=shape(scene,rock,0x756f69,0,0,0,1,1,1);pebble.visible=false;
  let mammoth=null,riding=false,charged=false,stoneFlight=null;
  function caveMount(){
    if(!mammoth){
      if(enemyTime<grenadeReady)return;
      mammoth={hp:200,ready:0,walk:0};beast.visible=true;beast.position.copy(position);beast.rotation.y=yaw;
      for(let i=0;i<8;i++){const a=yaw+i*Math.PI/4,x=position.x-1.95*Math.sin(a),z=position.z-1.95*Math.cos(a);
        if(Math.max(Math.abs(x),Math.abs(z))<mapEdge&&clearPath(position.x,position.z,x,z,3)){beast.position.set(x,groundAt(x,z),z);break}}
      grenadeReady=enemyTime+abilityCooldown(22);return
    }
    if(riding){riding=false;return}
    const p=beast.position;
    if(position.distanceTo(p)<=2.5&&clearPath(position.x,position.z,p.x,p.z,3)){position.copy(p);riding=true;velocity.set(0,0);vertical=0}
  }
  function tuskSwing(){
    if(!mammoth||mammoth.ready>enemyTime)return;
    mammoth.ready=enemyTime+2;const p=beast.position;effectSound(88,.18);
    for(const e of [...bongos]){
      const q=e.model.position,dx=q.x-p.x,dz=q.z-p.z;
      if(Math.hypot(dx,dz)<=3.4&&Math.abs(q.y-p.y)<2.5&&-Math.sin(beast.rotation.y)*dx-Math.cos(beast.rotation.y)*dz>=-.12&&clearPath(p.x,p.z,q.x,q.z,4))damageBongo(e,10)
    }
  }
  function updateCave(dt){
    if(stoneFlight){const t=Math.min(1,(enemyTime-stoneFlight.time)/.18);pebble.position.lerpVectors(stoneFlight.from,stoneFlight.to,t);pebble.rotation.x+=dt*14;if(t>=1){stoneFlight=null;pebble.visible=false}}
    if(!mammoth)return;
    const p=beast.position,old=p.clone();
    if(riding){p.copy(position);beast.rotation.y=yaw}
    else{
      let target=null,dist=16;
      for(const e of bongos){const q=e.model.position,d=p.distanceTo(q);if(d<dist&&clearPath(p.x,p.z,q.x,q.z,16)){target=q;dist=d}}
      const q=target||position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
      if(d>.05)beast.rotation.y=Math.atan2(-dx,-dz);
      if(target&&dist<=3.2)tuskSwing();
      if(d>(target?2.45:2)){const x=p.x+dx/d*dt*2,z=p.z+dz/d*dt*2;
        if(!enemyBlocked(x,p.z))p.x=x;if(!enemyBlocked(p.x,z))p.z=z;p.y=groundAt(p.x,p.z)}
    }
    mammoth.walk+=old.distanceTo(p)*3.3;
    feet.forEach((f,i)=>f.rotation.x=Math.sin(mammoth.walk)*(i===0||i===3?.34:-.34));
    const t=Math.max(0,(mammoth.ready-enemyTime-1.4)/.6);
    skull.rotation.x=.54*Math.sin(t*Math.PI);skull.rotation.y=.6*Math.sin(t*2*Math.PI);
  }
  function fireStone(){
    const big=charged;charged=false;const scale=big?.66:.125;pebble.scale.setScalar(scale);
    const from=position.clone();from.y+=1.55;
    let end=primaryRange()+camera.position.distanceTo(position);
    for(const b of bounds)if(shotRay.ray.intersectBox(b,impact))end=Math.min(end,impact.distanceTo(camera.position));
    const hits=[];
    for(const e of bongos){
      e.model.updateWorldMatrix(true,true);
      const h=shotRay.intersectObject(e.model,true)[0];
      if(h&&h.distance<end&&h.point.distanceTo(position)<=primaryRange())hits.push([h.distance,e])
    }
    hits.sort((a,b)=>a[0]-b[0]);const power=primaryMultiplier();
    for(const [d,e] of hits){hitWithWeapon(e,(big?50:18)*power);if(!big){end=d;break}}
    stoneFlight={time:enemyTime,from,to:shotRay.ray.at(end,new T.Vector3())};pebble.visible=true;pebble.position.copy(from)
  }

  function showClassGear(id) {
    sling.visible=id==='caveman';
    const ginger = id === 'soldier' && christmasSkin();
    for (const [key, group] of Object.entries(outfits)) group.visible = key === (ginger ? 'ginger' : id);
    const isPirate=id==='pirate';
    const isAlien=id==='alien';
    for(const part of pigHead)part.visible=!isAlien;
    pigTail.visible=!isAlien;
    for(const {gun,muzzle} of spaceGuns){gun.visible=isAlien;muzzle.visible=false;}
    handgun.visible = id === 'soldier' && !ginger;
    cutlass.visible=holsteredPistol.visible=hookHand.visible=pegLeg.visible=isPirate;
    leftHoof.visible=!isPirate;
    for(const part of standardLegParts)part.visible=!isPirate;
    candyGun.visible = ginger;
    for (const {mesh,original,alternate} of cookieMeshes) mesh.material = ginger ? alternate : original;
    axe.visible = id === 'tank';
    bow.visible = id === 'trapper';
    rifle.visible = id === 'engineer';
    uzi.visible = id === 'builder';
    for(const group of builderClothing)group.visible=id==='builder';
    glove.visible = offGlove.visible = id === 'boxer';
    broom.visible = id === 'janitor';
    launcher.visible = id === 'santa';
  }
  let medkitReady = 0;
  let quakeReady = 0;
  let swingUntil = 0;
  let blastSize = 6;
  const grenadeModel = shape(scene, rock, 0x6a873f, 0, 0, 0, 0.19, 0.23, 0.19);
  const chocolate = new T.Group();
  grenadeModel.add(chocolate);
  shape(chocolate,rock,0x592931,0,0,0,1.04,1.04,1.04);
  shape(chocolate,new T.TorusGeometry(.90,.09,5,12),0xffd17c,0,0,0,1,1,1).rotation.x = 1.57;
  const greenGrenade = grenadeModel.material;
  const invisibleGrenade = new T.MeshBasicMaterial({visible:false});
  grenadeModel.visible = false;
  const blast = new T.Mesh(new T.RingGeometry(0.82, 1, 40), new T.MeshBasicMaterial({
    color: 0xffc36a, transparent: true, depthWrite: false, side: T.DoubleSide
  }));
  blast.rotation.x = -Math.PI / 2;
  blast.visible = false;
  scene.add(blast);
  const blastRadius = 5;
  const shotRay = new T.Raycaster();
  const impact = new T.Vector3();
  const bounds = obstacles.map(o => new T.Box3(
    new T.Vector3(o.left, o.bottom, o.near), new T.Vector3(o.right, o.height, o.far)
  ));

  const bongos = [];
  const bongoTypes = [
    { name:'Lila', suit:0xa260ca, hair:0x602e83, lips:0xe1a1be, hp:40, speed:3.4, bite:10, size:1, salami:3 },
    { name:'Grön', suit:0x6f984b, hair:0x4c362a, lips:0xd8988e, hp:70, speed:2.1, bite:15, size:1.35, salami:5 },
    { name:'Ljusblå', suit:0x92d2ed, hair:0x4c78ad, lips:0xd894a1, hp:30, speed:5.6, bite:5, size:0.72, salami:2 },
    { name:'Svart', suit:0x282630, hair:0x15141c, lips:0xc56d81, hp:200, speed:1.1, bite:20, size:2.5, salami:10 },
    { name:'Vit', suit:0xf5ecd9, hair:0xe2e4ff, lips:0xd48798, hp:50, speed:4.7, bite:15, size:1, salami:5 },
    { name:'Mega Bongo', suit:0xffffff, hair:0xc5cfe3, lips:0xea899f, hp:1000, speed:1.35, bite:40, size:6, salami:100 }
  ];
  const wolfTypes = [
    { name:'Mini Werewolf', hp:40, bite:10, speed:6.7, nightSpeed:6.7, size:1, salami:5 },
    { name:'Normal Werewolf', hp:50, bite:20, speed:4.7, nightSpeed:5.7, size:1.5, salami:10 },
    { name:'Big Werewolf', hp:80, bite:25, speed:3.4, nightSpeed:4.7, size:2.5, salami:15 }
  ].map(type=>({...type,suit:0x70747b,hair:0x34363e,lips:0x9e6d76}));
  const waves = [
    [10],[15],[20],[25],[22,8],[25,10],[28,12],[31,14],[34,16],
    [30,15,10],[32,16,12],[34,17,14],[36,18,16],[38,19,18],
    [35,20,20,5],[37,21,21,6],[39,22,22,7],[41,23,23,8],[43,24,24,9],
    [45,25,25,10],[47,26,26,11],[49,27,27,12],[51,28,28,13],[53,29,29,14],[0,0,0,0,50,1]
  ];
  const milestones = {5:25,10:50,15:75,20:100,25:250};
  const progressKey = 'burgerblox:bongo-progress:v1';
  const progress = { salami:0, kills:0, matches:0, bestWave:0, santa:false, boxer:false, janitor:false, tank:false, trapper:false, builder:false, engineer:false, pirate:false, alien:false };
  try { Object.assign(progress, JSON.parse(localStorage.getItem(progressKey))); } catch {}
  const salamiHud = document.querySelector('#salami-status');
  const boosterButton=document.querySelector('#activate-salami-boost');
  const boosterStatus=document.querySelector('#salami-boost-status');
  const adventKey='burgerblox:advent:2026';
  function adventBongoState(){
    try{
      const data=JSON.parse(localStorage.getItem(adventKey));
      return Array.isArray(data?.days)?data:null;
    }catch{return null;}
  }
  async function updateAdventBongo(change,isCurrent=()=>true){
    const run=()=>{
      const state=adventBongoState();
      if(!isCurrent()||!state||!change(state))return false;
      localStorage.setItem(adventKey,JSON.stringify(state));
      return true;
    };
    try{return navigator.locks?await navigator.locks.request(adventKey+':claim',run):run();}
    catch{return false;}
  }
  const remainingMegaChoices=()=>{
    const state=adventBongoState();
    return state?.days.includes(21)?Math.max(0,3-(state.bongoMegaSpent??0)):0;
  };
  const boostRemaining=()=>Math.max(0,(adventBongoState()?.bongoSalamiBoostUntil??0)-Date.now());
  const salamiMultiplier=()=>boostRemaining()>0?2:1;
  function boosterSeason(){
    const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    return day>='2026-12-15'&&day<='2026-12-24';
  }
  function updateBooster(){
    const state=adventBongoState();
    boosterButton.hidden=!state?.days.includes(15)||Boolean(state.bongoSalamiBoostUntil)||!boosterSeason();
    const seconds=Math.ceil(boostRemaining()/1000);
    boosterStatus.hidden=!seconds;
    boosterStatus.textContent=seconds?'· 2× '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'';
  }
  boosterButton.addEventListener('click',async()=>{
    await updateAdventBongo(state=>{
      if(!state.days.includes(15)||state.bongoSalamiBoostUntil||!boosterSeason())return false;
      state.bongoSalamiBoostUntil=Date.now()+300000;
      return true;
    });
    updateBooster();
  });
  setInterval(updateBooster,1000);
  updateBooster();
  const progressHud = document.querySelector('#progress-status');
  if(!classPicker.querySelector('option[value="caveman"]')){
    classPicker.add(new Option('Caveman · Slingshot','caveman'));
    const caveBuy=document.createElement('button');caveBuy.type='button';caveBuy.dataset.buyClass='caveman';caveBuy.textContent='Caveman · 1 100 Salami';
    document.querySelector('[data-buy-class="janitor"]').after(caveBuy);
  }
  const buyButtons = [...document.querySelectorAll('[data-buy-class]')];
  const builderSelect=document.querySelector('#builder-select');
  const builderDetails=document.querySelector('#builder-details');
  builderSelect.onclick=()=>{
    if(!progress.builder||classPicker.disabled)return;
    classPicker.value='builder';
    showSelection();
  };
  function saveProgress() {
    try {
      // Preserve a gift already saved by another open Bongo tab.
      if (!progress.adventSalami9) try {
        const saved = JSON.parse(localStorage.getItem(progressKey));
        if (saved?.adventSalami9 === true) {
          progress.salami += 200;
          progress.adventSalami9 = true;
        }
      } catch {} // Keep saving even if an old record cannot be parsed.
      mergeJulfridBongo(JSON.parse(localStorage.getItem(progressKey)));
      localStorage.setItem(progressKey, JSON.stringify(progress));
    } catch {}
    renderProgress();
  }
  function renderProgress() {
    salamiHud.textContent = progress.salami;
    progressHud.textContent = 'Bästa våg: ' + progress.bestWave + ' · Bongos: ' + progress.kills + ' · Matcher: ' + progress.matches;
    builderSelect.hidden=!progress.builder;
    for (const button of buyButtons) {
      const id = button.dataset.buyClass;
      button.hidden = Boolean(progress[id]);
      button.disabled = progress.salami < classes[id].cost;
    }
  }
  for (const button of buyButtons) button.addEventListener('click', () => {
    const id = button.dataset.buyClass;
    if (progress[id] || progress.salami < classes[id].cost) return;
    progress.salami -= classes[id].cost;
    progress[id] = true;
    classPicker.value = id;
    saveProgress();
    showSelection();
  });
  const selectedHud = document.querySelector('#selection-status');
  const decemberDate = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',month:'numeric',day:'numeric'});
  function santaSeason(now = new Date()) {
    const parts = Object.fromEntries(decemberDate.formatToParts(now).map(part => [part.type,Number(part.value)]));
    return parts.month === 12 && parts.day <= 25;
  }
  function syncSantaGift() {
    if (progress.santa) return;
    try {
      const calendar = JSON.parse(localStorage.getItem('burgerblox:advent:2026'));
      if (calendar?.days?.includes(5)) { progress.santa = true; saveProgress(); }
    } catch {}
  }
  function mergeJulfridBongo(saved){
    for(const [day,amount] of [[13,500],[20,1000],[24,0]]){
      const receipt='julfridDay'+day;
      if(!saved?.[receipt]||progress[receipt])continue;
      progress[receipt]=saved[receipt];
      progress.salami+=amount;
      if(day===24&&classes[saved[receipt]])progress[saved[receipt]]=true;
    }
  }
  function collectJulfridBongo(){
    const grant=()=>{
      const state=adventBongoState();
      if(!state)return;
      try{
        const saved=JSON.parse(localStorage.getItem(progressKey));
        mergeJulfridBongo(saved);
        let changed=false;
        for(const [day,amount] of [[13,500],[20,1000],[24,0]]){
          const receipt='julfridDay'+day;
          if(!state.days.includes(day)||progress[receipt])continue;
          if(day===24&&classes[state.grandBongoClass])progress[state.grandBongoClass]=true;
          progress[receipt]=day===24?(state.grandBongoClass||true):true;
          progress.salami+=amount;
          changed=true;
        }
        if(changed)saveProgress();
        else renderProgress();
      }catch{}
    };
    if(navigator.locks)navigator.locks.request(progressKey+':julfrid',grant).catch(()=>{});
    else grant();
  }
  function syncAdventSalami() {
    if (progress.adventSalami9 === true) return false;
    try {
      const calendar = JSON.parse(localStorage.getItem('burgerblox:advent:2026'));
      if (!Array.isArray(calendar?.days) || !calendar.days.includes(9)) return false;
      const saved = JSON.parse(localStorage.getItem(progressKey));
      if (saved?.adventSalami9 === true) {
        Object.assign(progress, saved);
        renderProgress();
        return false;
      }
      const updated = {...progress, ...saved, salami: Math.round(((saved?.salami ?? progress.salami) + 200) * 100) / 100, adventSalami9:true};
      localStorage.setItem(progressKey, JSON.stringify(updated));
      Object.assign(progress, updated);
    } catch { return false; }
    renderProgress();
    return true;
  }
  function canPlayClass(id) {
    return id === 'soldier' || Boolean(progress[id]) && (id !== 'santa' || santaSeason());
  }
  function showSelection() {
    syncAdventSalami();
  collectJulfridBongo();
    syncSantaGift();
    const santaOption = Array.from(classPicker.options ?? []).find(option => option.value === 'santa');
    if (santaOption) {
      santaOption.hidden = !progress.santa;
      santaOption.disabled = !progress.santa;
    }
    if (classPicker.value === 'santa' && !progress.santa) classPicker.value = 'soldier';
    const id = classPicker.value;
    const candidate = classes[id];
    builderDetails.hidden=id!=='builder';
    selectedHud.textContent = candidate.label + ' · ' + candidate.hp + ' HP · ' + candidate.weapon + (id==='alien'?' · Fart 4 · 10 skada · Magasin 20 · Telekinesis 18 s · UFO 25 s':'') + (id==='pirate'?' · Fart 5 · 15 skada · Magasin 5 · Sword Sweep 15 s · Parrot Scream 20 s':'') + (id==='caveman'?' · Fart 6 · 18 skada · 1,2/s · Super Rock 14 s · Mammoth 22 s':'') +
      (id==='engineer'?' · Tesla Coil: 10 skada/0,5 s · 16 s CD':'') +
      (!canPlayClass(id) ? id === 'santa' ? (progress.santa ? ' · Spelbar 1–25 december' : ' · Lucka 5') : ' · Låst' : '');
    if (!active && (!played || won || playerHealth === 0)) {
      showClassGear(id);
    }
    start.disabled = (!played || won || playerHealth === 0) && !canPlayClass(id);
  }
  classPicker.addEventListener('change', showSelection);
  window.addEventListener('pageshow', showSelection);
  window.addEventListener('storage', event => {
    if (event.key === 'burgerblox:advent:2026' || (event.key === progressKey && !progress.adventSalami9)) showSelection();
  });
  syncAdventSalami();
  collectJulfridBongo();
  saveProgress();
  let pending = [];
  let won = false;
  const regenDelay = 3;
  const maxBongos = 40;
  const enemyRadius = 0.49;
  const navSize = 251;
  const navOrigin = -250;
  const navStep = 2;
  const walkable = new Uint8Array(navSize * navSize);
  const distances = new Int16Array(walkable.length);
  const queue = new Int32Array(walkable.length);
  const links = new Uint8Array(walkable.length);
  const playerHud = document.querySelector('#player-health');
  const healthMeter = document.querySelector('#health-meter');
  const waveHud = document.querySelector('#bongo-wave');
  const waveMeter = document.querySelector('#wave-meter');
  const waveCount = document.querySelector('#wave-count');
  const apocalypseTimer = document.querySelector('#apocalypse-timer');
  let waveTotal = 0;
  let waveClearedAt = null;
  let maxPlayerHealth = 100;
  let playerHealth = maxPlayerHealth;
  let nextHeal = Infinity;
  let nextAttack = 0;
  let nextSpawn = 0;
  let wave = 0;
  let spawnIndex = 0;
  let enemyTime = 0;
  let alienNextShot=0;
  let alienShotReady=0;
  let ufo=null;
  const ufoSize=10;
  const saucer=new T.Group();
  scene.add(saucer);
  shape(saucer,body,0x64768b,0,0,0,3.8,.72,3.8);
  shape(saucer,helmetDome,0x6de4ca,0,.27,0,1.68,1.12,1.68);
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    shape(saucer,rock,0xa5ffda,Math.cos(angle)*3.25,.04,Math.sin(angle)*3.25,.22,.13,.22);
  }
  const beamMaterial=new T.MeshBasicMaterial({color:0x7affe0,transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false});
  const tractorBeam=new T.Mesh(new T.BoxGeometry(ufoSize,1,ufoSize),beamMaterial);
  const ufoFootprint=new T.Mesh(new T.PlaneGeometry(ufoSize,ufoSize),beamMaterial);
  ufoFootprint.rotation.x=-Math.PI/2;
  scene.add(tractorBeam,ufoFootprint);
  saucer.visible=tractorBeam.visible=ufoFootprint.visible=false;

  const enemyMovementFactor=enemy=>enemy.slowUntil>enemyTime?.75:1;
  const enemyMovementSpeed=enemy=>enemy.speed*enemyMovementFactor(enemy);
  let goalCell = -1;
  showSelection();

  function navX(cell) { return navOrigin + (cell % navSize) * navStep; }
  function navZ(cell) { return navOrigin + Math.floor(cell / navSize) * navStep; }

  const collisionGrid = new Map();
  const collisionKey = (x,z) => Math.floor(x/10) + ':' + Math.floor(z/10);
  for (const obstacle of obstacles) {
    for (let x = Math.floor((obstacle.left-1)/10); x <= Math.floor((obstacle.right+1)/10); x++) {
      for (let z = Math.floor((obstacle.near-1)/10); z <= Math.floor((obstacle.far+1)/10); z++) {
        const key = x + ':' + z;
        if (!collisionGrid.has(key)) collisionGrid.set(key,[]);
        collisionGrid.get(key).push(obstacle);
      }
    }
  }
  function nearbyObstacles(x,z) { return collisionGrid.get(collisionKey(x,z)) ?? []; }
  const isBarrier=item=>item.kind==='wall'||item.kind==='barricade';
  function wallHit(wall,x,z,margin) {
    const dx = x-wall.x, dz = z-wall.z;
    return Math.abs(dx*Math.cos(wall.angle)-dz*Math.sin(wall.angle)) <= (wall.kind==='barricade'?1.5:3)+margin &&
      Math.abs(dx*Math.sin(wall.angle)+dz*Math.cos(wall.angle)) <= 0.28+margin;
  }
  function enemyBlocked(x, z, ignore = null) {
    if(pirate && !pirate.land(x,z))return true;
    if (devices.some(item => isBarrier(item) && item.hp > 0 && wallHit(item,x,z,enemyRadius))) return true;
    return nearbyObstacles(x,z).some(o => {
      if (o === ignore || o.bottom >= groundAt(x,z)+1.6 || o.step) return false;
      const dx = x - T.MathUtils.clamp(x, o.left, o.right);
      const dz = z - T.MathUtils.clamp(z, o.near, o.far);
      return dx * dx + dz * dz < enemyRadius * enemyRadius;
    });
  }

  for (let cell = 0; cell < walkable.length; cell++) {
    walkable[cell] = Number(!enemyBlocked(navX(cell), navZ(cell)));
  }
  for (let cell = 0; cell < walkable.length; cell++) {
    if (!walkable[cell]) continue;
    neighbors(cell).forEach((next,index) => {
      if (walkable[next] && clearPath(navX(cell),navZ(cell),navX(next),navZ(next))) links[cell] |= 1 << index;
    });
  }

  function nearestCell(x, z, reachable = false, skipApproachCheck = false) {
    const col = T.MathUtils.clamp(Math.round((x - navOrigin) / navStep), 0, navSize - 1);
    const row = T.MathUtils.clamp(Math.round((z - navOrigin) / navStep), 0, navSize - 1);
    let nearest = -1;
    let best = Infinity;
    for (let r = Math.max(0, row - 2); r <= Math.min(navSize - 1, row + 2); r++) {
      for (let c = Math.max(0, col - 2); c <= Math.min(navSize - 1, col + 2); c++) {
        const cell = r * navSize + c;
        if (!walkable[cell] || (reachable && distances[cell] < 0)) continue;
        const distance = (navX(cell) - x) ** 2 + (navZ(cell) - z) ** 2;
        if (distance >= best || (!skipApproachCheck && !clearPath(x,z,navX(cell),navZ(cell)))) continue;
        best = distance;
        nearest = cell;
      }
    }
    return nearest;
  }

  function neighbors(cell) {
    const col = cell % navSize;
    return [
      col > 0 ? cell - 1 : -1, col < navSize - 1 ? cell + 1 : -1,
      cell - navSize, cell + navSize
    ];
  }

  function updateRoutes(x, z, approaches = []) {
    const goals = approaches.length ? [...new Set(approaches.map(p => nearestCell(p.x,p.z)))].filter(cell => cell >= 0)
      : [nearestCell(x,z)].filter(cell => cell >= 0);
    if (!goals.length && enemyBlocked(x,z)) {
      const perimeter = nearestCell(x,z,false,true);
      if (perimeter >= 0) goals.push(perimeter);
    }
    const goal = goals.join(',');
    if (goal === goalCell) return;
    goalCell = goal;
    distances.fill(-1);
    let head = 0;
    let tail = 0;
    for (const cell of goals) {
      queue[tail++] = cell;
      distances[cell] = 0;
    }
    const hasWalls = devices.some(item => isBarrier(item) && item.hp > 0);
    while (head < tail) {
      const cell = queue[head++];
      const adjacent = neighbors(cell);
      for (let index = 0; index < adjacent.length; index++) {
        const next = adjacent[index];
        if (!(links[cell] & (1 << index)) || distances[next] !== -1) continue;
        if (hasWalls && !clearPath(navX(cell),navZ(cell),navX(next),navZ(next))) continue;
        distances[next] = distances[cell] + 1;
        queue[tail++] = next;
      }
    }
  }

  function clearPath(x, z, toX, toZ, maxDistance = 12, ignore = null) {
    const length = Math.hypot(toX - x, toZ - z);
    if (length > maxDistance) return false;
    const steps = Math.max(1, Math.ceil(length / 0.45));
    for (let i = 1; i <= steps; i++) {
      if (enemyBlocked(T.MathUtils.lerp(x, toX, i / steps), T.MathUtils.lerp(z, toZ, i / steps),ignore)) return false;
    }
    return true;
  }

  function surfaceApproaches(surface) {
    if (!surface) return [];
    const x = T.MathUtils.clamp(position.x,surface.left,surface.right);
    const z = T.MathUtils.clamp(position.z,surface.near,surface.far);
    const margin = enemyRadius + 0.045;
    const approaches = [{x:surface.left-margin,z},{x:surface.right+margin,z},
      {x,z:surface.near-margin},{x,z:surface.far+margin}].filter(p => !enemyBlocked(p.x,p.z));
    const close = approaches.filter(p => Math.hypot(p.x-position.x,p.z-position.z) < 1.65);
    return close.length ? close : approaches;
  }

  function findBongoSpawn() {
    const valid=[];
    const startAngle = spawnIndex * 2.399963;
    for (let attempt = 0; attempt < 72; attempt++) {
      const angle = startAngle + attempt * 2.399963;
      const distance = 100 + random() * 20;
      const x = position.x + Math.cos(angle) * distance;
      const z = position.z + Math.sin(angle) * distance;
      if (Math.abs(x) > mapEdge - 1 || Math.abs(z) > mapEdge - 1 || enemyBlocked(x,z)) continue;
      if (bongos.some(enemy => Math.hypot(enemy.model.position.x-x,enemy.model.position.z-z) < 2)) continue;
      const weight=woods?.weight(x,z)??pirate?.weight(x,z)??1;
      if(weight<=0||nearestCell(x,z,true)<0)continue;
      if(!woods&&!pirate)return {x,z};
      valid.push({x,z,weight});
      if(valid.length>=16)break;
    }
    if(pirate&&!valid.length){
      for(let attempt=0;attempt<64;attempt++){
        const x=random()*420-210,z=random()*316-158,weight=pirate.weight(x,z);
        if(weight>0&&Math.hypot(position.x-x,position.z-z)>35&&!enemyBlocked(x,z)&&nearestCell(x,z,true)>=0)valid.push({x,z,weight});
      }
    }
    if(!valid.length)return null;
    let ticket=random()*valid.reduce((sum,item)=>sum+item.weight,0);
    return valid.find(item=>(ticket-=item.weight)<0)??valid.at(-1);
  }

  function spawnBongo(typeIndex, {x,z}, wolf = null) {
    spawnIndex++;
    const type = wolf ? wolfTypes[typeIndex] : bongoTypes[typeIndex];
    const { suit, hair, lips } = type;
    const model = new T.Group();
    model.name = 'Bongo';
    model.userData.type = type.name;
    model.scale.setScalar(type.size);
    model.position.set(x, groundAt(x,z), z);
    scene.add(model);
    const center = new T.Group();
    model.add(center);
    shape(center, rock, suit, 0, 1.05, 0, 0.53, 0.73, 0.34);
    shape(center, rock, suit, 0, 1.87, -0.05, 0.46, 0.41, 0.38);
    for (const side of [-1, 1]) {
      shape(center, rock, 0xffefe0, side * 0.132, 1.96, -0.355, 0.146, 0.16, 0.098);
      shape(center, rock, 0x211b18, side * 0.125, 1.96, -0.441, 0.069, 0.082, 0.037);
      shape(center, rock, hair, side * 0.29, 2.15, -0.04, 0.26, 0.27, 0.31).rotation.z = side * -0.32;
    }
    shape(center, rock, hair, 0, 2.23, -0.01, 0.32, 0.31, 0.33);
    shape(center, rock, 0x492320, 0, 1.705, -0.383, 0.39, 0.105, 0.169);
    shape(center, rock, lips, 0, 1.775, -0.395, 0.398, 0.091, 0.17);
    shape(center, rock, lips, 0, 1.646, -0.363, 0.371, 0.084, 0.15);

    if(wolf){
      shape(center,rock,0x44424a,0,1.81,-.51,.19,.12,.17);
      const fangGeometry=new T.ConeGeometry(1,1,4);
      for(const side of [-1,1]){
        shape(center,fangGeometry,0x373840,side*.33,2.38,0,.19,.54,.19).rotation.z=side*-.24;
        shape(center,fangGeometry,0xffe6c6,side*.22,1.69,-.54,.065,.19,.067).rotation.z=Math.PI;
        shape(center,rock,0x474952,side*.32,1.04,-.29,.19,.038,.06).rotation.z=side*.45;
      }
    }
    const limbs = [];
    for (const side of [-1, 1]) {
      const leg = new T.Group();
      model.add(leg);
      leg.position.set(side * 0.235, 0.77, 0);
      shape(leg, rock, suit, 0, -0.32, 0, 0.215, 0.43, 0.23);
      shape(leg, rock, hair, 0, -0.646, -0.102, 0.224, 0.13, 0.29);
      const arm = new T.Group();
      center.add(arm);
      arm.position.set(side * 0.46, 1.45, -0.015);
      shape(arm, rock, suit, side * 0.12, -0.27, -0.06, 0.195, 0.39, 0.203);
      limbs.push({ leg, arm, side });
    }
    const flank = spawnIndex * 2.399963;
    const enemy={model,center,limbs,hp:type.hp,speed:type.speed,type,typeIndex,stride:0,roarAt:enemyTime+8,flank,wolf};
    bongos.push(enemy);
    return enemy;
  }

  function replenishWolves() {
    const taken=new Set(bongos.filter(enemy=>enemy.wolf).map(enemy=>enemy.wolf.tree));
    const night=dayNightState(enemyTime).phase==='night';
    for(const group of ['tree','ground']){
      const existing=bongos.filter(enemy=>enemy.wolf?.group===group).length;
      for(let count=existing;count<10;count++){
        const available=pirate.trees.map((tree,index)=>({tree,index})).filter(({tree,index})=>
          !taken.has(index)&&pirate.jungle(tree.x+2,tree.z)&&!enemyBlocked(tree.x+2,tree.z));
        const site=pick(available);
        if(!site)break;
        taken.add(site.index);
        const roll=random();
        const typeIndex=roll<.5?0:roll<.85?1:2;
        const wolf={group,tree:site.index,state:group==='tree'?'hidden':'roam',night:false};
        const enemy=spawnBongo(typeIndex,{x:site.tree.x+2,z:site.tree.z},wolf);
        if(group==='tree')enemy.model.position.y=site.tree.y-enemy.type.size*.85;
        if(night)applyWolfNight(enemy);
      }
    }
  }

  function applyWolfNight(enemy) {
    const night=dayNightState(enemyTime).phase==='night';
    if(enemy.wolf.night===night)return;
    enemy.wolf.night=night;
    enemy.hp=night?enemy.hp+5:Math.max(.01,enemy.hp-5);
    enemy.speed=night?enemy.type.nightSpeed:enemy.type.speed;
  }

  const wolfCanWalk=(x,z)=>pirate.jungle(x,z)&&!enemyBlocked(x,z);

  const wolfReturnRoutes=new WeakMap();

  function wolfReturnStep(enemy,x,z) {
    const p=enemy.model.position;
    let route=wolfReturnRoutes.get(enemy);
    if(route?.length&&Math.hypot(p.x-navX(route[0]),p.z-navZ(route[0]))<.23)route.shift();
    if(route?.length&&clearPath(p.x,p.z,navX(route[0]),navZ(route[0])))return {x:navX(route[0]),z:navZ(route[0])};
    const origin=nearestCell(p.x,p.z);
    const destination=nearestCell(x,z);
    if(origin<0||destination<0||origin===destination)return null;
    const parents=new Map([[origin,-1]]);
    const frontier=[origin];
    for(let i=0;i<frontier.length&&!parents.has(destination);i++){
      const cell=frontier[i];
      neighbors(cell).forEach((next,index)=>{
        if(!(links[cell]&(1<<index))||parents.has(next)||!wolfCanWalk(navX(next),navZ(next))||
            !clearPath(navX(cell),navZ(cell),navX(next),navZ(next)))return;
        parents.set(next,cell);
        frontier.push(next);
      });
    }
    if(!parents.has(destination))return null;
    route=[];
    for(let cell=destination;cell!==-1;cell=parents.get(cell))route.push(cell);
    route.reverse();
    wolfReturnRoutes.set(enemy,route);
    return {x:navX(route[0]),z:navZ(route[0])};
  }

  function updateWolf(enemy,dt) {
    const wolf=enemy.wolf;
    const p=enemy.model.position;
    const tree=pirate.trees[wolf.tree];
    const homeX=tree.x+2,homeZ=tree.z;
    const gap=Math.hypot(position.x-p.x,position.z-p.z);
    const detection=(wolf.group==='tree'?10:20)*(wolf.night?1.5:1);
    const leash=36*(wolf.night?1.5:1);
    const playerInside=pirate.jungle(position.x,position.z);
    const bite=enemy.type.bite+(wolf.night?5:0);
    if(wolf.state==='hidden'){
      if(!playerInside||gap>detection)return;
      const angle=Math.atan2(position.z-p.z,position.x-p.x);
      let landing={x:p.x,z:p.z};
      for(let radius=1;radius<=Math.min(5,gap);radius++){
        const x=p.x+Math.cos(angle)*radius,z=p.z+Math.sin(angle)*radius;
        if(!wolfCanWalk(x,z))break;
        landing={x,z};
      }
      wolf.arc={time:0,x:p.x,y:p.y,z:p.z,toX:landing.x,toZ:landing.z};
      wolf.state='leap';
    }
    if(wolf.state==='leap'){
      const arc=wolf.arc;
      const t=Math.min(1,arc.time+=dt/.68);
      p.set(T.MathUtils.lerp(arc.x,arc.toX,t),arc.y*(1-t*t)+Math.sin(t*Math.PI)*.7,T.MathUtils.lerp(arc.z,arc.toZ,t));
      if(t===1){p.y=0;wolf.state='hunt';delete wolf.arc;}
      return;
    }
    if(wolf.state==='climb'){
      const perch=tree.y-enemy.type.size*.85;
      p.y=Math.min(perch,p.y+dt*4);
      for(const {leg,arm,side} of enemy.limbs){
        leg.rotation.x=Math.sin(enemyTime*15)*side*.55;
        arm.rotation.x=-1.2-leg.rotation.x;
      }
      if(p.y===perch)wolf.state='hidden';
      return;
    }
    if(wolf.state==='hunt'&&(!playerInside||gap>leash))wolf.state='return';
    if(wolf.state==='roam'&&playerInside&&gap<detection)wolf.state='hunt';
    if(wolf.state==='return'&&Math.hypot(p.x-homeX,p.z-homeZ)<.45){
      if(wolf.group==='tree'){p.set(homeX,0,homeZ);wolf.state='climb';return;}
      wolf.state='roam';
    }

    const hunting=wolf.state==='hunt';
    const reach=1.65+(enemy.type.size-1)*.65;
    if(hunting&&mammoth&&p.distanceTo(beast.position)<reach&&clearPath(p.x,p.z,beast.position.x,beast.position.z,reach)){
      if(enemyTime>=(enemy.structureAttack??0)){
        mammoth.hp-=bite;
        enemy.structureAttack=enemyTime+1;
        if(mammoth.hp<=0){mammoth=null;beast.visible=riding=false;showBlast(p.x,p.z,2,0xcc9966);}
      }
      return;
    }
    const structure=devices.find(item=>item.hp>0&&(isBarrier(item)?wallHit(item,p.x,p.z,1.3):
      Math.hypot(p.x-item.x,p.z-item.z)<reach));
    if(structure&&hunting&&enemyTime>=(enemy.structureAttack??0)){
      structure.hp-=bite;
      enemy.structureAttack=enemyTime+1;
    }
    let x=hunting?position.x:homeX;
    let z=hunting?position.z:homeZ;
    if(wolf.state==='roam'){
      const angle=enemy.flank+enemyTime*.3;
      const roamX=tree.x+Math.cos(angle)*5,roamZ=tree.z+Math.sin(angle)*5;
      if(wolfCanWalk(roamX,roamZ)){x=roamX;z=roamZ;}
    }
    const direct=clearPath(p.x,p.z,x,z,34);
    if(!hunting&&wolf.state==='return'&&!direct){
      const step=wolfReturnStep(enemy,homeX,homeZ);
      if(step){x=step.x;z=step.z;}
    }
    if(hunting&&!direct){
      const cell=nearestCell(p.x,p.z,true);
      if(cell>=0){
        let next=cell;
        for(const candidate of neighbors(cell)){
          if(distances[candidate]>=0&&(distances[next]<0||distances[candidate]<distances[next])&&
            wolfCanWalk(navX(candidate),navZ(candidate))&&clearPath(p.x,p.z,navX(candidate),navZ(candidate)))next=candidate;
        }
        if(next!==cell){x=navX(next);z=navZ(next);}
      }
    }
    const angle=Math.atan2(z-p.z,x-p.x);
    const step=Math.min(Math.hypot(x-p.x,z-p.z),enemyMovementSpeed(enemy)*dt*(hunting?1:.63));
    if(step>.005&&(!hunting||!direct||gap>reach*.83)){
      const side=wolf.turn??(Math.sin(enemy.flank)>0?1:-1);
      for(const offset of [0,.48*side,-.48*side,side,-side,1.55*side,-1.55*side,2.2*side,-2.2*side]){
        const direction=angle+offset;
        const nx=p.x+Math.cos(direction)*step,nz=p.z+Math.sin(direction)*step;
        if(!wolfCanWalk(nx,nz))continue;
        wolf.turn=offset===0?side:Math.sign(offset);
        p.set(nx,0,nz);
        enemy.model.rotation.y=Math.atan2(-Math.cos(direction),-Math.sin(direction));
        enemy.stride+=step*6;
        break;
      }
    }
    const biting=hunting&&direct&&gap<reach&&Math.abs(position.y-p.y)<1.25;
    for(const {leg,arm,side} of enemy.limbs){
      leg.rotation.x=Math.sin(enemy.stride)*side*.68;
      arm.rotation.x=biting?-1.15:-leg.rotation.x;
    }
    if(biting&&enemyTime>=nextAttack){
      nextAttack=enemyTime+.85;
      if(enemyTime<dodgeUntil)return;
      playerHealth=Math.max(0,playerHealth-bite*(1-bonus('resist')));
      nextHeal=enemyTime+regenDelay+healingInterval();
      showPlayerHealth();
      if(playerHealth===0){
        setPlaying(false);
        if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();
        showError('En varulvsbongo fick tag i dig.');
      }
    }
  }


  function crowdOffset(enemy, forwardX, forwardZ) {
    const p = enemy.model.position;
    let x = 0, z = 0;
    for (const other of bongos) {
      if (other === enemy || Math.abs(other.model.position.y - p.y) > 1.2) continue;
      const q = other.model.position;
      const spacing = 1.45 * (enemy.type.size + other.type.size);
      let dx = p.x - q.x, dz = p.z - q.z;
      let gap = Math.hypot(dx,dz);
      if (gap >= spacing) continue;
      if (gap < 0.001) {
        const side = enemy.model.id < other.model.id ? -1 : 1;
        dx = side * Math.cos(enemy.flank);
        dz = side * Math.sin(enemy.flank);
        gap = 1;
      }
      const weight = Math.max(0.35,1 - gap / spacing);
      const awayX = dx / gap, awayZ = dz / gap;
      x += awayX * weight;
      z += awayZ * weight;
      if (awayX * forwardX + awayZ * forwardZ < -0.5) {
        const side = Math.sin(enemy.flank) < 0 ? -1 : 1;
        x += forwardZ * side * weight * 1.12;
        z -= forwardX * side * weight * 1.12;
      }
    }
    return {x,z};
  }

  function queueWave(number, refill = true) {
    wave = number;
    if(pirate&&refill)replenishWolves();
    pending = waves[number - 1].flatMap((count, type) => Array(count).fill(type));
    waveTotal = pending.length;
    waveClearedAt = null;
    updateWaveMeter();
    if (number === 25) pending.unshift(pending.pop());
    progress.bestWave = Math.max(progress.bestWave, number);
    waveHud.textContent = number + ' / 25';
    nextSpawn = enemyTime;
    saveProgress();
  }

  const waveEnemies=()=>bongos.filter(enemy=>!enemy.wolf).length;

  function updateWaveMeter() {
    const remaining = pending.length + waveEnemies();
    waveMeter.max = waveTotal;
    waveMeter.value = remaining;
    waveCount.textContent = remaining + ' / ' + waveTotal;
  }

  function updateApocalypseTimer() {
    const seconds = Math.floor(enemyTime + 1e-8);
    const clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    if (apocalypseTimer.textContent !== clock) apocalypseTimer.textContent = clock;
  }

  function updateEnemies(dt) {
    enemyTime += dt;
    updateApocalypseTimer();
    updateUfo();
    if (!pending.length && !waveEnemies() && wave > 0) {
      waveClearedAt ??= enemyTime;
      if (enemyTime - waveClearedAt < 0.85 || ufo) return;
      offerWaveUpgrade();
      return;
    }
    const woodsPath=woods?.pathTo(position);
    const woodsEntry=woodsPath?.path[0];
    const upstairs = !woods && position.y > 2.7 && position.y < 4.65 && stairways.find(s =>
      Math.abs(position.x-s.x) < s.w/2 && Math.abs(position.z-s.z) < s.d/2);
    const surface = !woodsPath && !upstairs && nearbyObstacles(position.x,position.z).reduce((support,o) => {
      if (o.height <= position.y + 0.03 && overlaps(position.x,position.z,o) &&
          (!support || o.height > support.height)) return o;
      return support;
    },null);
    const approaches = surfaceApproaches(surface);
    updateRoutes(woodsEntry?.x??(upstairs ? upstairs.stairX : position.x),woodsEntry?.z??(upstairs ? upstairs.bottom : position.z),approaches);
    if (pending.length && enemyTime >= nextSpawn && waveEnemies() < (wave === 25 ? 51 : maxBongos)) {
      const spawn = findBongoSpawn();
      if (spawn) spawnBongo(pending.shift(),spawn);
      nextSpawn = enemyTime + (spawn ? 0.6 : 0.2);
    }
    for (const enemy of bongos) {
      const p = enemy.model.position;
      if(enemy.wolf)applyWolfNight(enemy);
      if(enemy.ufoLift)continue;
      if (enemy.slipUntil > enemyTime) continue;
      if (enemy.slipUntil) { enemy.model.rotation.z = 0; enemy.slipUntil = 0; }
      if (enemy.trappedUntil > enemyTime) continue;
      if (enemy.impact) {
        const impulse = enemy.impact;
        const x = p.x + impulse.x * dt;
        const z = p.z + impulse.z * dt;
        if (Math.abs(x) <= mapEdge && Math.abs(z) <= mapEdge && !enemyBlocked(x, z) && (!enemy.wolf || pirate.jungle(x,z))) {
          p.x = x;
          p.z = z;
        }
        impulse.time -= dt;
        if (impulse.airborne) {
          p.y = Math.max(groundAt(p.x,p.z), p.y + impulse.vertical * dt);
          impulse.vertical -= 19 * dt;
          if (p.y <= groundAt(p.x,p.z) && impulse.vertical <= 0) enemy.impact = null;
        } else if (impulse.time <= 0) {
          enemy.impact = null;
        }
        continue;
      }
      if(enemy.wolf){updateWolf(enemy,dt);if(playerHealth===0)break;continue;}
      if(woods?.follow(enemy,woodsPath,dt*enemyMovementFactor(enemy)))continue;
      if (enemy.stairs && enemy.stairs !== upstairs) {
        p.y = 0;
        enemy.stairs = null;
      }
      if(mammoth&&p.distanceTo(beast.position)<2.05&&clearPath(p.x,p.z,beast.position.x,beast.position.z,3)){
        if(enemyTime>=(enemy.structureAttack??0)){
          mammoth.hp-=enemy.type.bite;enemy.structureAttack=enemyTime+1;
          if(mammoth.hp<=0){mammoth=null;beast.visible=riding=false;showBlast(p.x,p.z,2,0xcc9966)}
        }
        continue;
      }
      const structure = devices.find(item => item.hp > 0 && Math.hypot(p.x - item.x, p.z - item.z) < 1.8 || isBarrier(item) && item.hp > 0 && wallHit(item,p.x,p.z,1.3));
      if (structure && enemyTime >= (enemy.structureAttack ?? 0)) {
        structure.hp -= enemy.type.bite;
        enemy.structureAttack = enemyTime + 1;
      }
      if (structure && isBarrier(structure) && structure.hp > 0) continue;
      const gap = Math.hypot(position.x - p.x, position.z - p.z);
      const reach = 1.65 + (enemy.type.size - 1) * 0.65;
      const climbing = upstairs && p.y < 3.17;
      if (climbing && Math.abs(p.x-upstairs.stairX)<0.55 && Math.abs(p.z-upstairs.bottom)<0.65) enemy.stairs=upstairs;
      const approachingWoodsPath=woodsEntry && enemy.woodsPath!==woodsPath.index;
      let toX = approachingWoodsPath ? woodsEntry.x : climbing ? upstairs.stairX : position.x;
      let toZ = approachingWoodsPath ? woodsEntry.z : climbing ? (enemy.stairs ? upstairs.top : upstairs.bottom) : position.z;
      let surfaceTarget = null;
      if (surface) {
        let nearest = Infinity;
        for (const approach of approaches) {
          const toPlayer = Math.hypot(approach.x-position.x,approach.z-position.z);
          const cost = Math.hypot(approach.x-p.x,approach.z-p.z) + 2.5 * Math.max(0,toPlayer-reach+0.07);
          if (cost >= nearest || !clearPath(p.x,p.z,approach.x,approach.z,34)) continue;
          nearest = cost;
          surfaceTarget = approach;
        }
        if (surfaceTarget) { toX = surfaceTarget.x; toZ = surfaceTarget.z; }
      }
      const direct = approaches.length ? Boolean(surfaceTarget) : clearPath(p.x, p.z, toX, toZ, climbing ? 12 : 34);
      let flanking = false;
      if (!approachingWoodsPath && !surface && !climbing && gap < 31 && gap > reach - 0.5 && !enemy.routeRetry) {
        const ring = Math.max(reach - 0.33,Math.min(11,gap * 0.44));
        const flankX = position.x + Math.cos(enemy.flank) * ring;
        const flankZ = position.z + Math.sin(enemy.flank) * ring;
        if (clearPath(p.x,p.z,flankX,flankZ,38)) {
          toX = flankX;
          toZ = flankZ;
          flanking = true;
        }
      }
      if (!direct && !flanking) {
        const cell = nearestCell(p.x, p.z, true);
        if (cell < 0) continue;
        let next = cell;
        for (const n of neighbors(cell)) {
          if (distances[n] >= 0 && distances[n] < distances[next] && clearPath(p.x, p.z, navX(n), navZ(n))) next = n;
        }
        toX = navX(next);
        toZ = navZ(next);
      }
      const dx = toX - p.x;
      const dz = toZ - p.z;
      const distance = Math.hypot(dx, dz);
      const canAdvance = (approachingWoodsPath || climbing || surfaceTarget || !direct || gap > reach - 0.5) && distance > 0.035;
      const forwardX = canAdvance ? dx / distance : 0;
      const forwardZ = canAdvance ? dz / distance : 0;
      const separation = enemy.routeRetry || enemy.stairs && climbing ? {x:0,z:0} : crowdOffset(enemy,forwardX,forwardZ);
      const moveX = forwardX + separation.x * 1.35;
      const moveZ = forwardZ + separation.z * 1.35;
      const steeringLength = Math.hypot(moveX,moveZ);
      if (direct && gap <= reach) enemy.model.rotation.y = Math.atan2(p.x-position.x,p.z-position.z);
      else if (steeringLength > 0.05) enemy.model.rotation.y = Math.atan2(-moveX,-moveZ);
      if (steeringLength > 0.05) {
        const hop = enemy.typeIndex === 4 ? Math.max(0, Math.sin(enemyTime * 2 + enemy.model.id) - 0.66) : 0;
        enemy.center.position.y = hop;
        const speed=enemyMovementSpeed(enemy);
        const step = canAdvance ? Math.min(speed * (1 + hop) * dt,distance) : speed * dt;
        const norm = Math.max(1,steeringLength);
        const x = T.MathUtils.clamp(p.x + moveX / norm * step,-mapEdge,mapEdge);
        const z = T.MathUtils.clamp(p.z + moveZ / norm * step,-mapEdge,mapEdge);
        const oldX = p.x, oldZ = p.z;
        if (!enemyBlocked(x,p.z)) p.x=x;
        if (!enemyBlocked(p.x,z)) p.z=z;
        if (canAdvance && p.x === oldX && p.z === oldZ) {
          const nextX = p.x + forwardX * Math.min(step,distance);
          const nextZ = p.z + forwardZ * Math.min(step,distance);
          if (!enemyBlocked(nextX,nextZ)) { p.x=nextX; p.z=nextZ; }
        }
        if((woods||pirate)&&enemy.woodsPathIndex==null)p.y=groundAt(p.x,p.z);
        const moved = Math.hypot(p.x-oldX,p.z-oldZ);
        enemy.stride += moved * 5.7;
        if (canAdvance) {
          enemy.stuckFor = moved < step * 0.25 ? (enemy.stuckFor ?? 0) + dt : 0;
          if (enemy.stuckFor > 0.45) enemy.routeRetry = 0.9;
          else enemy.routeRetry = Math.max(0,(enemy.routeRetry ?? 0)-dt);
        }
        if (climbing && enemy.stairs) {
          p.y = 3.2*T.MathUtils.clamp((upstairs.bottom-p.z)/(upstairs.bottom-upstairs.top),0,1);
          if (p.y > 3.17) p.y = 3.2;
        }
      }
      const gait = gap > 1.05 ? Math.sin(enemy.stride) * 0.63 : 0;
      for (const { leg, arm, side } of enemy.limbs) {
        leg.rotation.x = gait * side;
        arm.rotation.x = gap < 1.65 ? -1.05 : -gait * side;
      }
      if (enemy.typeIndex !== 4) enemy.center.position.y = Math.abs(gait) * 0.1;
      const roar = enemy.typeIndex === 5 && gap <= 26 && enemyTime >= enemy.roarAt;
      const attackPath = surface ? gap < reach && clearPath(p.x,p.z,position.x,position.z,reach,surface) : direct;
      if (roar || (!climbing && attackPath && gap < reach && Math.abs(position.y-p.y) < 1.25 && enemyTime >= nextAttack)) {
        if (roar) { enemy.roarAt = enemyTime + 8; showBlast(p.x, p.z, 26, 0xeeecff); }
        nextAttack = enemyTime + 0.85;
        if (enemyTime < dodgeUntil) continue;
        playerHealth = Math.max(0, playerHealth - (roar ? 30 : enemy.type.bite) * (1 - bonus('resist')));
        nextHeal = enemyTime + regenDelay + healingInterval();
        showPlayerHealth();
        if (playerHealth === 0) {
          setPlaying(false);
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
          showError('Bongos fick tag i dig.');
          break;
        }
      }
    }
  }

  const healingInterval=()=>upgrades.regeneration(upgradeLevels).interval/(woods?.centerHeal(position)?2:1);
  let healZone=false;
  function updateHealZone(){
    const within=Boolean(woods?.centerHeal(position));
    if(within!==healZone&&Number.isFinite(nextHeal)){
      const ordinary=upgrades.regeneration(upgradeLevels).interval;
      const oldInterval=ordinary/(healZone?2:1);
      const wait=Math.max(0,nextHeal-enemyTime);
      const intervalPart=Math.min(wait,oldInterval);
      nextHeal=enemyTime+(wait-intervalPart)+intervalPart*(healZone?2:.5);
    }
    healZone=within;
  }
  function updateHealthRegen() {
    if (playerHealth === 0 || playerHealth >= maxPlayerHealth || enemyTime < nextHeal) return;
    const {amount,interval} = upgrades.regeneration(upgradeLevels);
    playerHealth = Math.min(maxPlayerHealth,playerHealth+amount);
    nextHeal += interval / (woods?.centerHeal(position)?2:1);
    showPlayerHealth();
  }

  function clearRoundScene() {
    for(const model of hitFlashes.keys())model.removeFromParent();
    hitFlashes.clear();
    ufo=null;
    saucer.visible=tractorBeam.visible=ufoFootprint.visible=false;
    riding=charged=beast.visible=pebble.visible=false;mammoth=stoneFlight=null;
    gift = rush = snowTrail = null;
    giftModel.visible = snowball.visible = reloadBall.visible = false;
    reindeer.visible = false;
    reloadMagazine.visible = false;
    grenade = null;
    grenadeModel.visible = false;
    blast.visible = false;
    clearSoap();
    for (const device of devices) removeDevice(device);
    devices.length = 0;
    for (const enemy of bongos) enemy.model.removeFromParent();
    bongos.length = 0;
    pending.length = 0;
  }

  function resetRound(restoredClass = null) {
    clearRoundScene();
    woods?.reset();
    upgradeLevels = upgrades.create();
    upgradeChoices = [];
    upgradeMenu.hidden = true;
    classId = restoredClass ?? (canPlayClass(classPicker.value) ? classPicker.value : 'soldier');
    kit = classes[classId];
    tank = classId === 'tank';
    won = false;
    if (!restoredClass) progress.matches++;
    classHud.textContent = kit.label.toUpperCase();
    showWeaponDamage();
    attackHud.textContent = classId === 'boxer' ? 'Slå' : tank || classId === 'janitor' ? 'Svinga' : 'Skjut';
    abilityOne.textContent = kit.abilities[0];
    abilityTwo.textContent = kit.abilities[1];
    showClassGear(classId);
    rounds = kit.capacity ?? 0;
    dodgeUntil = meleePoseUntil = uppercutPoseUntil = 0;
    leftPunch = false;
    resetBoxingPose();
    reloadUntil = medkitFinish = 0;
    reloadHud.hidden = true;
    spawnIndex = 0;
    enemyTime = 0;
    updateApocalypseTimer();
    shotUntil = 0;
    alienNextShot=alienShotReady=0;
    flashUntil = 0;
    rapidUntil = 0;
    rapidReady = 0;
    medkitReady = 0;
    quakeReady = 0;
    swingUntil = 0;
    grenadeReady = 0;
    turretNoticeUntil=0;
    blastUntil = 0;
    nextAttack = 0;
    nextSpawn = 7;
    queueWave(1,!restoredClass);
    maxPlayerHealth = kit.hp;
    playerHealth = maxPlayerHealth;
    nextHeal = Infinity;
    healZone=Boolean(woods?.centerHeal({x:spawn.x,z:spawn.z}));
    showPlayerHealth();
    position.set(spawn.x, groundAt(spawn.x,spawn.z), spawn.z);
    pig.position.copy(position);
    velocity.set(0, 0);
    vertical = 0;
    grounded = true;
    yaw = 0.21;
    pig.rotation.y = yaw;
    slope = 0.39;

  }

  const hitFlashes=new Map();
  const hitMaterial=new T.MeshStandardMaterial({color:0xff312c,emissive:0xff100c,emissiveIntensity:.72,flatShading:true});

  function updateBongoHitFlashes(now) {
    for(const [model,flash] of hitFlashes){
      if(now<flash.until)continue;
      if(flash.defeated)model.removeFromParent();
      else for(const [mesh,original] of flash.materials)mesh.material=original;
      hitFlashes.delete(model);
    }
  }

  function damageBongo(enemy, damage) {
    if(damage<=0||enemy.hp<=0)return;
    enemy.hp -= damage;
    let flash=hitFlashes.get(enemy.model);
    if(!flash){
      flash={materials:[]};
      enemy.model.traverse(mesh=>{
        if(!mesh.isMesh)return;
        flash.materials.push([mesh,mesh.material]);
        mesh.material=hitMaterial;
      });
      hitFlashes.set(enemy.model,flash);
    }
    flash.until=performance.now()+140;
    flash.defeated=enemy.hp<=0;
    if(!flash.defeated)return;
    progress.salami = Math.round((progress.salami + enemy.type.salami * (1 + bonus('salami')) * salamiMultiplier())*100)/100;
    progress.kills++;
    saveProgress();
    bongos.splice(bongos.indexOf(enemy), 1);
    updateWaveMeter();
  }

  function pushBongo(enemy, speed, airborne = false) {
    const dx = enemy.model.position.x - position.x;
    const dz = enemy.model.position.z - position.z;
    const distance = Math.hypot(dx, dz) || 1;
    enemy.impact = { x: dx / distance * speed, z: dz / distance * speed,
      time: 0.24, airborne, vertical: airborne ? Math.sqrt(2 * 19 * 3) : 0 };
    if (airborne) enemy.model.position.y = Math.max(0.01, enemy.model.position.y);
  }

  function swingAxe() {
    if (enemyTime < swingUntil) return;
    swingUntil = enemyTime + 1 / primaryRate();
    meleePoseUntil = enemyTime + 0.52;
    const damage = kit.damage * primaryMultiplier();
    effectSound(175);
    let hits = 0;
    for (const enemy of [...bongos].sort((a,b) => a.model.position.distanceToSquared(position) - b.model.position.distanceToSquared(position))) {
      const p = enemy.model.position;
      const dx = p.x - position.x;
      const dz = p.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > primaryRange() || Math.abs(p.y - position.y) > 1.6 ||
          -Math.sin(yaw) * dx - Math.cos(yaw) * dz < distance * 0.55 ||
          !clearPath(position.x, position.z, p.x, p.z)) continue;
      hitWithWeapon(enemy,damage);
      if (enemy.hp > 0) pushBongo(enemy, 2 / 0.24, p.y > 0);
      if (++hits === 3) break;
    }
  }

  function earthquake() {
    quakeReady = enemyTime + abilityCooldown(21);
    meleePoseUntil = enemyTime + 0.52;
    showBlast(position.x, position.z, 6, 0xffae6d);
    for (const enemy of [...bongos]) {
      const p = enemy.model.position;
      if (Math.hypot(p.x - position.x, p.z - position.z) > 6) continue;
      damageBongo(enemy, 35);
      if (enemy.hp > 0) pushBongo(enemy, 2.8, true);
    }
  }

  function meleeTargets(range, limit) {
    return bongos.filter(enemy => {
      const p = enemy.model.position;
      const dx = p.x-position.x, dz = p.z-position.z;
      const distance = Math.hypot(dx,dz);
      return distance <= range && Math.abs(p.y-position.y) <= 1.6 &&
        -Math.sin(yaw)*dx-Math.cos(yaw)*dz >= distance*0.45 &&
        clearPath(position.x,position.z,p.x,p.z);
    }).sort((a,b) => a.model.position.distanceToSquared(position)-b.model.position.distanceToSquared(position)).slice(0,limit);
  }

  function strike() {
    if (enemyTime < swingUntil) return;
    swingUntil = enemyTime + 1 / primaryRate();
    meleePoseUntil = enemyTime + 0.24;
    if (classId === 'boxer') leftPunch = !leftPunch;
    effectSound(180);
    const damage = kit.damage * primaryMultiplier();
    for (const enemy of meleeTargets(primaryRange(),classId === 'janitor' ? 5 : 1)) hitWithWeapon(enemy,damage);
  }

  function uppercut() {
    rapidReady = enemyTime + abilityCooldown(8);
    uppercutPoseUntil = enemyTime + 0.35;
    effectSound(235);
    for (const enemy of meleeTargets(5,1)) {
      damageBongo(enemy,35);
      if (enemy.hp > 0) pushBongo(enemy,0,true);
    }
  }

  function resetBoxingPose() {
    leftArm.position.set(-0.37, 1.45, 0.02);
    rightArm.position.set(0.4, 1.45, -0.12);
    torso.rotation.y = torso.rotation.z = 0;
  }

  function animateBoxingStrike() {
    const uppercut = enemyTime < uppercutPoseUntil;
    const duration = uppercut ? 0.35 : 0.24;
    const end = uppercut ? uppercutPoseUntil : meleePoseUntil;
    const phase = T.MathUtils.clamp(1 - (end - enemyTime) / duration, 0, 1);
    const preparation = phase < 0.16 ? Math.sin(phase / 0.16 * Math.PI) : 0;
    const extension = phase < 0.16 ? 0 : phase < 0.42
      ? 1 - (1 - (phase - 0.16) / 0.26) ** 3
      : (1 - (phase - 0.42) / 0.58) ** 2;
    resetBoxingPose();
    leftArm.rotation.x = 1.18;
    rightArm.rotation.x = 0.43;
    const left = !uppercut && leftPunch;
    const arm = left ? leftArm : rightArm;
    const side = left ? -1 : 1;
    torso.rotation.y = side * (0.34 * extension - 0.14 * preparation);
    torso.rotation.z = side * (uppercut ? -0.16 : 0.075) * extension;
    arm.position.z += 0.09 * preparation - (uppercut ? 0.19 : 0.38) * extension;
    arm.position.y += (uppercut ? 0.31 : 0.055) * extension;
    arm.rotation.x += (uppercut ? 1.38 : left ? 0.31 : -0.33) * extension;
  }

  function dodge() {
    grenadeReady = enemyTime + abilityCooldown(12);
    dodgeUntil = enemyTime + 1;
    const {side,forward} = movementInput();
    const forwardInput = side || forward ? forward : 1;
    const length = Math.hypot(side,forwardInput);
    const dx = (side*Math.cos(yaw)-forwardInput*Math.sin(yaw))/length;
    const dz = (-side*Math.sin(yaw)-forwardInput*Math.cos(yaw))/length;
    for (let step=0;step<24;step++) {
      const x = T.MathUtils.clamp(position.x+dx*0.125,-mapEdge,mapEdge);
      const z = T.MathUtils.clamp(position.z+dz*0.125,-mapEdge,mapEdge);
      if (blocked(x,z)) break;
      position.x=x;position.z=z;
    }
  }

  function sweep() {
    rapidReady = enemyTime + abilityCooldown(16);
    meleePoseUntil = enemyTime + 0.24;
    showBlast(position.x,position.z,4,0xeacc91);
    for (const enemy of [...bongos]) {
      const p = enemy.model.position;
      if (Math.hypot(p.x-position.x,p.z-position.z)>4 || Math.abs(p.y-position.y)>1.6 ||
          !clearPath(position.x,position.z,p.x,p.z)) continue;
      damageBongo(enemy,20);
      if (enemy.hp > 0) pushBongo(enemy,3/0.24,p.y>0);
    }
  }

  function telekinesis() {
    rapidReady=enemyTime+abilityCooldown(18);
    const radius=12;
    showBlast(position.x,position.z,radius,0xb38cff);
    for(const enemy of bongos){
      if(enemy.ufoLift)continue;
      const p=enemy.model.position;
      if(p.distanceTo(position)>radius)continue;
      enemy.slowUntil=enemyTime+3;
      if(enemy.wolf&&enemy.wolf.group==='tree'&&p.y>groundAt(p.x,p.z)+.1)enemy.wolf.state='return';
      pushBongo(enemy,8/.24,p.y>groundAt(p.x,p.z)+.1);
    }
  }

  function summonUfo() {
    grenadeReady=enemyTime+abilityCooldown(25);
    ufo={x:position.x,y:groundAt(position.x,position.z),z:position.z,started:enemyTime,captured:false};
    effectSound(250,.3);
    updateUfo();
  }

  function updateUfo() {
    if(!ufo)return;
    const age=enemyTime-ufo.started;
    const arrival=.75,liftEnd=1.65,release=1.95,landing=2.65,departure=3.35;
    const beamOn=age>=arrival&&age<release;
    const craftHeight=11+16*(1-Math.min(1,age/arrival))+
      16*T.MathUtils.clamp((age-landing)/(departure-landing),0,1);
    saucer.visible=age<departure;
    saucer.position.set(ufo.x,ufo.y+craftHeight,ufo.z);
    saucer.rotation.y=age*1.6;
    tractorBeam.visible=beamOn;
    tractorBeam.position.set(ufo.x,ufo.y+craftHeight/2,ufo.z);
    tractorBeam.scale.y=craftHeight;
    ufoFootprint.visible=age<release;
    ufoFootprint.position.set(ufo.x,ufo.y+.06,ufo.z);

    if(age>=arrival&&!ufo.captured){
      ufo.captured=true;
      for(const enemy of bongos){
        const p=enemy.model.position;
        if(Math.abs(p.x-ufo.x)>ufoSize/2||Math.abs(p.z-ufo.z)>ufoSize/2)continue;
        // A perched wolf returns to ground-level AI after the drop.
        if(enemy.wolf)enemy.wolf.state=enemy.wolf.group==='tree'?'return':'roam';
        enemy.impact=null;
        enemy.stairs=null;
        delete enemy.woodsPathIndex;
        enemy.ufoLift={from:p.y,to:groundAt(p.x,p.z)};
      }
    }
    for(const enemy of [...bongos]){
      const motion=enemy.ufoLift;
      if(!motion)continue;
      const p=enemy.model.position;
      if(age<release){
        const lift=T.MathUtils.clamp((age-arrival)/(liftEnd-arrival),0,1);
        p.y=T.MathUtils.lerp(motion.from,Math.max(motion.from+3,ufo.y+8),lift);
      }else if(age<landing){
        const drop=((age-release)/(landing-release))**2;
        p.y=T.MathUtils.lerp(Math.max(motion.from+3,ufo.y+8),motion.to,drop);
      }else{
        p.y=motion.to;
        delete enemy.ufoLift;
        damageBongo(enemy,50);
      }
    }
    if(age>=departure)ufo=null;
  }

  function swordSweep() {
    rapidReady = enemyTime + abilityCooldown(15);
    meleePoseUntil = enemyTime + .42;
    const range = 5;
    showBlast(position.x-Math.sin(yaw)*2,position.z-Math.cos(yaw)*2,3,0xffd18a);
    effectSound(155);
    for(const enemy of [...bongos]){
      const p=enemy.model.position;
      const dx=p.x-position.x,dz=p.z-position.z;
      const distance=Math.hypot(dx,dz);
      if(distance>range||Math.abs(p.y-position.y)>1.65||
          -dx*Math.sin(yaw)-dz*Math.cos(yaw)<distance*Math.cos(80*Math.PI/180)||
          !clearPath(position.x,position.z,p.x,p.z,range))continue;
      damageBongo(enemy,40);
      if(enemy.hp>0)pushBongo(enemy,6/.24);
    }
  }

  function parrotScream() {
    grenadeReady = enemyTime + abilityCooldown(20);
    playerHealth=Math.min(maxPlayerHealth,playerHealth+20);
    showPlayerHealth();
    showBlast(position.x,position.z,13,0x8fe6ae);
    effectSound(790);
    for(const enemy of [...bongos])damageBongo(enemy,20);
  }

  function placeSoap() {
    if (!grounded) return;
    grenadeReady = enemyTime + abilityCooldown(18);
    createSoap(position,enemyTime+6);
  }
  function createSoap(at,expires) {
    const mesh = new T.Mesh(new T.CircleGeometry(3,28),new T.MeshBasicMaterial({
      color:0x9bdde3,transparent:true,opacity:0.62,depthWrite:false,side:T.DoubleSide
    }));
    mesh.position.copy(at);
    mesh.position.y += 0.12;
    mesh.rotation.x = -Math.PI/2;
    scene.add(mesh);
    soap = {mesh,expires,seen:new Set()};
  }

  function clearSoap() {
    if (!soap) return;
    soap.mesh.removeFromParent();
    soap.mesh.geometry.dispose();
    soap.mesh.material.dispose();
    soap = null;
  }

  function updateSoap() {
    if (!soap) return;
    if (enemyTime >= soap.expires) {
      clearSoap();
      return;
    }
    const p = soap.mesh.position;
    for (const enemy of bongos) {
      const e = enemy.model.position;
      if (soap.seen.has(enemy) || Math.abs(e.y - (p.y-0.12)) > 0.22 ||
        Math.hypot(e.x-p.x,e.z-p.z)>3) continue;
      soap.seen.add(enemy);
      enemy.slipUntil = enemyTime + 2;
      enemy.model.rotation.z = Math.PI/2;
    }
  }

  const deviceSpecs = {mine:[8,0,0.55,0.24,0x657735],trap:[4,0,0.85,0.16,0x8e6d35],
    turret:[10,80,0.75,1,0x567d75],wall:[20,120,6,3,0x777268],
    barricade:[10,50,3,1.5,0x996131],builderTurret:[20,80,0.75,1,0x765536]};
  function placeDevice(kind) {
    const specs = deviceSpecs;
    const [max,hp] = specs[kind];
    const x = position.x - 2.7 * Math.sin(yaw);
    const z = position.z - 2.7 * Math.cos(yaw);
    if (!grounded || enemyBlocked(x,z) || devices.filter(item => item.kind === kind).length >= max ||
        devices.some(item => Math.hypot(item.x-x,item.z-z) < 1.1)) return false;
    if(kind==='barricade'&&[-1.3,-.65,.65,1.3].some(offset=>enemyBlocked(x+offset*Math.cos(yaw),z-offset*Math.sin(yaw))))return false;
    createDevice({kind,hp,x,z,angle:yaw,next:enemyTime,baseY:groundAt(x,z)});
    return true;
  }
  function placeBuilderTurret() {
    const kind='builderTurret';
    const [max,hp]=deviceSpecs[kind];
    const fail=message=>{
      turretNotice=message;
      turretNoticeUntil=enemyTime+2.5;
    };
    if(devices.filter(item=>item.kind===kind&&item.hp>0).length>=max){
      fail('Max '+max+' aktiva Turrets');
      return;
    }
    if(!grounded){
      fail('Landa för att placera');
      return;
    }

    // Prefer the spot ahead, then try nearby open ground on either side.
    const forwardX=-Math.sin(yaw),forwardZ=-Math.cos(yaw);
    for(const [forward,side] of [[2.7,0],[2,0],[2.25,-1.45],[2.25,1.45],[1.35,-1.6],[1.35,1.6]]){
      const x=position.x+forwardX*forward-forwardZ*side;
      const z=position.z+forwardZ*forward+forwardX*side;
      const baseY=groundAt(x,z);
      if(Math.abs(x)>mapEdge-.5||Math.abs(z)>mapEdge-.5||Math.abs(baseY-position.y)>1.25||
          enemyBlocked(x,z)||devices.some(item=>Math.hypot(item.x-x,item.z-z)<1.1)||
          !clearPath(position.x,position.z,x,z,4))continue;
      createDevice({kind,hp,x,z,angle:yaw,next:enemyTime,baseY});
      grenadeReady=enemyTime+abilityCooldown(20);
      turretNoticeUntil=0;
      return;
    }
    fail('Ingen plats här · sikta mot fri mark');
  }

  const teslaRing = new T.TorusGeometry(.31,.044,5,10);
  const teslaGlow = new T.MeshBasicMaterial({color:0x8ce9ff});
  const teslaLine = new T.LineBasicMaterial({color:0x99f3ff,transparent:true,opacity:.95});
  function createTeslaMesh(withBeam=true){
    const group=new T.Group();
    box(group,0x3e5159,0,.13,0,.76,.26,.76);
    box(group,0x526875,0,.53,0,.24,.84,.24);
    for(let i=0;i<5;i++){
      const ring=shape(group,teslaRing,0x84aab6,0,.38+i*.17,0,1,1,1);
      ring.rotation.x=Math.PI/2;
    }
    const spark=shape(group,rock,0x8ce9ff,0,1.27,0,.21,.21,.21);
    spark.material=teslaGlow;
    if(withBeam){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(27),3));
      const beam=new T.Line(geometry,teslaLine);
      beam.name='tesla-beam';beam.visible=false;beam.frustumCulled=false;group.add(beam);
    }
    return group;
  }
  function updateTeslaBeam(item){
    const beam=item.mesh.getObjectByName('tesla-beam');
    const target=item.beamTarget;
    beam.visible=Boolean(target)&&enemyTime<(item.flashUntil??0);
    if(!beam.visible)return;
    const vertices=beam.geometry.attributes.position;
    const dx=target[0]-item.x,dy=target[1]-(item.baseY??0)-1.27,dz=target[2]-item.z;
    for(let i=0;i<9;i++){
      const t=i/8,angle=i*2.42+enemyTime*95;
      const shake=i===0||i===8?0:.21;
      vertices.setXYZ(i,dx*t+Math.sin(angle)*shake,1.27+dy*t+Math.cos(angle*1.3)*shake,dz*t+Math.cos(angle)*shake);
    }
    vertices.needsUpdate=true;
  }
  function removeDevice(item){
    item.mesh.getObjectByName('tesla-beam')?.geometry.dispose();
    item.mesh.removeFromParent();
  }
  function createDevice(data) {
    const {kind,x,z,angle}=data;
    const [, ,width,height,color]=deviceSpecs[kind];
    let mesh;
    const y=data.baseY??0;
    if(kind==='barricade'){
      mesh=new T.Group();scene.add(mesh);mesh.position.set(x,y,z);
      for(let i=0;i<5;i++)box(mesh,i%2?0xa36b37:0x93592f,(i-2)*.584,.75,0,.56,1.5,.34);
      for(const side of [-1,1]){
        box(mesh,0x654222,side*1.27,.75,0,.15,1.5,.52);
        const beam=box(mesh,0xbd8750,0,.76,side*.22,2.95,.12,.10);beam.rotation.z=side*.35;
      }
      mesh.rotation.y=angle;
    }else if(kind==='turret'){
      mesh=createTeslaMesh();scene.add(mesh);mesh.position.set(x,y,z);
    }else if(kind==='builderTurret'){
      mesh=new T.Group();scene.add(mesh);mesh.position.set(x,y,z);
      box(mesh,0x5b5146,0,.13,0,.75,.26,.75);
      box(mesh,0xa47b42,0,.39,0,.29,.36,.29);
      const head=new T.Group();head.name='builder-turret-head';head.position.y=.73;mesh.add(head);
      box(head,0x65594a,0,0,0,.46,.34,.46);
      box(head,0x30363b,0,.04,-.34,.15,.14,.54);
      box(head,0xe0ad3e,0,.19,.04,.30,.08,.28);
      const flash=box(head,0xffd97a,0,.04,-.64,.11,.11,.13);
      flash.name='builder-turret-flash';flash.visible=false;
    }else{
      mesh=box(scene,color,x,y+height/2,z,width,height,kind==='wall'?.55:width);
      if(kind==='wall')mesh.rotation.y=angle;
    }
    devices.push({...data,mesh});
    if (kind === 'wall'||kind==='barricade') goalCell = -1;
  }

  function updateDevices() {
    for (const item of [...devices]) {
      const builderTurret=item.kind==='builderTurret';
      const tesla=item.kind==='turret';
      if(tesla)updateTeslaBeam(item);
      const targets = bongos.filter(enemy => {
        const p=enemy.model.position, height=p.y-(item.baseY??0);
        if(builderTurret||tesla)return Math.hypot(p.x-item.x,p.z-item.z,height)<=10;
        return Math.abs(height)<.7 && Math.hypot(p.x-item.x,p.z-item.z)<=
          (item.kind==='mine'?2.5:.95);
      });
      if(builderTurret)item.mesh.getObjectByName('builder-turret-flash').visible=enemyTime<(item.flashUntil??0);
      if ((tesla||builderTurret) && item.hp > 0 && enemyTime >= item.next && targets.length) {
        targets.sort((a,b) => a.model.position.distanceToSquared(item.mesh.position) - b.model.position.distanceToSquared(item.mesh.position));
        const enemy = targets.find(e => clearPath(item.x,item.z,e.model.position.x,e.model.position.z));
        if (enemy) {
          if(builderTurret){
            const target=enemy.model.position;
            const head=item.mesh.getObjectByName('builder-turret-head');
            head.rotation.order='YXZ';
            head.rotation.y=Math.atan2(item.x-target.x,item.z-target.z);
            head.rotation.x=Math.atan2(target.y+1.3-((item.baseY??0)+.73),Math.hypot(target.x-item.x,target.z-item.z));
            item.flashUntil=enemyTime+.09;
            item.mesh.getObjectByName('builder-turret-flash').visible=true;
          }
          if(tesla){
            const target=enemy.model.position;
            item.beamTarget=[target.x,target.y+1.2,target.z];
            item.flashUntil=enemyTime+.20;
            updateTeslaBeam(item);
          }
          damageBongo(enemy,builderTurret?4:10);
          const interval=.5;
          item.next += interval;
          if (item.next < enemyTime) item.next = enemyTime + interval;
        }
      }
      const triggered = (item.kind === 'mine' || item.kind === 'trap') && targets.length > 0;
      if (triggered) {
        if (item.kind === 'mine') {
          showBlast(item.x,item.z,2.5,0xffcb70);
          for (const target of targets) damageBongo(target,40);
        } else {
          targets[0].trappedUntil = enemyTime + 5;
          damageBongo(targets[0],20);
        }
      }
      if (triggered || ((isBarrier(item) || item.kind === 'turret'||builderTurret) && item.hp <= 0)) {
        removeDevice(item);
        if (isBarrier(item)) goalCell = -1;
        devices.splice(devices.indexOf(item),1);
      }
    }
  }

  function showBlast(x, z, radius, color) {
    effectSound(68,0.27);
    blast.position.set(x, groundAt(x,z)+0.15, z);
    blast.material.color.setHex(color);
    blastSize = radius;
    blastUntil = enemyTime + 0.48;
  }

  function explosiveGift() {
    rapidReady = enemyTime + abilityCooldown(22);
    gift = { from: position.clone(), to: position.clone(), until: enemyTime + giftTravelSeconds };
    gift.to.x = T.MathUtils.clamp(gift.to.x - Math.sin(yaw)*15,-mapEdge,mapEdge);
    gift.to.z = T.MathUtils.clamp(gift.to.z - Math.cos(yaw)*15,-mapEdge,mapEdge);
    gift.to.y = groundAt(gift.to.x,gift.to.z) + 0.22 * giftScale;
    gift.from.y += 1.4;
    giftModel.position.copy(gift.from);
    giftModel.visible = true;
  }

  function areaDamage(at, radius, damage, except = null, weapon = false) {
    for (const enemy of [...bongos]) {
      if (enemy === except) continue;
      const p = enemy.model.position;
      if (Math.hypot(p.x-at.x,p.z-at.z)<=radius && Math.abs(p.y-at.y)<3) {
        if (weapon) hitWithWeapon(enemy,damage);
        else damageBongo(enemy,damage);
      }
    }
  }

  function reindeerRush() {
    grenadeReady = enemyTime + abilityCooldown(18);
    rush = {dx:-Math.sin(yaw), dz:-Math.cos(yaw), left:50, hit:new Set()};
    velocity.set(0,0);
    effectSound(180,0.27);
  }

  function advanceRush(dt) {
    if (!rush) return;
    const run = rush;
    const distance = Math.min(run.left,40*dt);
    const originX = position.x, originZ = position.z;
    let travelled = 0;
    while (travelled < distance) {
      const step = Math.min(0.15,distance-travelled);
      const x = position.x + run.dx*step, z = position.z + run.dz*step;
      if (Math.abs(x)>mapEdge || Math.abs(z)>mapEdge || blocked(x,z)) { rush=null; break; }
      position.x=x;position.z=z;travelled+=step;
    }
    for (const enemy of [...bongos]) {
      if (run.hit.has(enemy)) continue;
      const p = enemy.model.position;
      const dx=p.x-originX,dz=p.z-originZ;
      const along=dx*run.dx+dz*run.dz;
      if (along<0 || along>travelled || Math.abs(dx*run.dz-dz*run.dx)>1.5 || Math.abs(p.y-position.y)>1.6) continue;
      run.hit.add(enemy);
      damageBongo(enemy,40);
      if (enemy.hp>0) enemy.impact={x:run.dx*4/0.24,z:run.dz*4/0.24,time:0.24,airborne:p.y>0,vertical:0};
    }
    run.left-=travelled;
    if (run.left<1e-6) rush=null;
  }

  function updateSantaEffects() {
    reindeer.visible = Boolean(rush);
    if (rush) {
      reindeer.position.set(position.x + rush.dx * 1.65,position.y,position.z + rush.dz * 1.65);
      reindeer.rotation.y = Math.atan2(-rush.dx,-rush.dz);
      deerLegs.forEach((leg,index) => { leg.rotation.x=Math.sin(enemyTime*30)*0.63*(index%2 ? 1 : -1); });
    }
    if (gift) {
      const t=T.MathUtils.clamp(1-(gift.until-enemyTime)/giftTravelSeconds,0,1);
      giftModel.position.lerpVectors(gift.from,gift.to,t);
      giftModel.position.y+=5*t*(1-t);
      giftModel.rotation.set(t*9,0,t*6);
      if (t===1) {
        areaDamage(gift.to,5,65);
        showBlast(gift.to.x,gift.to.z,5,0xff7289);
        gift=null;giftModel.visible=false;
      }
    }
    if (snowTrail) {
      const t=T.MathUtils.clamp(1-(snowTrail.until-enemyTime)/0.17,0,1);
      snowball.position.lerpVectors(snowTrail.from,snowTrail.to,t);
      if (t===1) { snowTrail=null; snowball.visible=false; }
    }
  }

  function throwGrenade() {
    grenadeReady = enemyTime + abilityCooldown(20);
    grenade = { started: enemyTime, x: position.x, z: position.z, height: position.y + 1.5,
      dx: -Math.sin(yaw) * 10, dz: -Math.cos(yaw) * 10 };
    grenadeModel.position.set(grenade.x, grenade.height, grenade.z);
    const ginger = christmasSkin();
    grenadeModel.material = ginger ? invisibleGrenade : greenGrenade;
    chocolate.visible = ginger;
    grenadeModel.visible = true;
  }

  function updateAbilities() {
    if (reloadUntil && enemyTime >= reloadUntil) {
      rounds = kit.capacity;
      reloadUntil = 0;
    }
    if (medkitFinish && enemyTime >= medkitFinish) {
      medkitFinish = 0;
      playerHealth = Math.min(maxPlayerHealth, playerHealth + 30);
      showPlayerHealth();
    }
    if (tank && touchAttack) swingAxe();
    if (!tank && (fireHeld || padAttack || touchAttack)) {
      if (classId === 'boxer' || classId === 'janitor') strike();
      else shoot();
    }
    updateSoap();
    updateSantaEffects();
    ammoHud.textContent = kit.capacity ? (reloadUntil ? 'Laddar om…' : rounds + ' / ' + kit.capacity + ' skott') : '';
    updateDevices();
    const firstReady = tank ? medkitReady : rapidReady;
    const secondReady = tank ? quakeReady : grenadeReady;
    rapidHud.textContent = medkitFinish ? 'Läker…' : classId === 'soldier' && enemyTime < rapidUntil ? 'Aktiv' :
      enemyTime < firstReady ? Math.ceil(firstReady - enemyTime) + ' s' : 'Redo';
    grenadeHud.textContent = enemyTime < secondReady ? Math.ceil(secondReady - enemyTime) + ' s' :
      classId==='builder'&&enemyTime<turretNoticeUntil?turretNotice:'Redo';
    if(classId==='caveman'){
      if(charged)rapidHud.textContent='Laddad';
      abilityTwo.textContent=riding?'Hoppa av':mammoth?'Rid':'Mammoth';
      if(mammoth)grenadeHud.textContent=riding?'Redo':position.distanceTo(beast.position)<=2.5?'Redo':'Gå närmare';
      ammoHud.textContent=mammoth?'Mammut · '+mammoth.hp+' HP':'';
      attackHud.textContent=riding?'Betar':'Skjut';
      weaponHud.textContent=riding?'BETAR · 10 skada':charged?'SUPER ROCK · 50 skada':'SLINGSHOT · '+numberText(primaryDamage())+' skada';
    }
    if (grenade) {
      const age = enemyTime - grenade.started;
      const t = Math.min(1, age / 1.5);
      grenadeModel.position.set(grenade.x + grenade.dx * t,
        0.22 + T.MathUtils.lerp(grenade.height,groundAt(grenade.x+grenade.dx,grenade.z+grenade.dz),t) + 22 * t * (1 - t), grenade.z + grenade.dz * t);
      grenadeModel.rotation.x = t * 9;
      if (age >= 2) {
        const { x, z } = grenadeModel.position;
        grenade = null;
        grenadeModel.visible = false;
        showBlast(x, z, blastRadius, 0xffc36a);
        for (const enemy of [...bongos]) {
          if (Math.hypot(enemy.model.position.x - x, enemy.model.position.z - z) <= blastRadius) {
            damageBongo(enemy, 50);
          }
        }
      }
    }
    blast.visible = enemyTime < blastUntil;
    if (blast.visible) {
      const progress = 1 - (blastUntil - enemyTime) / 0.48;
      blast.scale.setScalar(blastSize * (0.25 + 0.75 * progress));
      blast.material.opacity = 1 - progress;
    }
  }

  function shoot() {
    if(active&&riding){tuskSwing();return}
    if (!active || (classId==='alien'?enemyTime<alienShotReady:performance.now()<shotUntil)) return;
    if (reloadUntil) return;
    if (kit.capacity && !rounds) { reloadUntil = enemyTime + kit.reload; return; }
    if (kit.capacity) rounds--;
    if(classId==='alien'){
      const gap=alienNextShot===0?.2:.8;
      alienShotReady=enemyTime+gap*kit.rate/primaryRate();
      alienNextShot=1-alienNextShot;
    }else{
      shotUntil = performance.now() + 1000 / (primaryRate() * (enemyTime < rapidUntil ? 2 : 1));
    }
    flashUntil = performance.now() + 33;
    effectSound(classId === "trapper" ? 280 : 115);
    updateCamera();
    camera.updateMatrixWorld();
    shotRay.setFromCamera(new T.Vector2(), camera);
    const range = primaryRange();
    const multiplier = primaryMultiplier();
    const damage = kit.damage * multiplier;
    shotRay.far = range + camera.position.distanceTo(position);
    if(classId==='caveman'){fireStone();return}
    let distance = Infinity;
    let struck = null;
    for (const enemy of bongos) {
      enemy.model.updateWorldMatrix(true, true);
      const contact = shotRay.intersectObject(enemy.model, true)[0];
      if (contact && contact.distance < distance) {
        struck = enemy;
        distance = contact.distance;
      }
    }
    if (classId === 'santa') {
      let surfaceDistance = Infinity;
      for (const bound of bounds) {
        if (shotRay.ray.intersectBox(bound, impact)) surfaceDistance = Math.min(surfaceDistance,impact.distanceTo(shotRay.ray.origin));
      }
      const flight = Math.min(shotRay.far,distance,surfaceDistance);
      const point = shotRay.ray.at(flight,new T.Vector3());
      const from = position.clone();from.y+=1.55;
      if (point.distanceTo(position)>range) point.sub(from).setLength(range).add(from);
      snowTrail = {from,to:point,until:enemyTime+0.17};
      snowball.position.copy(from);snowball.visible=true;
      if (Math.min(distance,surfaceDistance)!==Infinity && shotRay.ray.at(Math.min(distance,surfaceDistance),impact).distanceTo(position)<=range) {
        if (distance<=surfaceDistance && struck) hitWithWeapon(struck,damage);
        areaDamage(point,1,15*multiplier,distance<=surfaceDistance ? struck : null,true);
        if (surfaceDistance<=distance || struck) return;
      } else return;
    } else if (distance === Infinity || shotRay.ray.at(distance, impact).distanceTo(position) > range || bounds.some(bound => shotRay.ray.intersectBox(bound, impact) &&
      impact.distanceTo(shotRay.ray.origin) < distance)) return;
    if (struck) hitWithWeapon(struck,damage);
  }
  const position = new T.Vector3(spawn.x, groundAt(spawn.x,spawn.z), spawn.z);
  const velocity = new T.Vector2();
  const pivot = new T.Vector3();
  const desired = new T.Vector3();
  const cameraPoint = new T.Vector3();
  const lobbyCameraOffset = new T.Vector3(-2.8, 2.8, 5.3);
  const lobbyFacing = Math.atan2(-lobbyCameraOffset.x, -lobbyCameraOffset.z);
  const radius = 0.78;

  function setPlaying(playing) {
    active = playing;
    screen.hidden = playing;
    hud.hidden = !playing;
    quitButton.hidden = playing || !played;
    classPicker.disabled = playing || (played && playerHealth > 0 && !won);
    mapButton.disabled=classPicker.disabled;
    keys.clear();
    dragging = false;
    fireHeld = false;
    for (const release of touchRelease) release();
    jumpRequested = false;
    document.querySelector('#camera-help').textContent = dragLook ? 'Högerdra för kamera' : 'Kamera';
    if (playing) {
      played = true;
      start.disabled = false;
      status.hidden = true;
      start.blur();
    } else {
      showSelection();
      start.textContent = (playerHealth === 0 || won) ? 'Spela igen' : played ? 'Fortsätt' : 'Spela';
    }
    saveRound();
  }

  function quitRound() {
    if (active || !played) return;
    clearRoundScene();
    played = false;
    won = false;
    playerHealth = maxPlayerHealth;
    position.set(spawn.x,groundAt(spawn.x,spawn.z),spawn.z);
    pig.position.copy(position);
    velocity.set(0,0);
    for (const leg of legs) leg.rotation.x = 0;
    saveProgress();
    setPlaying(false);
    status.hidden = true;
  }
  quitButton.addEventListener('click',quitRound);

  start.addEventListener('click', () => beginPlay(touchMode));
  function beginPlay(controller) {
    if (!played || playerHealth === 0 || won) {
      if (!canPlayClass(classPicker.value)) { showSelection(); return; }
      resetRound();
    }
    if (controller) { dragLook = true; setPlaying(true); return; }
    try {
      const result = renderer.domElement.requestPointerLock();
      if (result?.catch) result.catch(pointerLockError);
    } catch {
      pointerLockError();
    }
  }
  function pointerLockError() {
    if (active) return;
    dragLook = true;
    setPlaying(true);
  }
  renderer.domElement.addEventListener('mousedown', (event) => {
    if (!active || upgradeChoices.length) return;
    if (dragLook && event.button === 2) dragging = true;
    if (event.button === 0) {
      fireHeld = true;
      if (tank) swingAxe();
      else if (classId === 'boxer' || classId === 'janitor') strike();
      else shoot();
    }
  });
  renderer.domElement.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('mouseup', (event) => {
    if (event.button === 2) dragging = false;
    if (event.button === 0) fireHeld = false;
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === renderer.domElement) {
      dragLook = false;
      setPlaying(true);
    } else if (active && !dragLook && !upgradeChoices.length) {
      setPlaying(false);
    }
  });
  document.addEventListener('pointerlockerror', pointerLockError);
  function releaseGameInput() {
    keys.clear();
    dragging = fireHeld = padAttack = false;
    jumpRequested = false;
    for (const release of touchRelease) release();
  }
  function suspendGameInput() {
    releaseGameInput();
    if (upgradeChoices.length) return;
    if (active && dragLook) setPlaying(false);
    else if (active && document.pointerLockElement) document.exitPointerLock();
  }
  window.addEventListener('blur', suspendGameInput);
  window.addEventListener('pagehide', releaseGameInput);
  window.addEventListener('orientationchange', releaseGameInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspendGameInput(); });
  document.addEventListener('mousemove', (event) => {
    if (!active || (dragLook && !dragging)) return;
    yaw -= event.movementX * 0.0026 * (Number(mouseSetting.value) || 1);
    slope = T.MathUtils.clamp(slope + event.movementY * 0.0022 * (Number(mouseSetting.value) || 1), 0.09, 0.97);
  });
  document.addEventListener('keydown', handleKeyDown);
  function handleKeyDown(event) {
    if (upgradeChoices.length) {
      if (!event.repeat && /^Digit[123]$/.test(event.code)) chooseUpgrade(Number(event.code.at(-1))-1);
      return;
    }
    if (active && dragLook && event.code === 'Escape') {
      setPlaying(false);
      return;
    }
    if (active && event.code === 'KeyR') {
      if (kit.capacity && rounds < kit.capacity && !reloadUntil) reloadUntil = enemyTime + kit.reload;
    }
    if (active && !event.repeat) {
      if (event.code === 'Digit1') {
        if(classId==='caveman'&&!charged&&!riding&&enemyTime>=rapidReady){charged=true;rapidReady=enemyTime+abilityCooldown(14);return}
        if (tank && enemyTime >= medkitReady && playerHealth < maxPlayerHealth) {
          medkitFinish = enemyTime + 2;
          medkitReady = enemyTime + abilityCooldown(25);
        } else if (classId === 'soldier' && enemyTime >= rapidReady) {
          rapidUntil = enemyTime + 4;
          rapidReady = enemyTime + abilityCooldown(15);
        } else if (classId === 'boxer' && enemyTime >= rapidReady) uppercut();
        else if (classId === 'janitor' && enemyTime >= rapidReady) sweep();
        else if (classId === 'pirate' && enemyTime >= rapidReady) swordSweep();
        else if (classId === 'alien' && enemyTime >= rapidReady) telekinesis();
        else if (classId === 'santa' && enemyTime >= rapidReady) explosiveGift();
        else if (classId === 'trapper' && enemyTime >= rapidReady && placeDevice('mine')) {
          rapidReady = enemyTime + abilityCooldown(5);
        } else if (classId === 'builder' && enemyTime >= rapidReady && placeDevice('barricade')) {
          rapidReady=enemyTime+abilityCooldown(10);
        } else if (classId === 'engineer' && enemyTime >= rapidReady && placeDevice('turret')) {
          rapidReady = enemyTime + abilityCooldown(16);
        }
      }
      if (event.code === 'Digit2') {
        if(classId==='caveman'){caveMount();return}
        if (tank && grounded && enemyTime >= quakeReady) earthquake();
        else if (classId === 'soldier' && enemyTime >= grenadeReady) throwGrenade();
        else if (classId === 'boxer' && enemyTime >= grenadeReady) dodge();
        else if (classId === 'janitor' && enemyTime >= grenadeReady) placeSoap();
        else if (classId === 'pirate' && enemyTime >= grenadeReady) parrotScream();
        else if (classId === 'alien' && enemyTime >= grenadeReady) summonUfo();
        else if (classId === 'santa' && enemyTime >= grenadeReady) reindeerRush();
        else if (classId === 'trapper' && enemyTime >= grenadeReady && placeDevice('trap')) grenadeReady = enemyTime + abilityCooldown(10);
        else if (classId === 'builder' && enemyTime >= grenadeReady) placeBuilderTurret();
        else if (classId === 'engineer' && enemyTime >= grenadeReady && placeDevice('wall')) grenadeReady = enemyTime + abilityCooldown(10);
      }
    }
    if (!active || !controls.has(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
    if (event.code === 'Space' && !event.repeat) jumpRequested = true;
  }
  document.addEventListener('keyup', (event) => keys.delete(event.code));

  function overlaps(x, z, obstacle) {
    const dx = x - T.MathUtils.clamp(x, obstacle.left, obstacle.right);
    const dz = z - T.MathUtils.clamp(z, obstacle.near, obstacle.far);
    return dx * dx + dz * dz < radius * radius;
  }

  function blocked(x, z) {
    if(pirate && !pirate.land(x,z))return true;
    if (devices.some(item => isBarrier(item) && item.hp > 0 && position.y < (item.baseY??0)+(item.kind==='barricade'?1.5:3) && position.y+2.3>(item.baseY??0) && wallHit(item,x,z,radius))) return true;
    return nearbyObstacles(x,z).some(obstacle => position.y + 2.3 > obstacle.bottom &&
      position.y < obstacle.height - (obstacle.step && grounded ? 0.52 : 0.014) && overlaps(x,z,obstacle));
  }

  function advance(dt) {
    const {side:sideways, forward} = movementInput();
    const speed = (rush ? 0 : riding?2:kit.speed) * (1 + bonus('speed')) * (medkitFinish ? 0.5 : 1) / Math.max(1, Math.hypot(sideways, forward));
    const vx = (sideways * Math.cos(yaw) - forward * Math.sin(yaw)) * speed;
    const vz = (-sideways * Math.sin(yaw) - forward * Math.cos(yaw)) * speed;
    const smoothing = 1 - Math.exp(-dt * 17);
    velocity.x = T.MathUtils.lerp(velocity.x, vx, smoothing);
    velocity.y = T.MathUtils.lerp(velocity.y, vz, smoothing);
    if (jumpRequested && grounded && !riding) {
      vertical = 6.15;
      grounded = false;
    }
    jumpRequested = false;
    const x = T.MathUtils.clamp(position.x + velocity.x * dt, -mapEdge, mapEdge);
    const z = T.MathUtils.clamp(position.z + velocity.y * dt, -mapEdge, mapEdge);
    const oldX = position.x;
    const oldZ = position.z;
    advanceRush(dt);
    if (position.x === oldX && position.z === oldZ) {
      if (!blocked(x, position.z)) position.x = x;
      if (!blocked(position.x, z)) position.z = z;
    }
    vertical -= 14 * dt;
    let floor = groundAt(position.x,position.z);
    for (const obstacle of nearbyObstacles(position.x,position.z)) {
      if (vertical > 0 && position.y + 2.3 <= obstacle.bottom && position.y + 2.3 + vertical * dt > obstacle.bottom && overlaps(position.x,position.z,obstacle)) vertical = 0;
      if (obstacle.height <= position.y + (obstacle.step && grounded ? 0.52 : 0.015) && overlaps(position.x, position.z, obstacle)) {
        floor = Math.max(floor, obstacle.height);
      }
    }
    position.y += vertical * dt;
    grounded = position.y <= floor;
    if (grounded) {
      position.y = floor;
      vertical = 0;
    }
    const travel = Math.hypot(position.x - oldX, position.z - oldZ);
    const difference = Math.atan2(Math.sin(yaw - pig.rotation.y), Math.cos(yaw - pig.rotation.y));
    pig.rotation.y += difference * (1 - Math.exp(-dt * 18));
    stride += travel * 6.6;
    const gait = grounded ? Math.min(1, travel / (dt * 5)) : 0;
    for (let i = 0; i < legs.length; i++) {
      const phase = i === 0 ? 1 : -1;
      const swing = grounded ? Math.sin(stride) * gait * 0.64 * phase : 0.32 * phase;
      legs[i].rotation.x = T.MathUtils.lerp(legs[i].rotation.x, swing, smoothing);
    }
    leftArm.rotation.x = -legs[0].rotation.x * 0.69;
    flash.material.color.setHex(classId === 'soldier' && christmasSkin() ? (enemyTime < rapidUntil && Math.floor(enemyTime*30)%2 ? 0xfff0df : 0xff4969) : 0xffde81);
    const firing=performance.now()<flashUntil;
    flash.visible=firing&&classId!=='alien';
    rightArm.rotation.x = (slope - 0.39) * 0.9 + (flash.visible ? 0.12 : 0);
    if (tank && enemyTime < meleePoseUntil) {
      rightArm.rotation.x = Math.sin((meleePoseUntil-enemyTime)/0.52*Math.PI) * 1.6;
    }
    if (classId === 'boxer') animateBoxingStrike();
    else if (classId === 'pirate') {
      const remaining=meleePoseUntil-enemyTime;
      const swing=remaining>0?Math.sin(remaining/.42*Math.PI):0;
      rightArm.rotation.y=swing*2.1;
      rightArm.rotation.x-=swing*.82;
    } else if (!tank && enemyTime < meleePoseUntil) rightArm.rotation.x = -Math.sin((meleePoseUntil-enemyTime)/0.24*Math.PI)*1.5;
    torso.position.y = gait * Math.abs(Math.sin(stride)) * 0.083;
    pig.position.copy(position);if(riding)pig.position.y+=2.68;
    shadow.position.set(position.x, groundAt(position.x,position.z)+.103, position.z);
    shadow.rotation.z = -pig.rotation.y;
    shadow.material.opacity = 0.31 / (1 + position.y);
  }

  function animateReload() {
    const reloading = active && !upgradeChoices.length && reloadUntil > enemyTime;
    reloadHud.hidden = !reloading;
    reloadBall.visible = reloading && classId === 'santa';
    reloadMagazine.visible = reloading && classId !== 'santa';
    if (!reloading) return;

    const progress = T.MathUtils.clamp(1 - (reloadUntil-enemyTime)/kit.reload,0,1);
    reloadMeter.value = progress;
    const lower = Math.min(1,progress/0.18,(1-progress)/0.19);
    rightArm.rotation.x -= lower*0.56;
    rightArm.rotation.z = lower*0.22;

    if (classId === 'santa') {
      const phase = progress*4 % 1;
      const reach = Math.sin(phase*Math.PI);
      reloadBall.position.set(-0.3+phase*0.68,1.30+reach*0.42,0.42-phase*1.14);
      leftArm.rotation.x = -1.05+reach*2.35;
    } else {
      const withdraw = T.MathUtils.clamp((progress-0.18)/0.28,0,1);
      const insert = T.MathUtils.clamp((progress-0.46)/0.34,0,1);
      const reach = withdraw*(1-insert);
      reloadMagazine.position.set(0.36-0.33*reach,1.28-0.34*reach,-0.52+0.38*reach);
      reloadMagazine.rotation.x = 0.28-0.7*reach;
      reloadMagazine.visible = progress >= 0.13 && progress < 0.84;
      leftArm.rotation.x = 0.12+lower*(1.12-0.5*reach);
    }
  }

  function updateCamera() {
    pivot.copy(position);
    pivot.y += riding?3.5:1.62;
    if (!played || won || playerHealth === 0) {
      desired.set(position.x + lobbyCameraOffset.x, lobbyCameraOffset.y, position.z + lobbyCameraOffset.z);
      cameraPoint.copy(desired);
      camera.position.copy(cameraPoint);
      camera.lookAt(position.x - 2.3, 1.65, position.z - 3.3);
      return;
    }
    const distance = riding?7:4.8;
    desired.set(
      pivot.x + Math.sin(yaw) * Math.cos(slope) * distance + Math.cos(yaw) * 1.05,
      pivot.y + 1.25,
      pivot.z + Math.cos(yaw) * Math.cos(slope) * distance - Math.sin(yaw) * 1.05
    );
    // Shorten the camera arm before walls and car bodies.
    cameraPoint.copy(desired);
    for (let i = 1; i <= 30; i++) {
      const t = i / 30;
      const x = T.MathUtils.lerp(pivot.x, desired.x, t);
      const y = T.MathUtils.lerp(pivot.y, desired.y, t);
      const z = T.MathUtils.lerp(pivot.z, desired.z, t);
      const hit = (woods?nearbyObstacles(x,z):obstacles).some((o) => y > o.bottom - 0.16 && y < o.height + 0.16 &&
        x > o.left - 0.15 && x < o.right + 0.15 && z > o.near - 0.15 && z < o.far + 0.15);
      if (hit) {
        cameraPoint.lerpVectors(pivot, desired, Math.max(0.09, (i - 2) / 30));
        break;
      }
    }
    camera.position.copy(cameraPoint);
    camera.lookAt(
      pivot.x - Math.sin(yaw) * 15,
      pivot.y + Math.tan(0.39 - slope) * 15,
      pivot.z - Math.cos(yaw) * 15
    );
  }

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, graphicsSetting.value === "low" || touchMode ? 1 : 1.6));
    renderer.setSize(innerWidth, innerHeight);
  }
  window.addEventListener('resize', resize);
  resize();
  pig.position.copy(position);
  pig.rotation.y = lobbyFacing;
  shadow.position.set(position.x, groundAt(position.x,position.z)+.103, position.z);
  let previous = performance.now();
  const lobbyTurret = createTeslaMesh(false);
  scene.add(lobbyTurret);
  lobbyTurret.visible = false;
  function animateLobby(time) {
    resetBoxingPose();
    reloadBall.visible=false;
    const phase = (time / 1000) % 10;
    const id = classPicker.value;
    const demo = phase < 3.2;
    pig.rotation.y = lobbyFacing;
    torso.position.y = Math.sin(time / 430) * 0.027;
    leftArm.rotation.x = id === 'engineer' ? (demo ? Math.sin(phase * 8) * 0.45 : -0.75) : 0;
    rightArm.rotation.x = 0;
    rightArm.rotation.y = 0;
    rightArm.rotation.z = 0;
    axe.rotation.z = 0;
    bow.position.y = 0;
    bow.rotation.x = 0;
    flash.material.color.setHex(id === 'soldier' && christmasSkin() ? 0xff5471 : 0xffde81);
    flash.visible = id === 'soldier' && phase < 1.5 && (phase * 4) % 1 < 0.15;
    lobbyTurret.visible = id === 'engineer';
    pig.rotation.z = 0;
    broom.rotation.z = 0;
    lobbyTurret.position.set(position.x + 1.5,position.y,position.z);
    if (id === 'soldier' && demo) {
      rightArm.rotation.y = Math.sin(phase*4)*0.45;
      if (phase > 1.5) rightArm.rotation.z = Math.min(1,(phase-1.5)/1.2) * Math.PI*2;
    } else if (id === 'tank') {
      rightArm.rotation.x = demo && phase < 2.4 ? Math.sin(phase*Math.PI*1.65) * 1.3 : -0.85;
      axe.rotation.z = demo && phase < 2.4 ? 0 : -0.36;
    } else if (id === 'trapper' && demo) {
      rightArm.rotation.x = phase < 0.9 ? -0.4 : 0;
      const t = Math.max(0,Math.min(1,(phase-1)/1.5));
      bow.position.y = Math.sin(t*Math.PI) * 1.1;
      bow.rotation.x = t * Math.PI * 2;
    } else if (id === 'boxer') {
      leftArm.rotation.x = -0.75;
      rightArm.rotation.x = -0.75;
      if (phase < 0.8) {
        const punch = Math.sin((phase % 0.4) / 0.4 * Math.PI) * 0.9;
        if (phase < 0.4) leftArm.rotation.x -= punch;
        else rightArm.rotation.x -= punch;
      } else if (phase < 1.55) {
        rightArm.rotation.x -= Math.sin((phase-0.8)/0.75 * Math.PI) * 1.55;
      } else if (phase < 2.8) {
        torso.position.y += Math.abs(Math.sin((phase-1.55)*12))*0.17;
      } else if (phase < 3.35) {
        const clap = Math.sin((phase-2.8)/0.55*Math.PI);
        rightArm.rotation.y = 0.40*clap;
        rightArm.rotation.z = 0.45*clap;
        leftArm.rotation.x = -1.15;
      }
    } else if (id === 'janitor') {
      rightArm.rotation.x = -0.32;
      if (phase < 1.15) rightArm.rotation.y = Math.sin(phase*11)*0.52;
      else if (phase < 2.1) broom.rotation.z = (phase-1.15)/0.95 * Math.PI*2;
      else if (phase < 3.55) {
        const slip = Math.sin((phase-2.1)/1.45*Math.PI);
        pig.rotation.z = -slip * 0.87;
        torso.position.y -= slip * 0.46;
        rightArm.rotation.z = slip * 0.8;
      } else {
        pig.rotation.z = 0.09;
        broom.rotation.z = -0.12;
      }
    } else if (id === 'builder') {
      rightArm.rotation.x=demo?Math.sin(phase*8)*.22:-.4;
      if(demo&&phase<1.3)flash.visible=(phase*3)%1<.15;
    } else if (id === 'engineer') {
      rightArm.rotation.x = demo ? Math.sin(phase * 8) * 0.35 : -0.75;
      if (demo && phase > 1.8 && phase < 2.3) legs[1].rotation.x = -0.8 * Math.sin((phase-1.8)*Math.PI*2);
      else legs[1].rotation.x = 0;
    }
  }
  globalThis.burgerChristmasSkins?.control('soldier','Gingerbread Soldier', document.getElementById('soldier-skins'), showSelection);
  // Keep a live match in this browser tab across document reloads.
  const roundKey = roundStorageKey;
  let lastRoundSave = 0;
  function saveRound() {
    try {
      if (!played || won || playerHealth <= 0) {
        sessionStorage.removeItem(roundKey);
        return;
      }
      const enemies = bongos.map(({model,center,limbs,type,stairs,...data}) => ({
        ...data,position:model.position.toArray(),rotation:model.rotation.toArray().slice(0,3),
        stairsIndex:stairways.indexOf(stairs)
      }));
      const enemyIndices = set => [...set].map(enemy=>bongos.indexOf(enemy)).filter(index=>index>=0);
      const snapshot = {
        cave:mammoth&&{...mammoth,pos:beast.position.toArray(),riding},charged,
        alienNextShot,alienShotReady,ufo,
        mapId,woodsState:woods?.snapshot(),classId,upgradeLevels,upgradeChoices,megaOffer,wave,waveTotal,waveClearedAt,pending,enemyTime,
        maxPlayerHealth,playerHealth,nextHeal:Number.isFinite(nextHeal)?nextHeal:null,nextAttack,nextSpawn,spawnIndex,
        seed,position:position.toArray(),velocity:velocity.toArray(),yaw,slope,vertical,grounded,stride,
        rounds,reloadUntil,medkitFinish,rapidUntil,rapidReady,grenadeReady,medkitReady,quakeReady,
        dodgeUntil,meleePoseUntil,uppercutPoseUntil,swingUntil,leftPunch,
        shotDelay:Math.max(0,shotUntil-performance.now()),
        enemies,devices:devices.map(({mesh,...data})=>data),
        soap:soap&&{position:soap.mesh.position.toArray(),expires:soap.expires,seen:enemyIndices(soap.seen)},
        grenade,gift,snowTrail,rush:rush&&{...rush,hit:enemyIndices(rush.hit)},
        blast:blastUntil>enemyTime?{until:blastUntil,size:blastSize,position:blast.position.toArray(),color:blast.material.color.getHex()}:null
      };
      sessionStorage.setItem(roundKey,JSON.stringify(snapshot));
    } catch {}
  }
  function restoreRound() {
    let data;
    try { data=JSON.parse(sessionStorage.getItem(roundKey)); } catch { return; }
    if (!data || !Object.hasOwn(classes,data.classId) || !Number.isFinite(data.playerHealth) ||
      data.playerHealth<=0 || !Array.isArray(data.pending) || !Array.isArray(data.enemies) ||
      !Number.isInteger(data.wave) || data.wave<1 || data.wave>waves.length) return;
    try {
      resetRound(data.classId);
      woods?.restore(data.woodsState);
      classPicker.value=data.classId;
      for (const id of Object.keys(upgradeLevels)) {
        const level=data.upgradeLevels?.[id];
        if (Number.isInteger(level)&&level>=0&&level<=3)upgradeLevels[id]=level;
      }
      ({wave,waveTotal,waveClearedAt,enemyTime,maxPlayerHealth,playerHealth,nextAttack,nextSpawn,
        yaw,slope,vertical,grounded,stride,rounds,reloadUntil,medkitFinish,rapidUntil,rapidReady,grenadeReady,
        medkitReady,quakeReady,dodgeUntil,meleePoseUntil,uppercutPoseUntil,swingUntil,leftPunch}=data);
      // performance.now() starts again after navigation. Older builds saved an absolute timestamp.
      shotUntil=performance.now()+Math.max(0,data.shotDelay??0);
      nextHeal=data.nextHeal??Infinity;
      pending=[...data.pending];
      position.fromArray(data.position);
      if(classId==='caveman'){
        charged=!!data.charged;
        if(data.cave?.hp>0){mammoth={hp:data.cave.hp,ready:data.cave.ready,walk:data.cave.walk};beast.position.fromArray(data.cave.pos);beast.visible=true;riding=!!data.cave.riding}
      }
      healZone=Boolean(woods?.centerHeal(position));
      velocity.fromArray(data.velocity);
      pig.position.copy(position);
      pig.rotation.y=yaw;
      for (const saved of data.enemies) {
        const {position:point,rotation,stairsIndex,...properties}=saved;
        spawnBongo(saved.typeIndex,{x:point[0],z:point[2]},saved.wolf);
        const enemy=bongos.at(-1);
        Object.assign(enemy,properties);
        enemy.model.position.fromArray(point);
        enemy.model.rotation.set(...rotation);
        enemy.stairs=stairways[stairsIndex]??null;
      }
      alienNextShot=data.alienNextShot===1?1:0;
      alienShotReady=data.alienShotReady??0;
      ufo=data.ufo??null;
      spawnIndex=data.spawnIndex;
      seed=data.seed;
      for (const item of data.devices??[]) createDevice(item);
      const enemySet=indices=>new Set(indices.map(index=>bongos[index]).filter(Boolean));
      const vector=point=>new T.Vector3(point.x,point.y,point.z);
      const trail=value=>value&&({...value,from:vector(value.from),to:vector(value.to)});
      if(data.soap){
        const at=new T.Vector3().fromArray(data.soap.position);
        at.y-=.12;
        createSoap(at,data.soap.expires);
        soap.seen=enemySet(data.soap.seen);
      }
      grenade=data.grenade;
      if(grenade){
        grenadeModel.visible=true;
        grenadeModel.material=christmasSkin()?invisibleGrenade:greenGrenade;
        chocolate.visible=christmasSkin();
      }
      gift=trail(data.gift);giftModel.visible=Boolean(gift);
      snowTrail=trail(data.snowTrail);snowball.visible=Boolean(snowTrail);
      rush=data.rush&&{...data.rush,hit:enemySet(data.rush.hit)};
      if(data.blast){
        blastUntil=data.blast.until;blastSize=data.blast.size;
        blast.position.fromArray(data.blast.position);
        blast.material.color.setHex(data.blast.color);
      }
      waveHud.textContent=wave+' / 25';
      updateWaveMeter();updateApocalypseTimer();showPlayerHealth();showWeaponDamage();
      played=true;dragLook=true;
      upgradeChoices=Array.isArray(data.upgradeChoices)?data.upgradeChoices:[];
      megaOffer=Boolean(data.megaOffer);
      if(upgradeChoices.length){
        setPlaying(true);
        showUpgradeCards(upgradeChoices);
      } else {
        setPlaying(false);
        showError('Din runda är sparad. Tryck Fortsätt för att spela vidare.');
      }
    } catch {
      played=false;
      clearRoundScene();
      setPlaying(false);
    }
  }
  window.addEventListener('beforeunload',saveRound);
  window.addEventListener('pagehide',saveRound);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveRound();});
  restoreRound();

  const zoneHud=document.querySelector('#woods-zone');
  function updateWoods(dt){
    if(!woods)return;
    function lavaDamage(amount){
      if(playerHealth<=0)return;
      playerHealth=Math.max(0,playerHealth-amount);
      nextHeal=enemyTime+regenDelay+healingInterval();
      showPlayerHealth();
      if(playerHealth<=0){setPlaying(false);document.exitPointerLock?.();showError('Du dog av lavan.');}
    }
    const state=woods.update(enemyTime,dt,position,lavaDamage,damageBongo,bongos,()=>{
      progress.salami=Math.round((progress.salami+salamiMultiplier())*100)/100;
      saveProgress();
    });
    const nearVolcano=Math.hypot(position.x-woods.locations.volcano.x,position.z-woods.locations.volcano.z)<70;
    zoneHud.textContent=state.warning?'⚠ VULKANUTBROTT OM '+Math.ceil(60-enemyTime%60)+' s':state.active?'🌋 Vulkanen har utbrott!':woods.centerHeal(position)?'💚 Center Tree · 2× regeneration':nearVolcano?'Mega Volcano':'Great Woods';

  }
  zoneHud.hidden=!woods&&!pirate;
  renderer.setAnimationLoop((now) => {
    const dt = T.MathUtils.clamp((now - previous) / 1000, 0.001, 0.035);
    previous = now;
    pollController(dt);
    const aimFov = active && padAim ? 46 : 61;
    if (camera.fov !== aimFov) {
      const fov = T.MathUtils.lerp(camera.fov,aimFov,1-Math.exp(-dt*17));
      camera.fov = Math.abs(fov-aimFov)<0.02 ? aimFov : fov;
      camera.updateProjectionMatrix();
    }
    if (active && !upgradeChoices.length) {
      yaw -= stickAxis(touchLook.x)*1.06*dt;
      slope = T.MathUtils.clamp(slope + stickAxis(touchLook.y)*0.64*dt,0.09,0.97);
      advance(dt);
      if(classId==='caveman')updateCave(dt);
      updateHealZone();
      updateEnemies(dt);
      if(active&&!upgradeChoices.length)updateWoods(dt);
      updateHealthRegen();
      if (active && !upgradeChoices.length) updateAbilities();
    }
    const lobby = !active && (!played || won || playerHealth === 0);
    if (lobby) animateLobby(now);
    else {
      pig.rotation.z = 0;
      broom.rotation.z = 0;
      lobbyTurret.visible = false;
      if(classId!=='pirate'||!active)rightArm.rotation.y=0;
      rightArm.rotation.z=axe.rotation.z=bow.position.y=bow.rotation.x=0;
    }
    animateReload();
    if(classId==='alien'){
      const firing=active&&performance.now()<flashUntil;
      spaceGuns[0].muzzle.visible=firing&&alienNextShot===1;
      spaceGuns[1].muzzle.visible=firing&&alienNextShot===0;
    }
    if(classId==='pirate'){
      const swinging=enemyTime<meleePoseUntil;
      const gunDrawn=active&&!swinging&&(reloadUntil>enemyTime||performance.now()<shotUntil);
      handgun.visible=gunDrawn;
      holsteredPistol.visible=cutlass.visible=!gunDrawn;
    }
    updateCamera();
    if(woods&&active&&woods.eruption(enemyTime).warning&&Math.hypot(position.x-woods.locations.volcano.x,position.z-woods.locations.volcano.z)<70){
      camera.position.x+=Math.sin(enemyTime*39)*.07;
      camera.position.y+=Math.sin(enemyTime*52)*.06;
    }
    updateDayNight(enemyTime);
    if(pirate){
      const phase={day:'Dag',evening:'Kväll',night:'Natt',morning:'Morgon'}[dayNightState(enemyTime).phase];
      const label=pirate.area(position.x,position.z)+' · '+phase;
      if(zoneHud.textContent!==label)zoneHud.textContent=label;
    }
    updateBongoHitFlashes(now);
    renderer.render(scene, camera);
    if (active && now-lastRoundSave>=500) {
      lastRoundSave=now;
      saveRound();
    }
  });
}


