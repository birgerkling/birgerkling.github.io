import { brush, X, U, F } from "./arena.mjs";
const ref = new Image();
ref.src = "steelborn/knight.png";
const ink = "#160f20",
  gold = "#ffd693",
  steel = "#9693b0",
  hi = "#fffcf5",
  shade = "#504860";
function angle(s) {
  const a = s.a,
    t = s.t * s.rate,
    r = s.k === "rise",
    start = r ? 1.38 : s.k === "heavy" ? -2.64 : -1.55,
    end = r ? -1.35 : 0.98;
  const contact = r ? -0.44 : 0.02;
  if (t < a.start * 0.68) return 2.55 + ((start - 2.55) * t) / (a.start * 0.68);
  if (t < a.start)
    return start + ((contact - start) * (t / a.start - 0.68)) / 0.32;
  if (t < a.start + a.active)
    return contact + ((end - contact) * (t - a.start)) / a.active;
  return end + ((2.55 - end) * (t - a.start - a.active)) / a.recovery;
}
export function drawKnight(c, p, t, outcome) {
  const { box, line, poly, glow } = brush(c),
    x = X(p.x),
    y = F - Math.round(p.y * U),
    a = p.at,
    red = p.ult || p.wind,
    win = outcome === p.id,
    dead = outcome !== null && !win;
  const walk = p.walk && !p.y && !p.dash,
    stride = walk ? Math.sin(17 * t * p.face * Math.sign(p.walk)) : 0;
  const bend = dead
    ? 10
    : win
      ? 0
      : p.stun
        ? p.kind === "break"
          ? 7
          : 3
        : p.land
          ? 4
          : p.dash
            ? 5
            : p.guard
              ? 2
              : walk
                ? Math.abs(stride) * 2
                : Math.sin(t * 3) * 0.65;
  const tilt = dead
    ? 4
    : win
      ? 0
      : p.stun
        ? p.kind === "break"
          ? 3
          : -4
        : p.dash
          ? 6
          : a
            ? 3
            : walk
              ? 2
              : 0;
  const cloth = p.id ? "#24518a" : "#8c163a",
    edge = p.id ? "#54c9ff" : "#e03550",
    fold = p.id ? "#17254e" : "#430e24";
  c.save();
  c.translate(x, F);
  box(-16, -2, 32, 3, "#110c21aa");
  c.restore();
  c.save();
  c.translate(x, y);
  c.scale(p.face, 1);
  if (red) glow(0, -20, 34, "#c20f3c70");
  if (p.dash)
    for (let i = 0; i < 9; i++)
      box(-40 + i * 3, -6 - i * 3, 30, 1, i % 2 ? edge : "#c7cfee77");
  c.translate(0, Math.round(bend));
  const fly = p.dash || walk || p.y || a;
  for (let j = 0; j < 25; j++) {
    const u = j / 24,
      h = Math.sin(t * 6 - j * 0.35) * u * 3;
    const xx = Math.round(tilt - 3 - j * (fly ? 1.15 : 0.81) + h),
      yy = Math.round(-31 + j * (fly ? 0.36 : 0.56) + h);
    line(xx, yy, xx + 4 + j * 0.48, yy + 5 + u * 4, fold, 3);
    line(xx, yy + 1, xx + 3 + j * 0.24, yy + 6, cloth, 3);
    box(xx, yy, 3, 1, j === 24 ? gold : edge);
    if (j > 21) box(xx, yy + 3, 1, 7, gold);
  }
  function limb(x1, y1, x2, y2, w) {
    const stroke = (k, col) =>
      line(x1 - k / 2, y1 - k / 2, x2 - k / 2, y2 - k / 2, col, k);
    stroke(w + 2, ink);
    stroke(w, shade);
    stroke(w - 2, steel);
    stroke(1, hi);
  }
  for (const i of [1, -1]) {
    const foot = i * 7 + i * stride * 7 - (p.dash ? 6 : 0),
      fy = -bend - 2 - (p.y ? (i === 1 ? 6 : 2) : Math.max(0, i * stride) * 4);
    const kx = i * 6 + stride * i * 4 + (p.y ? 4 : 0);
    limb(i * 3, -17, kx, -10, 5);
    limb(kx, -9, foot, fy - 2, 4);
    box(kx - 3, -12, 6, 4, steel);
    box(kx - 3, -12, 6, 1, gold);
    box(kx, -11, 2, 2, hi);
    box(foot - 3, fy - 2, 9, 5, ink);
    box(foot - 2, fy - 2, 6, 3, steel);
    box(foot, fy - 2, 3, 1, hi);
  }
  poly(
    [
      [-3, -20],
      [4, -20],
      [4, -10],
      [2, -7],
      [-2, -10],
    ],
    gold,
  );
  poly(
    [
      [-2, -20],
      [3, -20],
      [3, -10],
      [2, -9],
      [-1, -10],
    ],
    cloth,
  );
  box(1, -15, 1, 5, hi);
  box(0, -14, 3, 1, hi);
  limb(tilt + 5, -28, tilt + 10, p.guard ? -30 : -19, 4);
  poly(
    [
      [-6 + tilt, -32],
      [6 + tilt, -32],
      [7, -23],
      [5, -17],
      [-6, -17],
    ],
    ink,
  );
  poly(
    [
      [-5 + tilt, -31],
      [5 + tilt, -31],
      [6, -24],
      [2, -21],
      [-5, -23],
    ],
    steel,
  );
  poly(
    [
      [-4 + tilt, -30],
      [4 + tilt, -30],
      [5, -26],
      [-4, -25],
    ],
    hi,
  );
  box(tilt + 2, -29, 1, 6, cloth);
  box(tilt, -28, 5, 1, cloth);
  box(-5, -21, 11, 2, "#744033");
  box(1, -21, 3, 2, gold);
  box(tilt - 5, -33, 12, 3, cloth);
  box(tilt, -32, 7, 1, edge);
  if (ref.naturalWidth)
    c.drawImage(ref, 595, 0, 352, 247, tilt - 7, -42, 15, 11);
  if (red) {
    box(tilt + 2, -36, 2, 1, "#ff1544");
    box(tilt + 5, -36, 1, 1, "red");
    glow(tilt + 4, -36, 6, "#fa0f3e");
  }
  let rad = dead
    ? 1.12
    : win
      ? -1.57
      : p.wind
        ? -1.57 + (3.9 * p.wind) / p.c.ult.wind
        : a
          ? angle(a)
          : p.guard
            ? -1.36
            : p.stun
              ? 1.72
              : p.dash
                ? 2.9
                : dead
                  ? 1.1
                  : 2.55 + 0.05 * Math.sin(t * 4);
  const hx = dead
      ? 3
      : win || p.wind
        ? 6
        : p.guard
          ? 8
          : a
            ? 8 + 9 * Math.cos(rad)
            : p.dash
              ? -8
              : -7,
    hy = dead
      ? -13
      : p.wind || win
        ? -39
        : p.guard
          ? -21
          : a
            ? -23 + 9 * Math.sin(rad)
            : -19;
  const len = a && !a.a.projectile ? Math.round(a.a.reach * U) - 15 : 27;
  if (
    !dead &&
    !win &&
    a &&
    a.t * a.rate >= a.a.start &&
    a.t * a.rate < a.a.start + a.a.active + 0.09
  ) {
    for (let j = 0; j < 21; j++) {
      const arc = rad + (a.k === "rise" ? 1 : -1) * j * 0.073;
      const v = len + 8;
      line(
        6 + Math.cos(arc) * (v - 11 + j * 0.45),
        -23 + Math.sin(arc) * (v - 11 + j * 0.45),
        6 + Math.cos(arc) * v,
        -23 + Math.sin(arc) * v,
        red ? "#ff2056" : "#8C2446",
        3,
      );
      box(
        6 + Math.cos(arc) * v,
        -23 + Math.sin(arc) * v,
        2,
        2,
        red ? hi : "#ff5475",
      );
    }
  }
  const ex = (hx + tilt - 5) / 2 - 2,
    ey = (hy - 28) / 2 + 4;
  limb(tilt - 5, -28, ex, ey, 5);
  limb(ex, ey, hx, hy, 4);
  poly(
    [
      [tilt - 10, -29],
      [tilt - 6, -34],
      [tilt, -31],
      [tilt - 2, -26],
      [tilt - 9, -26],
    ],
    ink,
  );
  poly(
    [
      [tilt - 9, -29],
      [tilt - 6, -33],
      [tilt - 1, -31],
      [tilt - 3, -27],
      [tilt - 9, -27],
    ],
    steel,
  );
  line(tilt - 9, -29, tilt - 6, -32, hi, 2);
  box(tilt - 9, -27, 7, 1, gold);
  function seg(u, v, w, col) {
    line(
      hx + Math.cos(rad) * u - w / 2,
      hy + Math.sin(rad) * u - w / 2,
      hx + Math.cos(rad) * v - w / 2,
      hy + Math.sin(rad) * v - w / 2,
      col,
      w,
    );
  }
  seg(-5, len + 2, 5, ink);
  seg(-4, 4, 2, gold);
  seg(4, len, 3, red ? "#ff114b" : steel);
  seg(5, len + 2, 1, hi);
  line(
    hx + 4 * Math.cos(rad) + 5 * Math.sin(rad),
    hy + 4 * Math.sin(rad) - 5 * Math.cos(rad),
    hx + 4 * Math.cos(rad) - 5 * Math.sin(rad),
    hy + 4 * Math.sin(rad) + 5 * Math.cos(rad),
    gold,
    2,
  );
  box(hx - 2, hy - 2, 4, 4, shade);
  box(hx - 2, hy - 2, 4, 1, hi);
  if (red)
    glow(
      hx + Math.cos(rad) * len * 0.6,
      hy + Math.sin(rad) * len * 0.6,
      18,
      "#ff0a4590",
    );
  if (p.guard || p.react)
    for (let j = -10; j <= 10; j++)
      box(15 - j * j * 0.04, j - 22, 1, 2, p.react ? "#fff" : "#86e5ff");
  c.restore();
}
