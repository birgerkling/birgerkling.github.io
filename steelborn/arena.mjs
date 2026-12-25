export const W = 480,
  H = 270,
  F = 219,
  U = 40,
  X = (x) => Math.round(32 + x * U);
export function brush(c) {
  const box = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const line = (x, y, u, v, col, size = 1) => {
    let n = Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v))) || 1;
    for (let i = 0; i <= n; i++)
      box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, size, size, col);
  };
  const poly = (pts, col) => {
    let ys = pts.map((p) => p[1]);
    for (let y = Math.ceil(Math.min(...ys)); y < Math.max(...ys); y++) {
      const hits = [];
      pts.forEach(([x1, y1], i) => {
        const [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
          hits.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1));
      });
      hits.sort((a, b) => a - b);
      for (let i = 0; i < hits.length; i += 2)
        box(
          hits[i],
          y,
          Math.max(1, Math.round(hits[i + 1]) - Math.round(hits[i])),
          1,
          col,
        );
    }
  };
  const glow = (x, y, r, col) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "transparent");
    c.save();
    c.globalCompositeOperation = "lighter";
    box(x - r, y - r, 2 * r, 2 * r, g);
    c.restore();
  };
  return { box, line, poly, glow };
}
const layer = (fn) => {
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H;
  const c = el.getContext("2d");
  fn(c, brush(c));
  return el;
};
function landscape(red) {
  let seed = 942;
  const rnd = (n) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  };
  return layer((c, { box, line, poly, glow }) => {
    let g = c.createLinearGradient(0, 0, 0, 207);
    (red
      ? ["#100f26", "#481536", "#b32b4c", "#f96559", "#6a2644"]
      : ["#101427", "#303360", "#85648c", "#ffac79", "#ec7572"]
    ).forEach((col, i) => g.addColorStop(i / 4, col));
    box(0, 0, W, H, g);
    for (let i = 0; i < 165; i++) box(rnd(W), rnd(115), 1, 1, "#ffecdb88");
    const mx = 298,
      my = 88,
      r = red ? 38 : 26;
    glow(mx, my, r * 2.7, red ? "#ff143bba" : "#ffa965ab");
    for (let i = -r; i <= r; i++) {
      let w = Math.round(Math.sqrt(r * r - i * i));
      box(
        mx - w,
        my + i,
        2 * w,
        1,
        red ? (i > 16 ? "#ff3944" : "#ff6552") : i > 12 ? "#ffd391" : "#fff4c9",
      );
      if (rnd(2)) box(mx - w + rnd(w), my + i, rnd(w), 1, "#ee805735");
    }
    for (let i = 0; i < 51; i++) {
      let x = rnd(530) - 40,
        y = 45 + rnd(97);
      for (let j = 0; j < 14; j++)
        box(
          x + rnd(44),
          y + rnd(7),
          rnd(44),
          1 + rnd(3),
          j < 10 ? "#35235220" : "#ffbd901b",
        );
    }
    for (let k = 0; k < 3; k++) {
      const col = red
        ? ["#902940", "#612340", "#391930"][k]
        : ["#81517a", "#533d69", "#30294c"][k];
      let y = 125 + k * 18;
      for (let x = 0; x < W; x++) {
        y += rnd(5) - 2;
        y +=
          (128 +
            k * 18 +
            15 * Math.sin(x * 0.038 + k * 3) +
            9 * Math.cos(x * 0.062) -
            y) *
          0.13;
        box(x, y, 1, 220 - y, col);
        if (k === 0 && rnd(4) === 1) line(x, y, x - 5, y + 7, "#ffb99560");
        if (k && rnd(4) === 1) {
          const h = 4 + rnd(k * 8);
          for (let j = 0; j < h; j++) {
            const w = Math.floor(j * 0.24);
            box(x - w, y - h + j, 1 + 2 * w, 1, col);
          }
        }
      }
    }
    const dark = red ? "#321328" : "#241f40",
      lit = red ? "#6c2336" : "#543754";
    function tower(x, y, w, h, top = true) {
      box(x, y, w, h, dark);
      box(x, y, 3, h, lit);
      box(x - 2, y, w + 4, 4, dark);
      box(x - 2, y, w + 4, 1, "#ab6370");
      if (top) {
        poly(
          [
            [x - 3, y],
            [x + w / 2, y - w * 1.65],
            [x + w + 3, y],
          ],
          dark,
        );
        line(x - 3, y - 1, x + w / 2, y - w * 1.65, "#a76468");
        box(x + w / 2, y - w * 1.65 - 8, 1, 10, dark);
        box(x + w / 2, y - w * 1.65 - 8, 9, 3, "#a02947");
      } else for (let j = 0; j < w; j += 5) box(x + j, y - 3, 3, 4, dark);
      for (let j = 6; j < h - 3; j += 12)
        for (let i = 4; i < w - 1; i += 5)
          box(x + i, y + j, 2, 4, rnd(4) ? "#110f27" : "#ffba61");
    }
    tower(347, 120, 67, 48, false);
    tower(365, 73, 18, 87);
    tower(387, 91, 14, 68);
    tower(350, 100, 12, 60);
    tower(375, 106, 16, 56, false);
    tower(404, 114, 10, 53);
    for (let i = 0; i < 10; i++)
      tower(320 + 13 * i, 146 + rnd(8), 10, 24, rnd(2));
    poly(
      [
        [267, 192],
        [328, 156],
        [368, 143],
        [410, 151],
        [453, 133],
        [480, 137],
        [480, 220],
        [267, 220],
      ],
      dark,
    );
    for (let i = 0; i < 140; i++) {
      let x = rnd(480);
      box(x, 174 + rnd(30), rnd(36), 1, "#ef97921a");
    }
    for (const x of [4, 66, 417, 469]) {
      let y = x === 66 || x === 417 ? 145 : 83;
      for (let j = 0; j < 11; j++) {
        box(x, y + j * 10, 13, 9, "#191a32");
        box(x + 11, y + j * 10, 2, 9, "#493044");
        box(x, y + j * 10 + 9, 13, 1, "#100f22");
      }
      box(x - 3, y - 4, 19, 6, "#17152a");
      box(x - 3, y - 4, 19, 1, "#f99e72");
      if (y === 83) {
        const a = x > 400 ? x - 29 : x + 15;
        box(a, y + 6, 30, 2, "#170f25");
        box(a + 5, y + 8, 18, 47, "#711f3b");
        box(a + 8, y + 8, 1, 44, "#b14b4d");
        box(a + 19, y + 8, 1, 44, "#b14b4d");
        poly(
          [
            [a + 5, y + 55],
            [a + 23, y + 55],
            [a + 14, y + 64],
          ],
          "#711f3b",
        );
        line(a + 14, y + 20, a + 14, y + 43, "#df9f65", 2);
        box(a + 10, y + 25, 10, 2, "#df9f65");
      }
    }
    for (let x = 0; x < W; x += 24) {
      box(x, 189, 12, 18, "#1c1b31");
      box(x, 189, 12, 1, "#955968");
    }
    box(0, 201, W, 69, "#100f22");
    for (let y = 201; y < 270; y += 8) {
      for (let x = -rnd(24); x < 480; ) {
        const w = 17 + rnd(28),
          h = y < 219 ? 6 : 7;
        const col =
          y < 219
            ? ["#605063", "#574559", "#6f5261"]
            : y < 234
              ? ["#383048", "#3b344a", "#29283f"]
              : ["#202036", "#19192c", "#251f35"];
        box(x, y, w, h, col[rnd(3)]);
        box(x, y, w, 1, y < 219 ? "#b27976" : "#50405a");
        for (let j = 0; j < 9; j++)
          box(x + rnd(w), y + rnd(h), rnd(4), 1, "#100e222f");
        if (rnd(3) === 0) {
          line(x + 8, y, x + 12, y + 4, "#19172b");
          line(x + 12, y + 4, x + 10, y + 7, "#19172b");
        }
        x += w + 1;
      }
    }
    box(0, F, 480, 2, "#e2a076");
    box(0, F + 2, 480, 2, "#160f20");
    for (let x = 0; x < 550; x += 94) {
      for (let j = 0; j < 40; j++) {
        let w = Math.floor(Math.sqrt(40 ** 2 - (40 - j) ** 2));
        box(x - w, 236 + j, w * 2, 1, "#090a19");
      }
    }
  });
}
const sk = [landscape(false), landscape(true)];
export function arena(c, t, blood) {
  c.drawImage(sk[+blood], 0, 0);
  const { box, glow, line } = brush(c);
  for (let i = 0; i < 7; i++) {
    const x = ((t * 8 + i * 12) % 600) - 65,
      y = 85 + (i % 3) * 6 + Math.sin(t + i) * 4;
    line(x, y, x - 3, y + Math.sin(6 * t + i) * 2, "#352640");
    line(x, y, x + 3, y + Math.sin(6 * t + i) * 2, "#352640");
  }
  for (const x of [72, 423]) {
    glow(x, 138, 31 + 3 * Math.sin(t * 9), "#ff651e92");
    for (let i = 0; i < 19; i++) {
      const j = (t * 22 + i * 5) % 18;
      box(
        x + Math.sin(i * 31 + j * 0.6) * 3,
        141 - j,
        2,
        4,
        j < 9 ? "#fff790" : "#ff773a",
      );
    }
  }
  for (let i = 1; i <= 55; i++)
    box(
      (i * 71 + t * 7) % 480,
      229 - ((i * 37 + t * ((i % 5) + 9)) % 120),
      1,
      1,
      i % 3 ? "#ffc475" : "#ed6974",
    );
}
