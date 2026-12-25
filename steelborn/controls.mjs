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
  const sources = new Map();
  const pointers = new Map();
  const sticks = [];
  function set(source, id, action, down) {
    const key = id + ":" + action;
    if (down) {
      if (sources.has(source)) return false;
      const alreadyHeld = [...sources.values()].some(value => value.key === key);
      if (!alreadyHeld && !send(id, action, true)) return false;
      sources.set(source, {key, id, action});
      return true;
    }
    const previous = sources.get(source);
    if (!previous) return false;
    sources.delete(source);
    if (![...sources.values()].some(value => value.key === previous.key)) {
      return send(previous.id, previous.action, false);
    }
    return true;
  }
  function releasePointer(id) {
    const release = pointers.get(id);
    if (!release) return;
    pointers.delete(id);
    release();
  }
  function reset() {
    for (const id of [...pointers.keys()]) releasePointer(id);
    for (const [source, value] of [...sources]) set(source, value.id, value.action, false);
    for (const stick of sticks) stick.resetStick();
    document.querySelectorAll("[data-press].held").forEach(button => button.classList.remove("held"));
  }
  window.addEventListener("keydown", event => {
    if (event.code === "Escape" && !event.repeat && !document.querySelector("dialog").open) {
      event.preventDefault();
      pause();
      return;
    }
    if (event.metaKey || event.altKey || event.ctrlKey || event.target?.matches?.("input, select, textarea")) return;
    keys.forEach((list, id) => {
      let index = list.indexOf(event.code);
      if (index < 0 && id === 1) index = alt.indexOf(event.code);
      if (index < 0 && id === 0 && event.code === "Space") index = 2;
      if (index < 0 || !event.code) return;
      if (!event.repeat) set("key:" + event.code, id, actions[index], true);
      if (sources.has("key:" + event.code)) event.preventDefault();
    });
  });
  window.addEventListener("keyup", event => {
    const source = "key:" + event.code;
    const value = sources.get(source);
    if (value && set(source, value.id, value.action, false)) event.preventDefault();
  });
  function capture(element, event, release) {
    event.preventDefault();
    pointers.set(event.pointerId, release);
    try { element.setPointerCapture(event.pointerId); } catch {}

  }
  for (const button of document.querySelectorAll("[data-press]")) {
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0 || pointers.has(event.pointerId)) return;
      const [id, action] = button.dataset.press.split(":");
      const source = "pointer:" + event.pointerId;
      capture(button, event, () => {
        set(source, +id, action, false);
        if (![...pointers.values()].some(release => release.button === button)) button.classList.remove("held");
      });
      pointers.get(event.pointerId).button = button;
      set(source, +id, action, true);
      button.classList.add("held");
    });
    button.addEventListener("lostpointercapture", event => releasePointer(event.pointerId));
    button.addEventListener("contextmenu", event => event.preventDefault());
  }
  for (const stick of document.querySelectorAll(".stick")) {
    const id = Number(stick.dataset.stick);
    const thumb = stick.firstElementChild;
    let pointer = null, direction = null, up = false;
    function update(event) {
      if (event.pointerId !== pointer) return;
      const bounds = stick.getBoundingClientRect(), radius = bounds.width / 2;
      if (!radius) return;
      const x = (event.clientX - bounds.left) / radius - 1;
      const y = (event.clientY - bounds.top) / radius - 1;
      const reach = radius * 0.52 / Math.max(1, Math.hypot(x, y));
      thumb.style.transform = "translate(" + x * reach + "px," + y * reach + "px)";
      const next = Math.abs(x) < (direction ? 0.18 : 0.28) ? null : x < 0 ? "left" : "right";
      if (next !== direction) {
        if (direction) set("stick:" + id, id, direction, false);
        if (next) set("stick:" + id, id, next, true);
        direction = next;
      }
      if (!up && y < -0.45) {
        up = true;
        set("jump:" + id, id, "jump", true);
        set("jump:" + id, id, "jump", false);
      }
      if (y > -0.22) up = false;
    }
    function release() {
      if (direction) set("stick:" + id, id, direction, false);
      pointer = direction = null;
      up = false;
      thumb.style.transform = "";
      stick.classList.remove("held");
    }
    stick.resetStick = release;
    sticks.push(stick);
    stick.addEventListener("pointerdown", event => {
      if (pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      capture(stick, event, release);
      stick.classList.add("held");
      update(event);
    });
    stick.addEventListener("pointermove", update);
    stick.addEventListener("lostpointercapture", event => releasePointer(event.pointerId));
    stick.addEventListener("contextmenu", event => event.preventDefault());
  }
  for (const type of ["pointerup", "pointercancel"]) {
    window.addEventListener(type, event => releasePointer(event.pointerId), true);
  }
  window.addEventListener("blur", reset);
  window.addEventListener("pagehide", reset);
  window.addEventListener("orientationchange", reset);
  document.addEventListener("visibilitychange", () => { if (document.hidden) reset(); });
  return reset;
}
