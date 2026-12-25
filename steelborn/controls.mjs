export const actions = [
  "left",
  "right",
  "jump",
  "dash",
  "guard",
  "light",
  "heavy",
  "rise",
  "storm",
  "ult",
];
export const names = [
  "Left",
  "Right",
  "Jump",
  "Dash",
  "Block / Parry",
  "Light",
  "Heavy",
  "Rising Blade",
  "Crimson Tornado",
  "Crimson Awakening",
];
export const keys = [
  [
    "KeyA",
    "KeyD",
    "KeyW",
    "ShiftLeft",
    "KeyS",
    "KeyJ",
    "KeyK",
    "KeyU",
    "KeyI",
    "KeyO",
  ],
  [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ControlRight",
    "ArrowDown",
    "Numpad1",
    "Numpad2",
    "Numpad4",
    "Numpad5",
    "Numpad6",
  ],
];
const alt = [
  "",
  "",
  "",
  "Slash",
  "",
  "Digit7",
  "Digit8",
  "Digit9",
  "Digit0",
  "Minus",
];
export const short = [
  "◀︎",
  "▶︎",
  "↑",
  "Dash",
  "Block",
  "Light",
  "Heavy",
  "Rise",
  "Storm",
  "Ult",
];
export function bind(send, pause) {
  document.querySelectorAll(".stick").forEach((s) => bindStick(s, send));
  const touches = new Map();
  for (const down of [true, false])
    window.addEventListener(down ? "keydown" : "keyup", (e) => {
      if (e.repeat || e.metaKey || e.altKey) return;
      if (
        e.code === "Escape" &&
        down &&
        !document.querySelector("dialog").open
      ) {
        e.preventDefault();
        return pause();
      }
      keys.forEach((list, i) => {
        const j =
          list.indexOf(e.code) >= 0
            ? list.indexOf(e.code)
            : i
              ? alt.indexOf(e.code)
              : -1;
        if (j >= 0 && send(i, actions[j], down)) e.preventDefault();
      });
    });
  for (const b of document.querySelectorAll("[data-press]")) {
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      const [id, k] = b.dataset.press.split(":");
      touches.set(e.pointerId, b);
      send(+id, k, true);
      b.classList.add("held");
    };
    b.onlostpointercapture =
      b.onpointercancel =
      b.onpointerup =
        (e) => {
          if (!touches.delete(e.pointerId) || [...touches.values()].includes(b))
            return;
          const [id, k] = b.dataset.press.split(":");
          send(+id, k, false);
          b.classList.remove("held");
        };
    b.oncontextmenu = (e) => e.preventDefault();
  }
}

function bindStick(stick, send) {
  const id = Number(stick.dataset.stick),
    thumb = stick.firstElementChild;
  let pointer = null,
    dir = null,
    up = false;
  function update(e) {
    if (e.pointerId !== pointer) return;
    const b = stick.getBoundingClientRect(),
      r = b.width / 2;
    const x = (e.clientX - b.left) / r - 1,
      y = (e.clientY - b.top) / r - 1;
    const reach = (r * 0.52) / Math.max(1, Math.hypot(x, y));
    thumb.style.transform =
      "translate(" + x * reach + "px," + y * reach + "px)";
    const next =
      Math.abs(x) < (dir ? 0.18 : 0.28) ? null : x < 0 ? "left" : "right";
    if (next !== dir) {
      if (dir) send(id, dir, false);
      if (next) send(id, next, true);
      dir = next;
    }
    if (!up && y < -0.45) {
      up = true;
      send(id, "jump", true);
      send(id, "jump", false);
    }
    if (y > -0.22) up = false;
  }
  function release(e) {
    if (pointer === null || (e && pointer !== e.pointerId)) return;
    if (dir) send(id, dir, false);
    pointer = dir = null;
    up = false;
    thumb.style.transform = "";
    stick.classList.remove("held");
  }
  stick.onpointerdown = (e) => {
    if (pointer !== null) return;
    e.preventDefault();
    pointer = e.pointerId;
    stick.setPointerCapture(pointer);
    stick.classList.add("held");
    update(e);
  };
  stick.onpointermove = update;
  stick.onpointercancel =
    stick.onlostpointercapture =
    stick.onpointerup =
      release;
  stick.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener("blur", () => release());
  stick.resetStick = () => release();
}
