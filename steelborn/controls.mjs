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
