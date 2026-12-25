export function think(game, mode, brain) {
  const [q, p] = game.p;
  if (game.t < brain.next) return;
  brain.next = game.t + 0.09 + Math.random() * 0.09;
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
  if (p.stun || p.wind) return;
  if (p.charge >= p.c.ult.need && !p.y) {
    tap("ult");
    return;
  }
  if (p.at) {
    if (p.at.k === "light" && p.at.used && r < 0.6) tap("rise");
    return;
  }
  if (game.shots.some((s) => !s.id && Math.abs(s.x - p.x) < 2.5) && r < 0.7) {
    tap("jump");
    return;
  }
  if (q.at && d < 1.75 && r < 0.43) {
    key("guard", true);
    return;
  }
  if (d > 1.1) key(dir, true);
  if (d > 2.5) {
    if (!p.cd.storm && r < 0.17) tap("storm");
    else if (!p.cd.dash && r < 0.42) tap("dash");
  } else if (d <= 1.7) {
    if (q.y > 0.7) tap("jump");
    if (r < 0.12) key("guard", true);
    else if (r < 0.3 && !p.cd.rise) tap("rise");
    else tap(d > 1.22 || q.guard || r < 0.51 ? "heavy" : "light");
  }
}
