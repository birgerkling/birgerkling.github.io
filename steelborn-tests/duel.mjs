import assert from "node:assert/strict";
import { Duel, scale } from "../steelborn/combat.mjs";
import { attacks, rules } from "../steelborn/data.mjs";
import { think } from "../steelborn/ai.mjs";
let g,
  p,
  q,
  events,
  n = 0;
function ok(x, msg) {
  n++;
  assert.ok(x, msg);
}
function eq(a, b) {
  ok(Math.abs(a - b) < 0.00001, a + " != " + b);
}
function init(d = 1) {
  events = [];
  g = new Duel((e) => events.push(e));
  [p, q] = g.p;
  p.x = 3;
  q.x = 3 + d;
}
function run(t) {
  for (let i = 0; i < Math.round(t * 600); i++) g.tick();
}
function attack(k) {
  g.tap(0, k);
}
for (let [k, dmg, total, start] of [
  ["light", 70, 0.35, 0.1],
  ["heavy", 140, 0.7, 0.3],
  ["rise", 100, 0.45, 0.15],
  ["storm", 50, 0.55, 0.25],
]) {
  const a = attacks[k];
  for (let rate of [1, 1.5]) {
    init(4);
    if (rate > 1) p.ult = 10;
    attack(k);
    run(start / rate);
    eq(events.length, 0);
    run(1 / 600);
    ok(events[0].type === a.sound);
    run(total / rate - start / rate - 2 / 600);
    ok(p.at);
    run(1 / 600);
    ok(!p.at);
    init();
    if (rate > 1) p.ult = 10;
    attack(k);
    run(1.2);
    eq(q.hp, 1000 - dmg * rate);
    eq(events.filter((e) => e.type === "hit").length, 1);
    eq(q.charge, dmg * rate);
    eq(p.charge, rate === 1 ? dmg : 0);
  }
  init();
  g.key(1, "guard");
  run(0.25);
  attack(k);
  run(k === "storm" ? 0.315 : start + 0.002);
  eq(q.hp, 1000 - (k === "light" ? 0 : dmg / 2));
  if (k !== "light") eq(q.stun, 0.5 - 1 / 600);
  if (k !== "storm") {
    init();
    attack(k);
    run(start - 0.08);
    g.key(1, "guard");
    run(0.082);
    eq(q.hp, 1000);
    ok(p.stun > 0);
    init(a.reach + 0.01);
    attack(k);
    run(1);
    eq(q.hp, 1000);
    init(a.reach);
    attack(k);
    run(start + 0.002);
    eq(g.stop, a.stop);
    run(0.4);
    eq(q.x, 3 + a.reach + a.push);
  }
}
for (let ticks of [120, 121]) {
  init();
  g.key(1, "guard");
  run((ticks - 60) / 600);
  attack("light");
  run(0.11);
  eq(q.hp, 1000);
  ok(!!p.stun === (ticks === 120));
}
init();
attack("storm");
run(0.3);
g.key(1, "guard");
run(0.08);
eq(q.hp, 975);
ok(!p.stun);
init(2);
attack("storm");
run(0.3);
g.tap(1, "jump");
run(0.9);
eq(q.hp, 1000);
eq(g.shots.length, 1);
run(0.5);
eq(g.shots.length, 0);
init(3);
attack("storm");
run(0.27);
g.stun(p, 0.7, "hit");
run(0.6);
eq(q.hp, 950);
init(4);
g.key(0, "right");
run(0.2);
eq(p.x, 3.6);
init(6);
g.key(0, "guard");
g.key(0, "right");
run(1);
eq(p.x, 4.5);
init(6);
attack("dash");
run(0.2);
eq(p.x, 5);
eq(p.cd.dash, 1.8);
eq(p.dash, 0);
init(5);
attack("jump");
run(0.4);
eq(p.y, 1.5);
attack("dash");
run(0.2);
eq(p.x, 5);
run(0.2);
eq(p.y, 0);
init();
attack("jump");
run(0.1);
attack("storm");
run(0.1);
ok(!p.at);
p.charge = 750;
attack("ult");
run(0.1);
ok(!p.wind);
init();
attack("jump");
g.tap(1, "jump");
run(0.15);
g.key(1, "guard");
attack("light");
run(0.12);
ok(p.stun);
eq(q.hp, 1000);
init();
attack("light");
run(0.15);
attack("rise");
run(0.2);
eq(q.hp, 835);
eq(p.combo, 2);
run(0.32);
g.key(0, "right");
attack("jump");
run(0.1);
attack("light");
run(0.12);
ok(q.y && p.y);
eq(p.combo, 3);
eq(q.hp, 772);
init();
attack("rise");
run(0.15 + 0.065 + Math.sqrt(3.5 / q.gravity));
ok(Math.abs(q.y - 1.75) < 0.00005);
init();
attack("heavy");
run(0.13);
attack("rise");
run(0.1);
ok(p.at.k === "heavy");
run(0.9);
ok(!p.cd.rise);
for (let t of [0.4, 0.4 - 1 / 600]) {
  init(3);
  attack("heavy");
  run(t);
  attack("light");
  run(0.71 - t);
  ok(!!p.at === (t === 0.4));
}
for (let k of ["light", "heavy"]) {
  init();
  attack(k);
  g.tap(1, k);
  run(1);
  eq(p.hp + q.hp, 2000);
  ok(events.some((e) => e.type === "clash"));
}
init();
attack("heavy");
run(0.2);
g.tap(1, "light");
run(0.5);
eq(q.hp, 860);
eq(p.hp, 1000);
for (let i = 1; i <= 35; i++) eq(scale(i), Math.max(0.2, (105 - 5 * i) / 100));
init();
attack("light");
run(0.52);
attack("light");
run(0.15);
eq(q.hp, 860);
init(5);
p.charge = 750;
p.cd.rise = 6;
p.cd.storm = 8;
p.cd.dash = 1;
attack("ult");
run(0.5);
eq(p.ult, 10);
eq(p.cd.rise, 2.5);
eq(p.cd.storm, 3.5);
eq(p.cd.dash, 0);
g.key(0, "right");
run(0.2);
eq(p.x, 3.9);
attack("dash");
run(0.2);
eq(p.cd.dash, 0.8);
init(5);
p.ult = 0.1;
attack("storm");
run(0.11);
eq(p.cd.storm, 4.89);
eq(p.ult, 0);
init(5);
p.ult = 5;
attack("rise");
run(0.1);
eq(p.cd.rise, 3.9);
init();
p.charge = 750;
attack("ult");
g.tap(1, "heavy");
run(0.5);
eq(p.hp, 1000);
eq(p.ult, 10);
eq(p.x, 3);
g.tap(1, "light");
run(0.5);
eq(p.hp, 944);
eq(p.charge, 0);
eq(q.charge, 56);
init();
p.charge = 750;
attack("ult");
run(10.5);
eq(p.ult, 0);
eq(p.charge, 0);
init();
g.tap(1, "heavy");
run(0.31);
for (const k of [
  "dash",
  "jump",
  "guard",
  "light",
  "heavy",
  "rise",
  "storm",
  "ult",
])
  attack(k);
run(0.25);
ok(!p.guard && !p.at && !p.dash && !p.wind && !p.y);
init();
p.ult = 10;
q.x = rules.width;
p.x = q.x - 0.7;
for (let i = 0; i < 8; i++) {
  attack("light");
  run(0.233333 + 0.04);
}
ok(p.combo < 8);
init(4);
const brain = { next: 0 };
for (let i = 0; i < 600 * 90; i++) {
  think(g, "bot", brain);
  g.tick();
  if (g.result !== null) break;
}
eq(g.result, 1);
console.log(n, "assertions passed");
