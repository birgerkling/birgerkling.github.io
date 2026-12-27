import { Duel } from "./combat.mjs";
import { dt } from "./physics.mjs";
import { arena, X, F, U, brush } from "./arena.mjs";
import { drawKnight } from "./knight.mjs";
import { Effects } from "./effects.mjs";
import { audio, play, settings } from "./audio.mjs";
import { bind, keys, actions, names, short } from "./controls.mjs?v=6";
import { think, levels } from "./ai.mjs?v=2";
const $ = (s) => document.querySelector(s),
  c = $("canvas").getContext("2d"),
  modal = $("dialog");
c.imageSmoothingEnabled = false;
const touch =
  matchMedia("(any-pointer:coarse)").matches || navigator.maxTouchPoints > 0;
let game,
  mode,
  fx,
  paused = false,
  brain,
  delay = 0,
  ended = 0,
  last = 0,
  acc = 0,
  clock = 0,
  ready = 0;
function dialog(title, body, buttons) {
  modal.innerHTML = "<h2>" + title + "</h2>" + body;
  for (const [text, callback] of buttons) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = () => {
      modal.close();
      callback();
    };
    modal.append(b);
  }
  modal.showModal();
}
function pause() {
  if (!game || paused || game.result !== null) return;
  resetInputs();
  paused = true;
  for (const p of game.p) {
    p.keys.clear();
    p.guard = false;
    p.queue = p.motion = null;
  }
  dialog("Paused", "", [
    ["Resume", () => (paused = false)],
    ["Controls", help],
    ["Settings", options],
    ["Restart", () => start(mode)],
    ["Main menu", home],
  ]);
}
function back() {
  if (game) {
    paused = false;
    pause();
  }
}
modal.oncancel = (e) => {
  if (game) {
    e.preventDefault();
    if (game.result === null) {
      modal.close();
      paused = false;
    }
  }
};
function options() {
  dialog(
    "Settings",
    ["music", "sound", "shake"]
      .map(
        (k, i) =>
          "<label>" +
          ["Music", "Sound effects", "Screen shake"][i] +
          '<input type="checkbox" ' +
          (settings[k] ? "checked" : "") +
          "></label>",
      )
      .join(""),
    [["Done", back]],
  );
  modal.querySelectorAll("input").forEach(
    (el, i) =>
      (el.onchange = () => {
        settings[["music", "sound", "shake"][i]] = el.checked;
        try {
          localStorage.steelborn1 = JSON.stringify(settings);
        } catch {}
        audio();
      }),
  );
}
function help() {
  const key = (i, j) =>
    keys[i][j]
      .replace(/Key|Arrow|Left(?=Shift)/g, "")
      .replace("ShiftLeft", "Shift")
      .replace("ControlRight", "R Ctrl")
      .replace("Numpad", "Num ");
  dialog(
    "Controls",
    '<div class="control"><b>Action</b><b>P1</b><b>P2</b></div>' +
      names
        .map(
          (n, j) =>
            '<div class="control"><span>' +
            n +
            "</span><span>" +
            key(0, j) +
            "</span><span>" +
            key(1, j) +
            "</span></div>",
        )
        .join("") +
      '<small id="controller-status">Press a button on your controller to connect.</small>' +
      "<small>DualShock 4 · Left stick or D-pad to move, ✕ Jump, □ Light, △ Heavy, ○ Awakening, L1 Block / Parry, R1 Dash, L2 Rising Blade, R2 Crimson Tornado, OPTIONS Pause / Resume. A second controller controls P2 in Local Multiplayer. If the controller is blocked in the embedded game, <a href='https://birgerkling.github.io/steelborn.html' target='_top'>open Steelborn directly</a>.</small>" +
      "<small>P2 alternate keys · / for dash and 7 8 9 0 − for attacks. Press Esc to pause. Slide the joystick left or right to move. Push up to jump, or diagonally to jump while moving. Return to center before jumping again. Blue controls belong to P2.</small><small>Hold block to stop light attacks. Block within 200 ms to parry. Jump over Crimson Tornado. Chain a light into Rising Blade, then jump to follow up. Awaken on the ground at 750 total damage dealt and taken.</small><small>Training · Guard holds block. Spar repeats heavy strikes up close. Duel fights back. Reset restores both fighters.</small>",
    [["Back", back]],
  );
}
function home() {
  resetInputs();
  game = null;
  mode = null;
  paused = false;
  document.body.className = "";
  for (const s of ["#pause", "#hud", "#training", "#pads"]) $(s).hidden = true;
  $("#menu").hidden = false;
  $("#hint").textContent = "";
}
let difficulty = "Medium";
function pickLevel() {
  dialog(
    "Bot difficulty",
    "<small>Same Knight stats. Faster reactions and stronger defense at higher levels.</small>",
    [
      ...Object.keys(levels).map((level) => [
        level,
        () => {
          difficulty = level;
          start("bot");
        },
      ]),
      ["Back", () => {}],
    ],
  );
}
function start(m) {
  resetInputs();
  mode = m;
  brain = { next: 0.25, level: difficulty };
  paused = false;
  ended = 0;
  acc = 0;
  delay = m === "training" ? 0 : 1.35;
  ready = 0;
  fx = new Effects();
  game = new Duel((e) => {
    fx.add(e);
    play(
      e.type === "end"
        ? e.id === 0 || mode === "local"
          ? "win"
          : "lose"
        : e.type,
    );
  });
  if (mode === "training") {
    game.p[0].x = 4.7;
    game.p[1].x = 5.7;
    game.p[0].charge = game.p[0].c.ult.need;
  }
  $("#menu").hidden = true;
  $("#pause").hidden = $("#hud").hidden = false;
  $("#training").hidden = m !== "training";
  $("#pads").hidden = !touch;
  $(".pad:nth-child(2)").hidden = m !== "local";
  document.body.className = (touch ? "touch " : "") + m;
  $("#hint").textContent = "";
  hud();
}
function icon(k) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 20;
  const { box, line, poly } = brush(canvas.getContext("2d"));
  const gold = "#ffe1a0",
    white = "#ffefdc",
    red = "#ff3658";
  if (k === "rise") {
    line(4, 14, 14, 4, white, 2);
    line(7, 15, 16, 6, red);
    line(3, 10, 9, 16, gold, 2);
    line(4, 14, 2, 17, gold);
    poly(
      [
        [11, 4],
        [18, 1],
        [16, 8],
      ],
      white,
    );
  } else if (k === "storm") {
    for (let j = 0; j < 5; j++) {
      let y = 4 + j * 3;
      line(1 + j * 2, y, 18 - j * 2, y - 2, j % 2 ? white : red, 2);
    }
  } else if (k === "ult") {
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      line(10, 10, 10 + Math.cos(a) * 9, 10 + Math.sin(a) * 9, red);
    }
    poly(
      [
        [10, 1],
        [16, 12],
        [10, 18],
        [4, 12],
      ],
      red,
    );
    poly(
      [
        [10, 4],
        [13, 11],
        [10, 15],
        [7, 11],
      ],
      gold,
    );
  } else
    for (const x of [3, 10]) {
      line(x, 4, x + 5, 9, white, 3);
      line(x, 14, x + 5, 9, gold, 3);
    }
  return '<img class="icon" alt="" src="' + canvas.toDataURL() + '">';
}
const skills = ["dash", "rise", "storm", "ult"];
$("#hud").innerHTML = [0, 1]
  .map(
    (i) =>
      '<div class="player p' +
      i +
      '"><div class="title"><span class="tag"></span>KNIGHT <span class="hp"></span></div><div class="track"><i></i></div><div class="track charge"><i></i></div><div class="skills">' +
      skills
        .map(
          (k) =>
            '<b title="' +
            names[actions.indexOf(k)] +
            '">' +
            icon(k) +
            "<span></span></b>",
        )
        .join("") +
      '</div><div class="combo"></div></div>',
  )
  .join("");
