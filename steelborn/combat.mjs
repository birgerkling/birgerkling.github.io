import { rules, knight } from "./data.mjs";
import { dt, dec, move, separate, launch } from "./physics.mjs";
export const scale = (n) => Math.max(0.2, 1 - 0.05 * (n - 1));
function fighter(id, c) {
  return {
    id,
    c,
    x: rules.width / 2 + (id ? 2.1 : -2.1),
    y: 0,
    v: 0,
    face: id ? -1 : 1,
    gravity: (8 * c.jump.height) / c.jump.time ** 2,
    hp: c.hp,
    cd: { dash: 0, rise: 0, storm: 0 },
    at: null,
    stun: 0,
    blockAge: Infinity,
    guard: false,
    wind: 0,
    ult: 0,
    charge: 0,
    dash: 0,
    land: 0,
    slow: 0,
    pushTime: 0,
    keys: new Set(),
    combo: 0,
    sum: 0,
    last: -10,
    walk: 0,
    react: 0,
  };
}
export class Duel {
  constructor(emit = () => {}, a = knight, b = knight) {
    this.p = [fighter(0, a), fighter(1, b)];
    this.emit = emit;
    this.shots = [];
    this.t = this.stop = 0;
    this.result = null;
  }
  key(id, k, down = true) {
    const p = this.p[id];
    if (!down) {
      p.keys.delete(k);
      if (k === "guard") p.guard = false;
      return;
    }
    if (this.result !== null || p.keys.has(k)) return;
    p.keys.add(k);
    if (k === "guard") {
      if (!p.stun && !p.dash && !p.at && !p.wind && !p.lock) p.blockAge = 0;
      return;
    }
    if (k === "left" || k === "right") return;
    if (p.stun || p.wind || p.lock) return;
    if (k === "jump" || k === "dash") {
      p.motion = k;
      return;
    }
    p.queue = { k, until: this.t + rules.buffer };
  }
  tap(i, k) {
    this.key(i, k);
    this.key(i, k, false);
  }
  event(type, p, extra = {}) {
    this.emit({ type, x: p.x, y: p.y + 0.5, id: p.id, face: p.face, ...extra });
  }
  control(p, q) {
    const c = p.c,
      u = c.ult,
      dir = +p.keys.has("right") - p.keys.has("left"),
      motion = p.motion;
    p.motion = null;
    if (p.queue && this.t > p.queue.until + 1e-8) p.queue = null;
    if (p.stun || p.wind || p.dash || p.lock) return 0;
    if (!p.at && q.x !== p.x) p.face = Math.sign(q.x - p.x);
    p.guard = !p.at && p.keys.has("guard");
    if (p.guard) return dir;
    const k = p.queue?.k,
      a = c.attacks[k],
      cool = p.ult ? u.cd : 1;
    if (!p.at && k === "ult" && !p.y && !p.ult && p.charge >= u.need) {
      p.wind = u.wind;
      p.charge = 0;
      p.queue = null;
      for (const key in p.cd) p.cd[key] *= u.cd;
      this.event("awake", p);
      return 0;
    }
    if (!p.at && motion === "dash" && !p.cd.dash) {
      p.dd = dir || p.face;
      p.dash = c.dash.time;
      p.cd.dash = c.dash.cd * cool;
      this.event("dash", p);
      return 0;
    }
    if (!p.at && motion === "jump" && !p.y && !(a?.ground && k)) {
      launch(p, c.jump.height);
    }
    if (
      a &&
      !p.cd[k] &&
      (!a.ground || (!p.y && !p.v)) &&
      (!p.at || (p.at.a.cancel && !a.basic))
    ) {
      const rate = p.ult ? u.haste : 1;
      p.at = {
        a,
        k,
        t: 0,
        rate,
        dir: p.face,
        dmg: a.damage * (p.ult ? u.damage : 1),
        total: (a.start + a.active + a.recovery) / rate,
      };
      p.queue = null;
      if (a.cd) p.cd[k] = a.cd * cool;
    }
    return dir;
  }
  stun(p, time, kind) {
    p.stun = time;
    p.at = p.queue = p.motion = null;
    p.dash = 0;
    p.guard = false;
    p.blockAge = Infinity;
    p.kind = kind;
    p.walk = 0;
  }
  hit(p, q, s) {
    const { a, dir, dmg } = s;
    s.used = true;
    if (q.wind) return;
    if (q.guard && a.parry && q.blockAge <= rules.parry + 1e-8) {
      this.stun(p, rules.break, "parried");
      q.react = 0.21;
      this.event("parry", q);
      return;
    }
    if (q.guard && a.basic === 1) {
      this.event("block", q);
      return;
    }
    const broken = q.guard;
    if (!q.stun || this.t - p.last >= 1 - 1e-8) {
      p.combo = 0;
      p.sum = 0;
    }
    p.combo++;
    p.last = this.t;
    const damage = Math.min(
      q.hp,
      dmg * (broken ? 0.5 : 1) * scale(p.combo) * (q.ult ? q.c.ult.taken : 1),
    );
    q.hp -= damage;
    p.sum += damage;
    for (const r of [p, q])
      if (!r.ult && !r.wind)
        r.charge = Math.min(r.c.ult.need, r.charge + damage);
    this.stun(
      q,
      broken
        ? rules.break
        : a.stun * Math.max(rules.minStun, 1 - (p.combo - 1) * rules.stunDecay),
      broken ? "break" : "hit",
    );
    q.push = a.push * dir;
    q.pushTime = a.push ? rules.pushTime : 0;
    q.wall = a.wall || 0;
    q.bounce = a.bounce || 0;
    if (a.slow) {
      q.slow = a.slow.time;
      q.slowFactor = a.slow.factor;
    }
    if (a.launch && !broken) launch(q, a.launch);
    this.stop = Math.max(this.stop, a.stop);
    this.event("hit", q, { damage, broken, shake: a.shake, dir, attack: s.k });
    if (q.hp <= 1e-8) {
      q.hp = 0;
      this.result = p.id;
      for (const r of this.p) {
        r.at = null;
        r.dash = r.walk = r.stun = 0;
        r.guard = false;
      }
      this.event("end", p);
    }
  }
  active(p) {
    const s = p.at;
    if (!s || s.used) return;
    const t = s.t * s.rate,
      a = s.a;
    if (t + 1e-8 < a.start || t >= a.start + a.active - 1e-8) return;
    if (!s.sound) {
      this.event(a.sound, p);
      s.sound = true;
    }
    if (a.projectile) {
      s.used = true;
      this.shots.push({ ...s, used: false, id: p.id, x: p.x, y: 0 });
      return;
    }
    return s;
  }
  tick() {
    if (this.stop) {
      this.stop = dec(this.stop);
      return;
    }
    if (this.result !== null) return;
    const [l, r] = this.p;
    for (const p of this.p) {
      const q = this.p[1 - p.id];
      if (!q.stun || this.t - p.last >= 1 - 1e-8) {
        p.combo = p.sum = 0;
      }
      const d = this.control(p, q);
      move(p, d);
    }
    separate(l, r);
    const [a, b] = this.p.map((p) => this.active(p));
    const toward = (p, q, s) =>
      s && (q.x - p.x) * s.dir >= 0 && Math.abs(q.y - p.y) < 0.94;
    const reaches = (p, q, s) =>
      toward(p, q, s) && Math.abs(q.x - p.x) <= s.a.reach + 1e-8;
    if (
      a?.a.basic &&
      b?.a.basic &&
      toward(l, r, a) &&
      toward(r, l, b) &&
      Math.abs(l.x - r.x) <= a.a.reach + b.a.reach
    ) {
      this.event("clash", l, { x: (l.x + r.x) / 2 });
      if (a.a.basic <= b.a.basic) this.stun(l, 0.15, "clash");
      if (b.a.basic <= a.a.basic) this.stun(r, 0.15, "clash");
    }
    const contacts = this.p.map((p, i) => {
      const s = i ? b : a;
      return s && p.at === s && reaches(p, this.p[1 - i], s) ? s : null;
    });
    for (const [i, s] of contacts.entries())
      if (s && this.result === null) this.hit(this.p[i], this.p[1 - i], s);
    this.shots = this.shots.filter((s) => {
      const t = s.a.projectile,
        q = this.p[1 - s.id];
      s.x += dt * s.dir * t.speed;
      if (
        Math.abs(q.x - s.x) <= t.w / 2 + 0.24 &&
        q.y < t.h &&
        this.result === null
      )
        this.hit(this.p[s.id], q, s);
      return !s.used && s.x >= 0 && s.x <= rules.width;
    });
    for (const p of this.p) {
      for (const k of Object.keys(p.cd)) p.cd[k] = dec(p.cd[k]);
      for (const k of ["dash", "stun", "land", "ult", "slow", "react"])
        p[k] = dec(p[k]);
      p.blockAge += dt;
      if (p.wind && !(p.wind = dec(p.wind))) {
        p.ult = p.c.ult.time;
        this.event("moon", p);
      }
      if (p.at && (p.at.t += dt) >= p.at.total - 1e-8) p.at = null;
    }
    this.t += dt;
  }
}
