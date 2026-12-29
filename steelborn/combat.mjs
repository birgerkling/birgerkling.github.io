import * as God from "./divine.mjs?v=divine1";
import {fire,phased,shot,runEffects,chainTick,moving,reach} from "./generation.mjs?v=divine1";
import {warden,ogre,cyburai,inferno} from "./data.mjs?v=divine1";
import {prep,begin,world,special,expire,timeWarp,giant} from "./powers.mjs?v=divine1";
import {pharaoh,randomGlyph} from "./data.mjs?v=divine1";
import { rules, knight } from "./data.mjs?v=divine1";
import { dt, dec, move, separate, launch } from "./physics.mjs?v=divine1";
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
    keys: new Set(),busy:{},cycle:0,stacks:0,factor:1,
    combo: 0, streak:0, linkUntil:-1, escapeTicks:0,escapeId:0,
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
    this.shots = [];this.chains=[];this.army=[];this.rain=[];
    this.t = this.stop = 0;
    this.result = null;God.init(this);
  }
  key(id, k, down = true, committed = false) {
    const p = this.p[id];
    if (!down) {
      p.keys.delete(k);
      if (k === "guard") p.guard = false;
      return;
    }
    if (this.result !== null || p.keys.has(k)) return;
    p.keys.add(k);if(God.input(this,p,k))return;
    if(k==="escape"){
      if(!p.escapeTicks&&!(committed&&p.escapeTransit>0))return;
      p.escapeTransit=0;
      const attacker=this.p[1-id];
      p.stun=p.escapeTicks=p.pushTime=p.wall=p.bounce=p.miss=p.lock=0;
      attacker.streak=attacker.combo=attacker.sum=attacker.pushTime=attacker.dash=0;
      attacker.linkUntil=attacker.last=-10;attacker.readout=null;
      attacker.at=attacker.motion=attacker.queue=null;
      const away=Math.sign(attacker.x-p.x)||p.face;
      attacker.x=Math.min(rules.width,Math.max(0,attacker.x+2*away));
      this.stop=0;
      this.event("escape",p);
      return;
    }
    if(p.roll||p.bolt||p.miss)return;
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
    if (p.roll||p.bolt||p.miss||p.stun || p.wind || p.dash || p.lock) return 0;
    if (!p.at && q.x !== p.x) p.face = Math.sign(q.x - p.x);
    p.guard = !p.at && p.keys.has("guard");
    if (p.guard) return dir;
    const k = p.queue?.k,
      a = c.attacks[k],
      ready = !p.at;
    if (ready && k === "ult" && !p.y && !p.ult && p.charge >= u.need) {
      p.wind = u.wind;
      p.charge = 0;
      p.queue = null;
      for (const key of ["rise","storm"]) p.cd[key] *= u.cd;
      if(!p.wind){p.ult=u.time;p.drops=0;}
      this.event("awake", p);
      return 0;
    }
    if (!p.at && motion === "dash" && !p.chain && !p.cd.dash) {
      p.dd = dir || p.face;
      p.dash = c.dash.time;
      p.cd.dash = c.dash.cd;
      this.event("dash", p);
      return 0;
    }
    if (!p.at && motion === "jump" && !p.y && !(a?.ground && k)) {
      launch(p, c.jump.height);
    }
    if (
      a &&
      !(a.kind==="pact"&&p.hp<=150) && !p.cd[k] && !p.busy[k] && !(p.curse&&a.cd) &&
      (!a.ground || (!p.y && !p.v)) &&
      (!p.at || (p.at.a.cancel && !a.basic))
    ) {
      const rate = (p.ult ? u.haste : 1)*(timeWarp(q)?.5:1);
      if(p.c===cyburai&&k==="light")p.blade=!p.blade;
      p.at = {
        a,
        k,
        t: 0,
        rate,
        dir: p.face,
        dmg: a.damage * (p.ult && (a.basic || c.tier===1) ? u.damage : 1),
        total: (a.start + a.active + a.recovery) / rate,
      };
      p.queue = null;
      if (a.cd) p.busy[k]=true;
      if(a.start===0&&!fire(this,p,q,p.at))begin(this,p,q,p.at);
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
  hurt(p,q,raw,minion=false){
    if(q.wind||q.bolt||phased(q)||this.result!==null)return 0;
    if(q.c===ogre&&raw>=130)raw-=30;
    const damage=Math.min(q.hp,raw*(q.spectral?.5:1)*(q.ult?q.c.ult.taken:1)*(q.roll?.5:1));
    q.hp=Math.max(0,q.hp-damage);
    for(const r of [p,q])if(!r.wind&&!r.ult&&!(minion&&r===p))
      r.charge=Math.min(r.c.ult.need,r.charge+damage*r.c.gain[r===p?0:1]*(this.p[1-r.id].c===warden?.75:1));
    if(q.hp<=1e-8){
      q.hp=0;this.result=p.id;
      for(const r of this.p){r.at=null;r.dash=r.walk=r.stun=0;r.guard=false}
      this.event("end",p);
    }
    return damage;
  }
  hit(p, q, s) {
    const { a, dir, dmg } = s;
    s.used = true;
    if (q.wind||q.bolt||phased(q)||this.result!==null) return;
    if (!this.divine && q.guard && a.parry && q.blockAge <= rules.parry + 1e-8) {
      this.stun(p, rules.break, "parried");
      p.streak=0;q.react = 0.21;
      this.event("parry", q);
      return;
    }
    if (q.guard && a.basic === 1) {
      p.streak=0;this.event("block", q);
      return;
    }
    // Separate pressure counter keeps damage scaling unchanged across short gaps.
    if(!q.stun&&this.t>p.linkUntil+1e-8)p.streak=0;
    q.streak=0;
    const broken = q.guard;
    if (!q.stun || this.t - p.last >= 1 - 1e-8) {
      p.combo = 0;
      p.sum = 0;
    }
    p.combo++;
    p.last = this.t;
    const amount=p.c.tier===3&&a.basic&&!a.projectile?a.damage*(p.ult?p.c.ult.damage:1)+(p.c.id==="colossus"&&p.ult&&!broken?100:0):a.basic&&p.c.tier===2?a.damage*(p.ult?p.c.ult.damage:p.pact?1.75:1):dmg;
    const damage=this.hurt(p,q,amount*(broken&&(p.c.tier!==3||a.basic)&&a.kind!=="quake"?.5:1)*scale(p.combo)*(q.mark?1.2:1));
    God.onHit(this,p,q,a,damage,broken);
    if(damage&&p.c===inferno&&a.basic){
      if(!q.burn)q.burnTick=1;
      q.burn=3+dt;
    }
    if(damage&&a.kind==="chain"){q.chain=5;q.dash=0}
    if(damage&&a.kind==="swap")q.swap=2;
    if(q.mark)q.stacks=Math.min(4,q.stacks+1);
    p.sum+=damage;
    if(this.result!==null)return;
    if(!q.roll)
    this.stun(
      q,
      broken
        ? rules.break
        : a.stun * (1-rules.stunDecay)**(p.combo-1),
      broken ? "break" : "hit",
    );
    p.linkUntil=this.t+q.stun+.16;
    p.streakDamage=(p.streak?p.streakDamage:0)+damage;
    if(damage>0&&++p.streak===5){
      q.escapeTicks=rules.tick/2;
      q.escapeTransit=q.escapeTicks+150;
      q.escapeId++;
      this.event("breakout",q);
    }
    const push = broken ? (a.blockedPush ?? a.push) : a.push;
    q.push = push * dir;
    q.pushTime = push && !giant(q) ? rules.pushTime : 0;
    q.wall = a.wall || 0;
    q.bounce = a.bounce || 0;
    if (a.slow) {
      q.slow = a.slow.time;
      q.slowFactor = a.slow.factor;
    }
    if (a.launch && (!broken||a.kind==="quake"||a.kind==="pillars") && !giant(q)&&!q.roll) launch(q, a.launch);
    this.stop = Math.max(this.stop, a.stop);
    this.event("hit", q, { damage, broken, shake: a.shake, dir, attack: s.k });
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
    if(fire(this,p,this.p[1-p.id],s)||begin(this,p,this.p[1-p.id],s))return;
    if(a.basic&&p.c===ogre&&p.ult&&!s.wave){
      s.wave=true;shot(this,p,"wave",40,s.k==="light"?6:7,s.dir);
    }
    if (a.projectile) {
      s.used = true;
      let glyph,eye=false;
      if(p.c===pharaoh){
        eye=s.k==="light"&&++p.cycle%3===0;glyph=eye?"𓂀":randomGlyph();
      }
      this.shots.push({...s,glyph,a:eye?{...a,stun:1.5}:a,used:false,id:p.id,x:p.x,y:p.y,distance:0});
      return;
    }
    return s;
  }
  tick() {
    if(this.result!==null)return;
    if(this.divine){God.advance(this);if(this.result!==null)return;}
    this.step();
    if(this.divine&&this.result===null)God.timers(this);
  }
  step(){
    for(const p of this.p){if(p.escapeTicks)p.escapeTicks--;if(p.escapeTransit)p.escapeTransit--;}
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
      if(p.frozen)continue;
      const d = this.control(p, q);moving(p,d);prep(this,p,q);
      if(p.c.tier===3){
        p.factor*=p.tempo*(p.spectral?(p.ult?2/1.5:1.5):1);
        if(p.at){const r=p.tempo*(p.spectral?1.5:1);p.at.rate*=r;p.at.t/=r;p.at.total/=r}
      }
      move(p, d);
    }
    if(!this.p.some(p=>p.frozen||timeWarp(p)||p.bolt||p.roll))separate(l,r);
    for(const p of this.p)special(this,p,this.p[1-p.id]);
    for(const p of this.p)runEffects(this,p,this.p[1-p.id]);
    chainTick(this);
    world(this);
    if(this.result!==null)return;
    const [a, b] = this.p.map((p) => p.frozen?null:this.active(p));
    const toward = (p, q, s) =>
      s && (q.x - p.x) * s.dir >= 0 && q.y-p.y < (giant(p)?1.94:.94) && p.y-q.y < (giant(q)?1.94:.94);
    const reaches = (p, q, s) =>
      toward(p, q, s) && Math.abs(q.x - p.x) <= reach(p,s.a) + 1e-8;
    if (
      a?.a.basic &&
      b?.a.basic &&
      toward(l, r, a) &&
      toward(r, l, b) &&
      Math.abs(l.x - r.x) <= reach(l,a.a) + reach(r,b.a)
    ) {
      this.event("clash", l, { x: (l.x + r.x) / 2 });
      if (a.a.basic <= b.a.basic) this.stun(l, 0.15, "clash");
      if (b.a.basic <= a.a.basic) this.stun(r, 0.15, "clash");
    }
    for(const [i,s] of [a,b].entries())if(s&&this.p[i].at===s)
      for(const m of this.army)if(m.owner.id!==i&&reaches(this.p[i],{x:m.x,y:0},s)){
        s.targets??=new Set();if(!s.targets.has(m)){m.hp-=s.dmg;s.targets.add(m)}
      }
    // A projectile from a basic attack can clash with another basic.
    for(const shot of this.shots){
      if(shot.used||this.p[shot.id].frozen||!shot.a.basic)continue;
      const defender=this.p[1-shot.id], strike=defender.at;
      if(strike?.a.basic&&[a,b].includes(strike)&&toward(defender,shot,strike)&&reaches(defender,shot,strike)){
        if(strike.a.basic>=shot.a.basic)shot.used=true;
        if(strike.a.basic<=shot.a.basic)this.stun(defender,.15,"clash");
        this.event("clash",defender);
      }
      for(const other of this.shots){
        if(this.p[other.id].frozen||shot.used||other.used||other.id===shot.id||!other.a.basic||Math.abs(other.x-shot.x)>.32||Math.abs(other.y-shot.y)>.5)continue;
        if(shot.a.basic<=other.a.basic)shot.used=true;
        if(other.a.basic<=shot.a.basic)other.used=true;
        this.event("clash",shot);
      }
    }
    const contacts = this.p.map((p, i) => {
      const s = i ? b : a;
      return s && p.at === s && reaches(p, this.p[1 - i], s) ? s : null;
    });
    for (const [i, s] of contacts.entries())
      if (s && this.result === null) this.hit(this.p[i], this.p[1 - i], s);
    this.shots = this.shots.filter((s) => {
      if(s.used)return false;
      if(this.p[s.id].frozen)return true;
      const t = s.a.projectile,
        q = this.p[1 - s.id];
      const step=dt*(this.p[s.id].tempo||1)*t.speed*(timeWarp(q)?.5:1);
      if(s.a.kind==="orbit"){
        const d=Math.hypot(q.x-s.x,q.y-s.y)||1;
        s.dir=Math.sign(q.x-s.x)||s.dir;
        s.x+=(q.x-s.x)*Math.min(1,step/d);s.y+=(q.y-s.y)*Math.min(1,step/d);
      }else s.x+=s.dir*step;
      s.distance+=step;
      if(s.distance>s.a.reach+1e-8||s.x<0||s.x>rules.width){if(s.a.kind==="rock")this.event("bonk",s);return false}
      for(const m of this.army)if(m.hp>0&&m.owner.id!==s.id&&Math.abs(m.x-s.x)<t.w/2+.18&&s.y<.5){m.hp-=s.dmg;return false}
      if (
        Math.abs(q.x - s.x) <= t.w / 2 + 0.24 && Math.abs(q.x-(s.x-s.distance*s.dir))<=s.a.reach+1e-8 &&
        q.y < s.y+t.h && q.y+(giant(q)?2:1)>s.y+.2 &&
        this.result === null
      )
        this.hit(this.p[s.id], q, s);
      const alive=!s.used&&s.x>=0&&s.x<=rules.width;
      if(!alive&&s.a.kind==="rock")this.event("bonk",s);
      return alive;
    });
    for (const p of this.p) {
      if(p.frozen)continue;
      if(p.c.tier!==3)for (const k of Object.keys(p.cd)) p.cd[k] = dec(p.cd[k]);
      for (const k of ["dash","stun","land","ult","slow","react","pact","lava","burn","chain","swap","flash","portal","quake"])
        if(p.c.tier!==3||k!=="ult")p[k] = k==="dash"&&p.tempo===.8?Math.max(0,(p[k]||0)-dt*.8-1e-12):dec(p[k]||0);
      p.blockAge += dt;
      if (p.wind && !(p.wind = dec(p.wind))) {
        p.ult = p.c.ult.time;
        this.event("moon", p);
      }
      if(p.c.tier!==3)expire(this,p,this.p[1-p.id]);
      if(p.at&&(p.at.t+=dt)>=p.at.total-1e-8){
        if(!p.at.used&&!p.at.targets?.size)p.miss=.09;
        p.at=null;
      }
    }
    this.t += dt;
  }
}