function set(el, v) {
  if (el.textContent !== v) el.textContent = v;
}
function hud() {
  for (const p of game.p) {
    const el = $(".p" + p.id),
      tag = !p.id
        ? "P1"
        : mode === "local"
          ? "P2"
          : mode === "training"
            ? "CPU"
            : difficulty;
    set(el.querySelector(".tag"), tag);
    set(el.querySelector(".hp"), Math.ceil(p.hp) + " / " + p.c.hp);
    el.querySelector(".track i").style.width = (100 * p.hp) / p.c.hp + "%";
    el.querySelector(".charge i").style.width =
      100 *
        (p.wind ? 1 : p.ult ? p.ult / p.c.ult.time : p.charge / p.c.ult.need) +
      "%";
    el.querySelectorAll(".skills b").forEach((item, i) => {
      const v = p.cd[skills[i]];
      const active = p.wind || p.ult || p.charge >= p.c.ult.need;
      const text =
        i === 3
          ? p.wind
            ? "AWAKEN"
            : p.ult
              ? p.ult.toFixed(1) + "s"
              : active
                ? "READY"
                : Math.floor((100 * p.charge) / p.c.ult.need) + "%"
          : v
            ? Math.ceil(v * 10) / 10 + "s"
            : short[actions.indexOf(skills[i])];
      set(item.lastChild, text);
      item.classList.toggle("charged", i === 3 && !!active);
    });
    if (p.combo >= 2)
      p.readout = {
        until: game.t + 0.75,
        text: p.combo + " HITS · " + Number(p.sum.toFixed(2)) + " DMG",
      };
    set(
      el.querySelector(".combo"),
      p.readout?.until > game.t ? p.readout.text : "",
    );
  }
}
$("#pads").innerHTML = [0, 1]
  .map(
    (i) =>
      `<div class="pad"><div class="stick" data-stick="${i}" role="group" aria-label="P${i + 1} joystick"><i></i></div>` +
      actions
        .map((k, j) =>
          j < 3
            ? ""
            : '<button data-press="' +
              i +
              ":" +
              k +
              '" aria-label="P' +
              (i + 1) +
              " " +
              names[j] +
              '">' +
              short[j] +
              "</button>",
        )
        .join("") +
      "</div>",
  )
  .join("");
