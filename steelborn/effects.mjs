import { brush, F, X, U } from "./arena.mjs";
export class Effects {
  parts = [];
  waves=[];
  shake = 0;
  labels = [];
  add(e) {
    if (
      !["bonk","breakout","escape","block", "parry", "clash", "hit", "awake", "moon", "dash"].includes(
        e.type,
      )
    )
      return;
    const x = X(e.x),
      y = F - e.y * U;
    const name = e.broken
      ? "GUARD BREAK"
      : { bonk:"BONK",breakout:"ESCAPE!",escape:"FREE",parry: "PARRY", block: "BLOCK", clash: "CLASH" }[e.type];
    if (name) this.labels.push({ x, y: y - 30, name, time: 0.52 });
    if(e.type==="escape")this.waves.push({x,y,t:0});
    if(e.type==="bonk")this.shake=4;
    if (e.shake) this.shake = e.shake;
    for (let i = 0; i < (e.type === "moon" ? 70 : 24); i++) {
      let a = Math.random() * 6.28,
        v = 20 + Math.random() * 110;
      this.parts.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (e.attack === "rise" ? 95 : 15),
        color: e.type==="bonk"?"#a39c81":
          i % 3 === 0
            ? "#fff"
            : name
              ? "#8ce9ff"
              : e.type === "hit"
                ? "#ffbf63"
                : "#ff3961",
        time: 0.08 + Math.random() * 0.32,
      });
    }
  }
  draw(c, g, t, dt) {
    const { box, glow, line } = brush(c);
    this.shake = Math.max(0, this.shake - dt * 33);
    for (const s of g.shots) {
      if(s.glyph||s.a.kind)continue;
      let x = X(s.x);
      glow(x, F - 18, 24, "#fe124a90");
      for (let j = 0; j < 36; j++) {
        let a = j * 0.45 - t * 28,
          w = 3 + j / 3,
          dx = x + Math.sin(j * 0.25 + t * 10) * 3;
        line(dx - w, F - j, dx + w, F - j, "#790d36b0");
        box(
          dx + w * Math.cos(a) - 3,
          F - j,
          6,
          2,
          Math.sin(a) > 0 ? "#ff6a8a" : "#b81546",
        );
        box(dx - s.dir * (w + Math.cos(a) * 4), F - j, 3, 1, "#ff453d");
      }
    }
    for (const p of g.p)
      if (p.ult || p.wind)
        for (let i = 0; i < 28; i++) {
          const h = (i * 17 + 60 * t) % 58;
          box(
            X(p.x) + Math.cos(i + h * 0.06) * 17,
            F - p.y * U - h,
            1,
            3,
            i % 3 ? "#ed1349" : "#ff8294",
          );
        }
    this.waves=this.waves.filter(w=>{
      const a=w.t/.28;
      c.save();c.globalAlpha=1-a;c.strokeStyle="#86faff";c.lineWidth=4-3*a;
      c.beginPath();c.ellipse(w.x,w.y,10+90*a,8+38*a,0,0,2*Math.PI);c.stroke();c.restore();
      return (w.t+=dt)<.28;
    });
    this.parts = this.parts.filter((p) => {
      p.x += dt * p.vx;
      p.y += dt * p.vy;
      p.vy += dt * 180;
      line(p.x, p.y, p.x + p.vx * 0.035, p.y + p.vy * 0.035, p.color);
      return (p.time -= dt) > 0;
    });
    this.labels = this.labels.filter((p) => {
      c.font = "bold 8px monospace";
      c.textAlign = "center";
      c.fillStyle = "#ffdf98";
      c.fillText(p.name, Math.max(40, Math.min(440, p.x)), p.y);
      p.y -= dt * 12;
      return (p.time -= dt) > 0;
    });
  }
}

