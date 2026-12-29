import { rules } from "./data.mjs?v=divine1";
export const dt = 1 / rules.tick,
  clamp = (x, l, h) => Math.max(l, Math.min(h, x)),
  dec = (t) => (t <= dt + 1e-8 ? 0 : t - dt);
export function launch(p, height) {
  p.v = Math.sqrt(2 * p.gravity * height);
}
export function move(p, dir) {
  const c = p.c;
  const speed =
    c.speed * (1+.7*(p.momentum||0)/4) *
    (p.ult ? c.ult.speed : 1) *
    (p.guard ? 0.5 : (p.at?.a.move ?? 1)) *
    (p.slow ? p.slowFactor : 1);
  p.walk = p.stun || p.wind || p.dash ? 0 : dir * speed;
  let dx = p.dash ? (p.dd * c.dash.distance) / c.dash.time : p.walk;
  if (p.pushTime) {
    dx += (p.push * (2 * p.pushTime - dt)) / rules.pushTime ** 2 / (c.tier===3?p.factor:1);
    p.pushTime = dec(p.pushTime);
  }
  p.x += dt * (p.roll ? p.spin : p.bolt ? p.boltDir*20 : dx*p.factor);
  if (p.x < 0 || p.x > rules.width) {
    if (p.wall) {
      p.push = -Math.sign(dx) * p.wall;
      p.pushTime = rules.pushTime;
      p.wall = 0;
    }
    p.x = clamp(p.x, 0, rules.width);
  }
  if (p.y || p.v) {
    const elapsed=dt*(p.tempo||1);
    p.y += p.v * elapsed - (p.gravity * elapsed * elapsed) / 2;
    p.v -= p.gravity * elapsed;
    if (p.y <= 1e-8) {
      p.y = p.v = 0;
      p.land = 0.09;
      if (p.bounce) {
        launch(p, p.bounce);
        p.bounce = 0;
      }
    }
    if (p.y > 3.4) {
      p.y = 3.4;
      p.v = Math.min(p.v, 0);
    }
  }
}
export function separate(a, b) {
  if (Math.abs(a.y - b.y) > 0.94) return;
  if (a.x > b.x) [a, b] = [b, a];
  if (b.x - a.x < 0.56) {
    a.x = clamp((a.x + b.x - 0.56) / 2, 0, rules.width - 0.56);
    b.x = a.x + 0.56;
  }
}

