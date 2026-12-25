export const levels = {
  Easy: {
    delay: 0.3,
    jitter: 0.24,
    guard: 0.09,
    dodge: 0.15,
    chain: 0.08,
    wait: 0.35,
  },
  Medium: {
    delay: 0.09,
    jitter: 0.09,
    guard: 0.43,
    dodge: 0.7,
    chain: 0.6,
    wait: 0,
  },
  Hard: {
    delay: 0.05,
    jitter: 0.04,
    guard: 0.83,
    dodge: 0.95,
    chain: 0.94,
    wait: 0,
  },
};
export function think(game, mode, brain) {
  const [q, p] = game.p;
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
  if (p.stun || p.wind) return;
  if (r < ai.wait) return;
  if (p.charge >= p.c.ult.need && !p.y) {
    tap("ult");
    return;
  }
  if (p.at) {
    if (p.at.k === "light" && p.at.used && r < ai.chain) tap("rise");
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
  if (d > 1.1) key(dir, true);
  if (d > 2.5) {
    if (!p.cd.storm && r < 0.17) tap("storm");
    else if (!p.cd.dash && r < 0.42) tap("dash");
  } else if (d <= 1.7) {
    if (q.y > 0.7) tap("jump");
    if (brain.level === "Hard" && d <= 1.23) {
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
