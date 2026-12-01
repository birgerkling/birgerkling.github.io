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
  const scene = new T.Scene();
  scene.background = new T.Color(0xc6a589);
  scene.fog = new T.FogExp2(0xc6a589, 0.010);
  const camera = new T.PerspectiveCamera(61, 1, 0.08, 260);
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  document.body.prepend(renderer.domElement);

  scene.add(new T.HemisphereLight(0xffe3bf, 0x57594e, 2.0));
  const sun = new T.DirectionalLight(0xffce9c, 2.25);
  sun.position.set(-35, 22, 16);
  scene.add(sun);

  const materials = new Map();
  const cube = new T.BoxGeometry();
  const obstacles = [];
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

  function solid(x, z, w, d, height) {
    obstacles.push({ left: x - w / 2, right: x + w / 2, near: z - d / 2, far: z + d / 2, height });
  }

  const dirt = [0x6d6750, 0x786c50, 0x777359];
  const walls = [0x6d6c62, 0x78705a, 0x8d6d59, 0x777a6f, 0x9f886b];
  const asphalt = 0x3d4140;
  box(scene, 0x837956, 0, -0.23, 0, 245, 0.36, 245);
  for (let street = -3; street <= 3; street++) {
    const center = street * 26;
    box(scene, asphalt, center, -0.045, 0, 8, 0.12, 170);
    box(scene, asphalt, 0, -0.043, center, 170, 0.12, 8);
    for (let block = -3; block < 3; block++) {
      const startAt = block * 26;
      for (let i = 8; i <= 20; i += 4) {
        const line = pick([0x94835c, 0x776e51, 0xafa074]);
        box(scene, line, center, 0.022, startAt + i, 0.11, 0.015, 1.6);
        box(scene, line, startAt + i, 0.023, center, 1.6, 0.015, 0.11);
      }
    }
  }

  function building(x, z, w, d, h) {
    const wall = pick(walls);
    box(scene, 0x413e35, x + 1.35, 0.083, z - 1.05, w + 2.4, 0.015, d + 2);
    box(scene, wall, x, h / 2, z, w, h, d);
    box(scene, 0x56534a, x, h + 0.12, z, w + 0.2, 0.24, d + 0.2);
    solid(x, z, w + 0.2, d + 0.2, h + 0.25);
    for (const side of [-1, 1]) {
      for (let y = 2.1; y < h - 0.45; y += 2.35) {
        for (let offset = -w / 2 + 1; offset < w / 2 - 0.55; offset += 2) {
          if (random() < 0.19) continue;
          const pane = pick([0x252b2a, 0x353b39, 0x4b5350, 0x343330]);
          box(scene, pane, x + offset, y, z + side * (d / 2 + 0.012), 1.12, 1.15, 0.04);
        }
        for (let offset = -d / 2 + 1; offset < d / 2 - 0.55; offset += 2) {
          if (random() < 0.19) continue;
          box(scene, pick([0x292d2b, 0x444742, 0x343330]), x + side * (w / 2 + 0.012), y, z + offset, 0.04, 1.15, 1.07);
        }
      }
    }
    box(scene, 0x373634, x + w * 0.22, 0.85, z + d / 2 + 0.03, 1.12, 1.7, 0.06);
    if (random() > 0.25) {
      const extension = box(scene, wall, x - w * 0.19, h + 0.62, z + d * 0.15, w * 0.42, 1.15, d * 0.48);
      extension.rotation.y = random() * 0.12;
    }
  }

  const rock = new T.DodecahedronGeometry(1, 0);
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

  for (let ix = -3; ix < 3; ix++) {
    for (let iz = -3; iz < 3; iz++) {
      const x = ix * 26 + 13;
      const z = iz * 26 + 13;
      box(scene, 0x858175, x, -0.006, z, 18, 0.14, 18);
      box(scene, pick(dirt), x, 0.066, z, 15.1, 0.055, 15.1);
      if ((ix === 0 && iz === -1) || random() > 0.22) {
        building(x - 0.8, z - 0.4, 8.8 + random() * 4.6, 8.5 + random() * 4.2, 4.1 + random() * 10.5);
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

  const target = new T.Group();
  target.position.set(-2.5, 0, -77);
  scene.add(target);
  box(target, 0x615042, 0, 0.66, 0, 0.18, 1.32, 0.17);
  box(target, 0x615042, 0, 0.06, 0, 0.95, 0.12, 0.64);
  const board = box(target, 0xffc782, 0, 1.61, 0, 1.36, 1.35, 0.18);
  board.material = material(0xffc782).clone();
  const bullseye = new T.CircleGeometry(1, 18);
  shape(target, bullseye, 0x71382c, 0, 1.61, 0.094, 0.49, 0.49, 1);
  shape(target, bullseye, 0xf1b56a, 0, 1.61, 0.096, 0.31, 0.31, 1);
  shape(target, bullseye, 0x71382c, 0, 1.61, 0.098, 0.14, 0.14, 1);
  solid(target.position.x, target.position.z, 1.36, 0.45, 2.29);
  const targetCollider = obstacles.at(-1);

  const pig = new T.Group();
  scene.add(pig);
  const torso = new T.Group();
  pig.add(torso);
  const body = new T.IcosahedronGeometry(1, 1);
  const ear = new T.ConeGeometry(1, 1, 3);
  shape(torso, body, 0xd8897e, 0, 1.16, 0.07, 0.43, 0.56, 0.33);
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
  shape(torso, new T.TorusGeometry(0.13, 0.04, 4, 9, Math.PI * 1.65), 0xe39788, 0.02, 1, 0.4, 1, 1, 1).rotation.z = -0.6;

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
  box(leftArm, 0x513b37, -0.055, -0.46, -0.035, 0.19, 0.16, 0.22);
  const rightArm = new T.Group();
  torso.add(rightArm);
  rightArm.position.set(0.4, 1.45, -0.12);
  box(rightArm, 0xc77a70, 0, -0.13, -0.2, 0.19, 0.22, 0.46);
  box(rightArm, 0x513b37, 0, -0.10, -0.43, 0.19, 0.18, 0.2);
  const handgun = new T.Group();
  rightArm.add(handgun);
  box(handgun, 0x2b2d32, 0, -0.01, -0.45, 0.13, 0.25, 0.13);
  box(handgun, 0x42454d, 0, 0.095, -0.56, 0.15, 0.14, 0.39);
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
  let rapidUntil = 0;
  let rapidReady = 0;
  let grenadeReady = 0;
  let grenade = null;
  let blastUntil = 0;
  const rapidHud = document.querySelector('#rapid-status');
  const grenadeHud = document.querySelector('#grenade-status');
  const classPicker = document.querySelector('#class-picker');
  const classHud = document.querySelector('#class-status');
  const weaponHud = document.querySelector('#weapon-status');
  const attackHud = document.querySelector('#attack-status');
  const abilityOne = document.querySelector('#ability-one');
  const abilityTwo = document.querySelector('#ability-two');
  let tank = false;
  let medkitReady = 0;
  let quakeReady = 0;
  let swingUntil = 0;
  let blastSize = 6;
  const grenadeModel = shape(scene, rock, 0x6a873f, 0, 0, 0, 0.19, 0.23, 0.19);
  grenadeModel.visible = false;
  const blast = new T.Mesh(new T.RingGeometry(0.82, 1, 40), new T.MeshBasicMaterial({
    color: 0xffc36a, transparent: true, depthWrite: false, side: T.DoubleSide
  }));
  blast.rotation.x = -Math.PI / 2;
  blast.visible = false;
  scene.add(blast);
  const blastRadius = 6;
  let health = 100;
  const targetHud = document.querySelector('#target-health');
  const shotRay = new T.Raycaster();
  const impact = new T.Vector3();
  const bounds = obstacles.filter(o => o !== targetCollider).map(o => new T.Box3(
    new T.Vector3(o.left, 0, o.near), new T.Vector3(o.right, o.height, o.far)
  ));

  const bongos = [];
  const entrances = [[1.65,-78], [78,0], [-78,0], [0,78], [52,-78], [-52,78]];
  const bongoTypes = [
    { name: 'Grön', suit: 0x6f984b, hair: 0x4c362a, lips: 0xd8988e, hp: 70, speed: 2.55 },
    { name: 'Lila', suit: 0xa260ca, hair: 0x602e83, lips: 0xe1a1be, hp: 40, speed: 4.25 },
    { name: 'Ljusblå', suit: 0x92d2ed, hair: 0x4c78ad, lips: 0xd894a1, hp: 30, speed: 6.9 }
  ];
  const biteDamage = 10;
  const regenDelay = 3;
  const regenInterval = 5;
  const maxBongos = 40;
  const enemyRadius = 0.49;
  const navSize = 81;
  const navOrigin = -80;
  const walkable = new Uint8Array(navSize * navSize);
  const distances = new Int16Array(walkable.length);
  const queue = new Int16Array(walkable.length);
  const playerHud = document.querySelector('#player-health');
  const waveHud = document.querySelector('#bongo-wave');
  let maxPlayerHealth = 100;
  let playerHealth = maxPlayerHealth;
  let nextHeal = Infinity;
  let nextAttack = 0;
  let nextSpawn = 0;
  let wave = 0;
  let spawnIndex = 0;
  let enemyTime = 0;
  let goalCell = -1;

  function navX(cell) { return navOrigin + (cell % navSize) * 2; }
  function navZ(cell) { return navOrigin + Math.floor(cell / navSize) * 2; }

  function enemyBlocked(x, z) {
    return obstacles.some(o => {
      const dx = x - T.MathUtils.clamp(x, o.left, o.right);
      const dz = z - T.MathUtils.clamp(z, o.near, o.far);
      return dx * dx + dz * dz < enemyRadius * enemyRadius;
    });
  }

  for (let cell = 0; cell < walkable.length; cell++) {
    walkable[cell] = Number(!enemyBlocked(navX(cell), navZ(cell)));
  }

  function nearestCell(x, z, reachable = false) {
    const col = T.MathUtils.clamp(Math.round((x - navOrigin) / 2), 0, navSize - 1);
    const row = T.MathUtils.clamp(Math.round((z - navOrigin) / 2), 0, navSize - 1);
    let nearest = -1;
    let best = Infinity;
    for (let r = Math.max(0, row - 2); r <= Math.min(navSize - 1, row + 2); r++) {
      for (let c = Math.max(0, col - 2); c <= Math.min(navSize - 1, col + 2); c++) {
        const cell = r * navSize + c;
        if (!walkable[cell] || (reachable && distances[cell] < 0)) continue;
        const distance = (navX(cell) - x) ** 2 + (navZ(cell) - z) ** 2;
        if (distance >= best) continue;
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

  function updateRoutes() {
    const goal = nearestCell(position.x, position.z);
    if (goal === goalCell) return;
    goalCell = goal;
    distances.fill(-1);
    if (goal < 0) return;
    let head = 0;
    let tail = 1;
    queue[0] = goal;
    distances[goal] = 0;
    while (head < tail) {
      const cell = queue[head++];
      for (const next of neighbors(cell)) {
        if (!walkable[next] || distances[next] !== -1) continue;
        if (enemyBlocked((navX(cell) + navX(next)) / 2, (navZ(cell) + navZ(next)) / 2)) continue;
        distances[next] = distances[cell] + 1;
        queue[tail++] = next;
      }
    }
  }

  function clearPath(x, z, toX, toZ) {
    const length = Math.hypot(toX - x, toZ - z);
    if (length > 12) return false;
    const steps = Math.max(1, Math.ceil(length / 0.45));
    for (let i = 1; i <= steps; i++) {
      if (enemyBlocked(T.MathUtils.lerp(x, toX, i / steps), T.MathUtils.lerp(z, toZ, i / steps))) return false;
    }
    return true;
  }

  function spawnBongo([x, z] = entrances[spawnIndex % entrances.length]) {
    const type = bongoTypes[spawnIndex++ % bongoTypes.length];
    const { suit, hair, lips } = type;
    const model = new T.Group();
    model.name = 'Bongo';
    model.userData.type = type.name;
    model.position.set(x, 0, z);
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
    bongos.push({ model, center, limbs, hp: type.hp, speed: type.speed, stride: 0 });
  }

  function updateEnemies(dt) {
    enemyTime += dt;
    if (enemyTime >= nextSpawn) {
      wave++;
      waveHud.textContent = wave + 1;
      const incoming = Math.min(wave, 6, maxBongos - bongos.length);
      for (let i = 0; i < incoming; i++) spawnBongo();
      nextSpawn = enemyTime + Math.max(4, 11 - wave);
    }
    updateRoutes();
    for (const enemy of bongos) {
      const p = enemy.model.position;
      if (enemy.impact) {
        const impulse = enemy.impact;
        const x = p.x + impulse.x * dt;
        const z = p.z + impulse.z * dt;
        if (Math.abs(x) <= 82 && Math.abs(z) <= 82 && !enemyBlocked(x, z)) {
          p.x = x;
          p.z = z;
        }
        impulse.time -= dt;
        if (impulse.airborne) {
          p.y = Math.max(0, p.y + impulse.vertical * dt);
          impulse.vertical -= 19 * dt;
          if (p.y === 0 && impulse.vertical <= 0) enemy.impact = null;
        } else if (impulse.time <= 0) {
          enemy.impact = null;
        }
        continue;
      }
      const gap = Math.hypot(position.x - p.x, position.z - p.z);
      let toX = position.x;
      let toZ = position.z;
      const direct = clearPath(p.x, p.z, toX, toZ);
      if (!direct) {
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
      if (distance > 0.035) enemy.model.rotation.y = Math.atan2(-dx, -dz);
      if ((!direct || gap > 1.05) && distance > 0.035) {
        const step = Math.min(enemy.speed * dt, distance);
        const x = p.x + dx / distance * step;
        const z = p.z + dz / distance * step;
        if (!enemyBlocked(x, z)) {
          p.set(x, 0, z);
          enemy.stride += step * 5.7;
        }
      }
      const gait = gap > 1.05 ? Math.sin(enemy.stride) * 0.63 : 0;
      for (const { leg, arm, side } of enemy.limbs) {
        leg.rotation.x = gait * side;
        arm.rotation.x = gap < 1.65 ? -1.05 : -gait * side;
      }
      enemy.center.position.y = Math.abs(gait) * 0.1;
      if (direct && gap < 1.65 && position.y < 1.25 && enemyTime >= nextAttack) {
        nextAttack = enemyTime + 0.85;
        playerHealth = Math.max(0, playerHealth - biteDamage);
        nextHeal = enemyTime + regenDelay + regenInterval;
        playerHud.textContent = playerHealth + ' / ' + maxPlayerHealth;
        if (playerHealth === 0) {
          setPlaying(false);
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
          showError('Bongos fick tag i dig.');
          break;
        }
      }
    }
  }

  function updateHealthRegen() {
    if (playerHealth === 0 || playerHealth >= maxPlayerHealth || enemyTime < nextHeal) return;
    playerHealth++;
    nextHeal += regenInterval;
    playerHud.textContent = playerHealth + ' / ' + maxPlayerHealth;
  }

  function resetRound() {
    tank = classPicker.value === 'tank';
    classHud.textContent = tank ? 'TANK' : 'SOLDIER';
    weaponHud.textContent = tank ? 'AXE · 20 skada' : 'HANDGUN · 10 skada';
    attackHud.textContent = tank ? 'Svinga' : 'Skjut';
    abilityOne.textContent = tank ? 'Medkit' : 'Rapid Fire';
    abilityTwo.textContent = tank ? 'Earthquake' : 'Granat';
    handgun.visible = !tank;
    axe.visible = tank;
    for (const enemy of bongos) enemy.model.removeFromParent();
    bongos.length = 0;
    spawnIndex = 0;
    enemyTime = 0;
    shotUntil = 0;
    flashUntil = 0;
    rapidUntil = 0;
    rapidReady = 0;
    medkitReady = 0;
    quakeReady = 0;
    swingUntil = 0;
    grenadeReady = 0;
    grenade = null;
    grenadeModel.visible = false;
    blastUntil = 0;
    blast.visible = false;
    nextAttack = 0;
    nextSpawn = 7;
    wave = 0;
    waveHud.textContent = '1';
    maxPlayerHealth = tank ? 150 : 100;
    playerHealth = maxPlayerHealth;
    nextHeal = Infinity;
    playerHud.textContent = playerHealth + ' / ' + maxPlayerHealth;
    health = 100;
    targetHud.textContent = '100 / 100';
    position.set(0.7, 0, -62);
    pig.position.copy(position);
    velocity.set(0, 0);
    vertical = 0;
    grounded = true;
    yaw = 0.21;
    slope = 0.39;
    spawnBongo([0, -78]);
    spawnBongo([-5.2, -78]);
    spawnBongo([5.2, -78]);
  }

  function damageBongo(enemy, damage) {
    enemy.hp -= damage;
    if (enemy.hp > 0) return;
    enemy.model.removeFromParent();
    bongos.splice(bongos.indexOf(enemy), 1);
  }

  function pushBongo(enemy, speed, airborne = false) {
    const dx = enemy.model.position.x - position.x;
    const dz = enemy.model.position.z - position.z;
    const distance = Math.hypot(dx, dz) || 1;
    enemy.impact = { x: dx / distance * speed, z: dz / distance * speed,
      time: 0.24, airborne, vertical: airborne ? 9 : 0 };
    if (airborne) enemy.model.position.y = Math.max(0.01, enemy.model.position.y);
  }

  function swingAxe() {
    if (enemyTime < swingUntil) return;
    swingUntil = enemyTime + 0.52;
    for (const enemy of [...bongos]) {
      const p = enemy.model.position;
      const dx = p.x - position.x;
      const dz = p.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 3.2 || Math.abs(p.y - position.y) > 1.6 ||
          -Math.sin(yaw) * dx - Math.cos(yaw) * dz < distance * 0.55 ||
          !clearPath(position.x, position.z, p.x, p.z)) continue;
      damageBongo(enemy, 20);
      if (enemy.hp > 0) pushBongo(enemy, 8, p.y > 0);
    }
  }

  function earthquake() {
    quakeReady = enemyTime + 12;
    swingUntil = Math.max(swingUntil, enemyTime + 0.52);
    showBlast(position.x, position.z, 7, 0xffae6d);
    for (const enemy of [...bongos]) {
      const p = enemy.model.position;
      if (Math.hypot(p.x - position.x, p.z - position.z) > 7) continue;
      damageBongo(enemy, 30);
      if (enemy.hp > 0) pushBongo(enemy, 2.8, true);
    }
  }

  function showBlast(x, z, radius, color) {
    blast.position.set(x, 0.15, z);
    blast.material.color.setHex(color);
    blastSize = radius;
    blastUntil = enemyTime + 0.48;
  }

  function throwGrenade() {
    grenadeReady = enemyTime + 9;
    grenade = { started: enemyTime, x: position.x, z: position.z, height: position.y + 1.5,
      dx: -Math.sin(yaw) * 10, dz: -Math.cos(yaw) * 10 };
    grenadeModel.position.set(grenade.x, grenade.height, grenade.z);
    grenadeModel.visible = true;
  }

  function updateAbilities() {
    if (!tank && fireHeld && enemyTime < rapidUntil) shoot();
    const firstReady = tank ? medkitReady : rapidReady;
    const secondReady = tank ? quakeReady : grenadeReady;
    rapidHud.textContent = !tank && enemyTime < rapidUntil ? 'Aktiv' :
      enemyTime < firstReady ? Math.ceil(firstReady - enemyTime) + ' s' : 'Redo';
    grenadeHud.textContent = enemyTime < secondReady ? Math.ceil(secondReady - enemyTime) + ' s' : 'Redo';
    if (grenade) {
      const age = enemyTime - grenade.started;
      const t = Math.min(1, age / 1.5);
      grenadeModel.position.set(grenade.x + grenade.dx * t,
        0.22 + grenade.height * (1 - t) + 22 * t * (1 - t), grenade.z + grenade.dz * t);
      grenadeModel.rotation.x = t * 9;
      if (age >= 2) {
        const { x, z } = grenadeModel.position;
        grenade = null;
        grenadeModel.visible = false;
        showBlast(x, z, blastRadius, 0xffc36a);
        for (const enemy of [...bongos]) {
          if (Math.hypot(enemy.model.position.x - x, enemy.model.position.z - z) <= blastRadius) {
            damageBongo(enemy, 25);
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
    if (!active || performance.now() < shotUntil) return;
    shotUntil = performance.now() + (enemyTime < rapidUntil ? 45 : 105);
    flashUntil = performance.now() + 33;
    updateCamera();
    camera.updateMatrixWorld();
    shotRay.setFromCamera(new T.Vector2(), camera);
    board.updateWorldMatrix(true, false);
    const hit = shotRay.intersectObject(board)[0];
    let distance = hit?.distance ?? Infinity;
    let struck = null;
    for (const enemy of bongos) {
      enemy.model.updateWorldMatrix(true, true);
      const contact = shotRay.intersectObject(enemy.model, true)[0];
      if (contact && contact.distance < distance) {
        struck = enemy;
        distance = contact.distance;
      }
    }
    if (distance === Infinity || bounds.some(bound => shotRay.ray.intersectBox(bound, impact) &&
      impact.distanceTo(shotRay.ray.origin) < distance)) return;
    if (struck) {
      damageBongo(struck, 10);
      return;
    }
    health = Math.max(0, health - 10);
    targetHud.textContent = health + ' / 100';
    board.material.emissive.setHex(0x993e18);
    if (health === 0) targetHud.textContent += ' · Tavlan nere · R för ny tavla';
  }
  const position = new T.Vector3(0.7, 0, -62);
  const velocity = new T.Vector2();
  const pivot = new T.Vector3();
  const desired = new T.Vector3();
  const cameraPoint = new T.Vector3();
  const radius = 0.78;

  function setPlaying(playing) {
    active = playing;
    screen.hidden = playing;
    hud.hidden = !playing;
    classPicker.disabled = playing || (played && playerHealth > 0);
    keys.clear();
    dragging = false;
    fireHeld = false;
    jumpRequested = false;
    document.querySelector('#camera-help').textContent = dragLook ? 'Högerdra för kamera' : 'Kamera';
    if (playing) {
      played = true;
      status.hidden = true;
      start.blur();
    } else {
      start.textContent = playerHealth === 0 ? 'Spela igen' : played ? 'Fortsätt' : 'Spela';
    }
  }

  start.addEventListener('click', () => {
    if (!played || playerHealth === 0) resetRound();
    try {
      const result = renderer.domElement.requestPointerLock();
      if (result?.catch) result.catch(pointerLockError);
    } catch {
      pointerLockError();
    }
  });
  function pointerLockError() {
    if (active) return;
    dragLook = true;
    setPlaying(true);
  }
  renderer.domElement.addEventListener('mousedown', (event) => {
    if (!active) return;
    if (dragLook && event.button === 2) dragging = true;
    if (event.button === 0) {
      fireHeld = true;
      if (tank) swingAxe();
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
    } else if (active && !dragLook) {
      setPlaying(false);
    }
  });
  document.addEventListener('pointerlockerror', pointerLockError);
  window.addEventListener('blur', () => {
    keys.clear();
    if (active && dragLook) setPlaying(false);
    else if (active) document.exitPointerLock();
  });
  document.addEventListener('mousemove', (event) => {
    if (!active || (dragLook && !dragging)) return;
    yaw -= event.movementX * 0.0026;
    slope = T.MathUtils.clamp(slope + event.movementY * 0.0022, 0.09, 0.97);
  });
  document.addEventListener('keydown', (event) => {
    if (active && dragLook && event.code === 'Escape') {
      setPlaying(false);
      return;
    }
    if (active && event.code === 'KeyR') {
      health = 100;
      targetHud.textContent = '100 / 100';
    }
    if (active && !event.repeat) {
      if (event.code === 'Digit1') {
        if (tank && enemyTime >= medkitReady && playerHealth < maxPlayerHealth) {
          playerHealth = Math.min(maxPlayerHealth, playerHealth + 20);
          playerHud.textContent = playerHealth + ' / ' + maxPlayerHealth;
          medkitReady = enemyTime + 14;
        } else if (!tank && enemyTime >= rapidReady) {
          rapidUntil = enemyTime + 3;
          rapidReady = enemyTime + 12;
        }
      }
      if (event.code === 'Digit2') {
        if (tank && grounded && enemyTime >= quakeReady) earthquake();
        else if (!tank && enemyTime >= grenadeReady) throwGrenade();
      }
    }
    if (!active || !controls.has(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
    if (event.code === 'Space' && !event.repeat) jumpRequested = true;
  });
  document.addEventListener('keyup', (event) => keys.delete(event.code));

  function overlaps(x, z, obstacle) {
    const dx = x - T.MathUtils.clamp(x, obstacle.left, obstacle.right);
    const dz = z - T.MathUtils.clamp(z, obstacle.near, obstacle.far);
    return dx * dx + dz * dz < radius * radius;
  }

  function blocked(x, z) {
    return obstacles.some((obstacle) => position.y < obstacle.height - 0.014 && overlaps(x, z, obstacle));
  }

  function advance(dt) {
    const sideways = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const speed = 7.5 / Math.max(1, Math.hypot(sideways, forward));
    const vx = (sideways * Math.cos(yaw) - forward * Math.sin(yaw)) * speed;
    const vz = (-sideways * Math.sin(yaw) - forward * Math.cos(yaw)) * speed;
    const smoothing = 1 - Math.exp(-dt * 17);
    velocity.x = T.MathUtils.lerp(velocity.x, vx, smoothing);
    velocity.y = T.MathUtils.lerp(velocity.y, vz, smoothing);
    if (jumpRequested && grounded) {
      vertical = 6.15;
      grounded = false;
    }
    jumpRequested = false;
    const x = T.MathUtils.clamp(position.x + velocity.x * dt, -82, 82);
    const z = T.MathUtils.clamp(position.z + velocity.y * dt, -82, 82);
    const oldX = position.x;
    const oldZ = position.z;
    if (!blocked(x, position.z)) position.x = x;
    if (!blocked(position.x, z)) position.z = z;
    vertical -= 14 * dt;
    let floor = 0;
    for (const obstacle of obstacles) {
      if (obstacle.height <= position.y + 0.015 && overlaps(position.x, position.z, obstacle)) {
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
    flash.visible = performance.now() < flashUntil;
    rightArm.rotation.x = (slope - 0.39) * 0.9 + (flash.visible ? 0.12 : 0);
    if (tank && enemyTime < swingUntil) {
      rightArm.rotation.x = Math.sin((swingUntil - enemyTime) / 0.52 * Math.PI) * 1.6;
    }
    board.material.emissive.multiplyScalar(Math.exp(-dt * 8));
    torso.position.y = gait * Math.abs(Math.sin(stride)) * 0.083;
    pig.position.copy(position);
    shadow.position.set(position.x, 0.103, position.z);
    shadow.rotation.z = -pig.rotation.y;
    shadow.material.opacity = 0.31 / (1 + position.y);
  }

  function updateCamera() {
    pivot.copy(position);
    pivot.y += 1.62;
    if (!played) {
      desired.set(position.x - 2.8, 2.8, position.z + 5.3);
      cameraPoint.copy(desired);
      camera.position.copy(cameraPoint);
      camera.lookAt(position.x - 2.3, 1.65, position.z - 3.3);
      return;
    }
    const distance = 4.8;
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
      const hit = obstacles.some((o) => y < o.height + 0.16 &&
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
    renderer.setSize(innerWidth, innerHeight);
  }
  window.addEventListener('resize', resize);
  resize();
  pig.position.copy(position);
  pig.rotation.y = -0.62;
  shadow.position.set(position.x, 0.103, position.z);
  let previous = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = T.MathUtils.clamp((now - previous) / 1000, 0.001, 0.035);
    previous = now;
    if (active) {
      advance(dt);
      updateEnemies(dt);
      updateHealthRegen();
      if (active) updateAbilities();
    }
    updateCamera();
    renderer.render(scene, camera);
  });
}


