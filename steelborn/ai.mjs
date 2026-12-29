const rows=[
 ["Super Easy",10,10,15,20,.48,.32,.035,.05,.03,.55],
 ["Easy",25,25,30,40,.3,.24,.09,.15,.08,.35],
 ["Medium",45,45,50,75,.09,.09,.43,.7,.6,0],
 ["Hard",65,65,65,150,.05,.04,.83,.95,.94,0],
 ["Super Hard",85,85,80,250,.035,.025,.91,.98,.97,0],
 ["Nightmare",100,100,100,500,.017,0,1,1,1,0]
];
export const levels=Object.fromEntries(rows.map(([name,reaction,precision,aggression,reward,delay,jitter,guard,dodge,chain,wait])=>[name,{reaction,precision,aggression,reward,delay,jitter,guard,dodge,chain,wait}]));
export function think(game, mode, brain) {
  const [q, p] = game.p;
  if(p.escapeTicks&&(mode==="bot"||mode==="Duel")){
    if(brain.window!==p.escapeId){
      brain.window=p.escapeId;
      const chance={"Super Easy":.05,Easy:.18,Medium:.45,Hard:.75,"Super Hard":.96,Nightmare:1}[brain.level]??.45;
      brain.reactAt=Math.random()<chance?Math.round(300-600*(.06+(1-chance)*.24+Math.random()*.1)):-1;
    }
    if(p.escapeTicks<=brain.reactAt){game.tap(1,"escape");return}
  }
  if (game.t < brain.next) return;
  const ai = levels[brain.level] || levels.Medium;
  brain.next = game.t + ai.delay + Math.random() * ai.jitter;
  const key = (k, v) => game.key(1, k, v),
    tap = (k) => game.tap(1, k);
  for (const k of ["left", "right", "guard"]) key(k, false);
  if (mode !== "bot" && mode !== "Duel") {
    if (mode === "Guard") {
      p.keys.add("guard");
      p.blockAge = Infinity;
    }
    if (
      mode === "Spar" &&
      Math.abs(q.x - p.x) < 1.7 &&
      game.t >= (brain.swing || 0)
    ) {
      tap("heavy");
      brain.swing = game.t + 1.6;
    }
    return;
  }
  const d = Math.abs(p.x - q.x),
    r = Math.random(),
    dir = p.x > q.x ? "left" : "right";

  if(p.frozen)return;
  if(p.c.id==="death"&&p.stun&&!p.cd.rise&&r<ai.dodge){tap("rise");return}
  if(p.roll){key(dir,true);return}
  if (p.stun || p.wind) return;
  if(game.rain.some(z=>z.owner===q&&Math.abs(z.x-p.x)<.75)&&r<ai.dodge){
    key(p.x<5.2?"right":"left",true);tap("dash");return
  }
  if(p.c.tier===2&&!p.at&&r<ai.dodge){
    if(game.chains.some(z=>z.owner===q&&!z.burst&&Math.abs(z.x-p.x)<.7)){
      key(p.x<5.2?"right":"left",true);if(!p.chain)tap("dash");return;
    }
    if((q.lava&&p.c.name!=="INFERNO"||q.at?.a.kind==="quake"&&q.at.t>.35)&&!p.y){tap("jump");return}
  }
  if (r < ai.wait) return;
  if (p.charge >= p.c.ult.need && !p.y && !p.ult) {
    tap("ult");
    return;
  }
  if (p.at) {
    if (p.c.tier===1&&p.at.k === "light" && p.at.used && r < ai.chain) tap("rise");
    return;
  }
  if (
    game.shots.some((s) => !s.id && Math.abs(s.x - p.x) < 2.5) &&
    r < ai.dodge
  ) {
    tap("jump");
    return;
  }
  if (q.at && q.at.k !== "storm" && !q.at.used && d < 1.75 && r < ai.guard) {
    key("guard", true);
    return;
  }
  if(p.c.tier===3){
    const id=p.c.id,free=k=>!p.cd[k]&&!p.busy[k],cast=k=>{tap(k);return true};
    const movingAway=q.walk*Math.sign(q.x-p.x)>1;
    const accuracy=Math.random()<ai.precision/100;
    const attack=Math.random()<.14+ai.aggression*.007;
    if(gotThreat()&&Math.random()<ai.dodge){
      key(dir==='right'?'left':'right',true);tap("dash");return
    }
    function gotThreat(){return game.objects.some(o=>o.id===0&&o.kind==="meteor"&&Math.abs(o.x-p.x)<3&&o.time<.92)}
    if(id==='death'&&free('rise')&&Math.abs(10.4-p.x-q.x)+1<d&&accuracy)return cast('rise');
    if(id==='colossus'&&free('storm')&&p.hp<=4450)return cast('storm');
    if(id==='chronos'&&free('storm')&&game.frame>=1800){
      const old=game.history[(game.frame-1800)%1801],target=old.fighters[0];
      const benefit=Math.min(200,p.c.hp-p.hp)+(q.charge-target.charge)*.35+40*(target.cd.rise-q.cd.rise)-120*(target.ult>q.ult)-100*(target.souls>q.souls);
      if(benefit>95&&accuracy)return cast('storm');
    }
    if(id==='chronos'&&d<1.6&&!q.frozen)key(dir==='right'?'left':'right',true);
    else if(d>(id==='chronos'?4.3:p.c.attacks.light.reach*.8))key(dir,true);
    if(!attack)return;
    if(id==='sun'){
      if(free('storm')&&(!movingAway||q.stun||q.x<.6||q.x>9.8))return cast('storm');
      if(free('rise')&&!q.y&&(accuracy||d<3))return cast('rise');
    }
    if(id==='colossus'&&free('rise')&&d<4.2&&(!p.ult||d>2))return cast('rise');
    if(id==='death'&&free('storm')&&p.souls&&!p.spectral&&(p.ult||d>3&&p.souls>=2||q.hp<=p.souls*100))return cast('storm');
    if(id==='chronos'&&free('rise')&&d<5&&!q.frozen)return cast('rise');
    if(d<=p.c.attacks.heavy.reach)tap(q.guard||q.frozen||d>p.c.attacks.light.reach||r<.31?'heavy':'light');
    else if(d>3.5&&accuracy&&!p.cd.dash)tap('dash');
    return;
  }
  if(p.c.tier===2){
    const ready=k=>!p.curse&&!p.cd[k]&&!p.busy[k], name=p.c.name;
    const light=p.c.attacks.light.reach*(p.ult&&name==="INFERNO"?2:1);
    const heavy=p.c.attacks.heavy.reach*(p.ult&&name==="INFERNO"?2:1);
    if(d>light*.8)key(dir,true);
    if(r<.26+ai.aggression*.005){
      if(name==="INFERNO"){
        if(ready("rise")&&!p.ult&&p.hp>300&&d<3)return tap("rise");
        if(ready("storm")&&q.c.name!=="INFERNO")return tap("storm");
      }else if(name==="OGRE"){
        if(ready("storm")&&p.hp<=p.c.hp-250&&d>2)return tap("storm");
        if(ready("rise")&&!q.y&&d>1.3)return tap("rise");
      }else if(name==="CYBURAI"){
        if(ready("rise")&&d>2)return tap("rise");
        if(ready("storm")&&d>1.25)return tap("storm");
      }else{
        if(ready("rise")&&!q.y)return tap("rise");
        if(ready("storm")&&d<heavy)return tap("storm");
      }
    }
    if(d<=heavy)return tap(q.guard||d>light||r<.3?"heavy":"light");
    if(!p.chain&&!p.cd.dash&&d>4&&name!=="CYBURAI"&&r<.3)tap("dash");
    return;
  }
  if (d > 1.1) key(dir, true);
  if(p.c.name==="PHARAOH"&&d<=5){
    if(!p.cd.storm&&!p.busy.storm&&r<.2)tap("storm");
    else if(!p.cd.rise&&!p.busy.rise&&r<.35)tap("rise");
    else tap(d>4||r<.52?"heavy":"light");
    return;
  }
  if (d > 2.5) {
    if (!p.cd.storm && r < .17*ai.aggression/50) tap("storm");
    else if (!p.cd.dash && r < 0.42) tap("dash");
  } else if (d <= 1.7) {
    if (q.y > 0.7) tap("jump");
    if (ai.precision >= 65 && d <= 1.23) {
      if (q.guard) tap(p.cd.rise ? "heavy" : "rise");
      else if (q.stun && q.stun > 0.3) tap("heavy");
      else tap("light");
      return;
    }
    if (r < 0.12) key("guard", true);
    else if (r < 0.3 && !p.cd.rise) tap("rise");
    else tap(d > 1.22 || q.guard || r < 0.51 ? "heavy" : "light");
  }
}