const { reset: resetInputs, pollPads } = bind((i, k, d) => {
  if (!game || paused || (i && mode !== "local")) return false;
  if (!delay || !d || ["left", "right", "guard"].includes(k)) game.key(i, k, d);
  return true;
}, pause);
$("#pause").onclick = pause;
$("#help").onclick = help;
$("#options").onclick = options;
document
  .querySelectorAll("[data-mode]")
  .forEach(
    (b) =>
      (b.onclick = () =>
        b.dataset.mode === "bot" ? pickLevel() : start(b.dataset.mode)),
  );
$("#fill").onclick = () => {
  const p = game.p[0];
  if (!p.ult && !p.wind) p.charge = p.c.ult.need;
};
$("#reset").onclick = () => start("training");
$("select").onchange = () => {
  $("select").blur();
  start("training");
};
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
  audio();
});
document.addEventListener("pointerdown", audio, { once: true });
document.addEventListener("keydown", audio, { once: true });
function controllerOptions() {
  if (!modal.open) pause();
  else if (paused && modal.querySelector("h2")?.textContent === "Paused") {
    modal.close();
    paused = false;
  }
}
function frame(now) {
  const controllerStatus = pollPads(game && !paused && !modal.open ? (mode === "local" ? 2 : 1) : 0, controllerOptions);
  const controllerHelp = $("#controller-status");
  if (controllerHelp) set(controllerHelp, controllerStatus);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!paused) clock += elapsed;
  if (!game) {
    arena(c, clock, false);
    requestAnimationFrame(frame);
    return;
  }
  if (!paused) {
    if (delay) {
      delay = Math.max(0, delay - elapsed);
      set($("#hint"), delay > 0.45 ? "READY" : "FIGHT");
      if (!delay) set($("#hint"), "");
    } else if (game.result !== null) {
      ended += elapsed;
      if (ended > 0.9) {
        paused = true;
        if (mode === "training") start("training");
        else
          dialog(
            mode === "local"
              ? "Player " + (game.result + 1) + " wins"
              : game.result
                ? "Defeat"
                : "Victory",
            "",
            [
              ["Rematch", () => start(mode)],
              ["Main menu", home],
            ],
          );
      }
    } else {
      acc += elapsed;
      while (acc >= dt) {
        if (mode !== "local" && !game.stop) {
          const opponent = mode === "bot" ? "bot" : $("select").value;
          if (mode === "training")
            brain.level = $("select").selectedOptions[0].dataset.level;
          think(game, opponent, brain);
        }
        game.tick();
        acc -= dt;
      }
      if (mode === "training" && game.result === null)
        for (const p of game.p)
          if (!p.stun && game.t - game.p[1 - p.id].last > 1.5) p.hp = p.c.hp;
    }
    hud();
  }
  const blood = game.p.some((p) => p.ult);
  c.save();
  if (fx.shake && settings.shake && !paused) {
    const a = fx.shake;
    c.translate(
      Math.round((Math.random() * 2 - 1) * a),
      Math.round((Math.random() * 2 - 1) * a),
    );
  }
  arena(c, clock, blood);
  for (const p of game.p) {
    drawKnight(c, p, game.t + ended, game.result);
    c.fillStyle = p.id ? "#71d9ff" : "#ff5380";
    c.textAlign = "center";
    c.font = "bold 7px monospace";
    c.fillText(
      p.id ? (mode === "local" ? "P2" : "CPU") : "P1",
      X(p.x),
      F - p.y * U - 51,
    );
  }
  fx.draw(c, game, clock, paused ? 0 : elapsed);
  c.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
