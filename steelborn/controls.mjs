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
  const pads = [null, null];
  function pollPads(playerCount, onOptions) {
    let detected = [];
    let blocked = false;
    if (document.hasFocus() && !document.hidden && navigator.getGamepads) {
      try {
        detected = Array.from(navigator.getGamepads()).filter(pad => pad?.connected);
      } catch (error) {
        if (error.name !== "SecurityError") throw error;
        blocked = true;
      }
    }
    const isDualShock = pad => /dualshock|054c.*(?:05c4|09cc|0ba0)/i.test(pad.id);
    const connected = detected.filter(pad => pad.mapping === "standard" || isDualShock(pad));
    const releasePad = (id, slot) => {
      for (const action of slot.held) set("pad:" + id + ":" + action, id, action, false);
    };
    for (const [id, slot] of pads.entries()) {
      if (slot && !connected.some(pad => pad.index === slot.index)) {
        releasePad(id, slot);
        pads[id] = null;
      }
    }
    for (const pad of connected) {
      if (pads.some(slot => slot?.index === pad.index)) continue;
      const id = pads.indexOf(null);
      if (id < 0) break;
      pads[id] = { index: pad.index, held: new Set(), options: false };
    }
    for (const [id, slot] of pads.entries()) {
      if (!slot) continue;
      const pad = connected.find(pad => pad.index === slot.index);
      // Chromium can expose an unmapped DS4 with Square, Cross, Circle, Triangle
      // as its first four buttons. Normalize those to the standard face layout.
      const raw = pad.mapping !== "standard";
      const face = raw ? [1, 2, 0, 3] : [0, 1, 2, 3];
      const pressed = index => Boolean(pad.buttons[index < 4 ? face[index] : index]?.pressed);
      const x = pad.axes[0] ?? 0;
      const direction = pressed(14) === pressed(15)
        ? x < -(slot.held.has("left") ? 0.2 : 0.32) ? -1
          : x > (slot.held.has("right") ? 0.2 : 0.32) ? 1 : 0
        : pressed(14) ? -1 : 1;
      const down = [
        direction < 0, direction > 0, pressed(0), pressed(1), pressed(4),
        pressed(2), pressed(3), pressed(6), pressed(7), pressed(5),
      ];
      const next = new Set(actions.filter((_, index) => down[index]));
      for (const action of slot.held) {
        if (!next.has(action)) set("pad:" + id + ":" + action, id, action, false);
      }
      if (id < playerCount) {
        for (const action of next) {
          const continuous = action === "left" || action === "right" || action === "guard";
          if (continuous || !slot.held.has(action)) set("pad:" + id + ":" + action, id, action, true);
        }
      }
      slot.held = next;
      if(id===0&&playerCount&&pressed(11)&&!slot.r3){
        send(0,"escape",true);send(0,"escape",false);
      }
      slot.r3=pressed(11);
      const options = pressed(9);
      if (options && !slot.options && id === 0) onOptions();
      slot.options = options;
    }
    if (connected.length) return "Controller detected: " + connected.map(pad => pad.id).join(" / ");
    if (blocked) return "Controller access is blocked here. Open Steelborn directly.";
    if (detected.length) return "Controller detected, but its button layout is unsupported.";
    return "No controller detected. Press a button with the game tab active.";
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
    if(event.code==="KeyE"&&!event.repeat){
      send(0,"escape",true);send(0,"escape",false);return;
    }
    keys.forEach((list, id) => {
      let index = list.indexOf(event.code);
      if (index < 0 && id === 1) index = alt.indexOf(event.code);
      if (index < 0 && id === 0 && event.code === "Space") index = 2;
      if (index < 0 || !event.code) return;
      if (!event.repeat) set("key:" + event.code, 0, actions[index], true);
      if (sources.has("key:" + event.code)) event.preventDefault();
    });
  });
  window.addEventListener("keyup", event => {
    const source = "key:" + event.code;
    const value = sources.get(source);
    if (value && set(source, value.id, value.action, false)) event.preventDefault();
  });
  const surface = document.querySelector("#pads");
  const touchEvents = "ontouchstart" in window;
  const starts = new Map();
  function capture(element, event, release) {
    event.preventDefault();
    pointers.set(event.pointerId, release);
    if (event.nativeTouch) return;
    try { element.setPointerCapture(event.pointerId); } catch {}
  }
  function bindStart(element, start) {
    starts.set(element, start);
    element.addEventListener("pointerdown", event => {
      if (touchEvents && event.pointerType === "touch") return;
      if (event.button !== 0) return;
      releasePointer(event.pointerId);
      start(event);
    });
  }
  function track(event) {
    const release = pointers.get(event.pointerId);
    if (!release) return;
    if (event.buttons === 0) return releasePointer(event.pointerId);
    if (release.button) {
      const r = release.button.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX >= r.right ||
          event.clientY < r.top || event.clientY >= r.bottom)
        releasePointer(event.pointerId);
    } else release.update?.(event);
  }
  window.addEventListener("pointermove", track, true);
  // A touch identifier stays with its finger even if pointer capture disappears.
  if (touchEvents) {
    const idOf = touch => "finger:" + touch.identifier;
    function touches(event) {
      const live = new Set(Array.from(event.touches, idOf));
      for (const id of pointers.keys())
        if (typeof id === "string" && !live.has(id)) releasePointer(id);
      for (const touch of event.changedTouches) {
        const pointerId = idOf(touch);
        const point = {pointerId, button:0, buttons:1, nativeTouch:true,
          clientX:touch.clientX, clientY:touch.clientY, preventDefault(){}};
        if (event.type === "touchstart") {
          releasePointer(pointerId);
          const element = touch.target.closest?.("[data-press],.stick");
          starts.get(element)?.(point);
        } else if (event.type === "touchmove") track(point);
        else releasePointer(pointerId);
      }
      if (event.cancelable && surface.contains(event.target)) event.preventDefault();
    }
    for (const type of ["touchstart","touchmove","touchend","touchcancel"])
      window.addEventListener(type,touches,{capture:true,passive:false});
  }
  for(const type of ["contextmenu","selectstart","dragstart"])
    document.addEventListener(type,event=>{
      if(event.target.closest?.("#pads,button,#stage canvas,#menu img")) event.preventDefault();
    },true);
  for (const button of document.querySelectorAll("[data-press]")) {
    bindStart(button, event => {
      if (event.button !== 0 || pointers.has(event.pointerId)) return;
      const [id, action] = button.dataset.press.split(":");
      const source = "pointer:" + event.pointerId;
      capture(button, event, () => {
        set(source, +id, action, false);
        if (![...pointers.values()].some(release => release.button === button)) button.classList.remove("held");
      });
      pointers.get(event.pointerId).button = button;
      if (!set(source, +id, action, true)) return releasePointer(event.pointerId);
      button.classList.add("held");
    });
    button.addEventListener("lostpointercapture", event => releasePointer(event.pointerId));
    button.addEventListener("contextmenu", event => event.preventDefault());
  }
  for (const stick of document.querySelectorAll(".stick")) {
    const id = Number(stick.dataset.stick);
    const thumb = stick.firstElementChild;
    let pointer = null, direction = null, up = false, jumpingFrom = null;
    function update(event) {
      if (event.pointerId !== pointer) return;
      const bounds = stick.getBoundingClientRect(), radius = bounds.width / 2;
      if (!radius) return;
      const x = (event.clientX - bounds.left) / radius - 1;
      const y = (event.clientY - bounds.top) / radius - 1;
      const reach = radius * 0.52 / Math.max(1, Math.hypot(x, y));
      thumb.style.transform = "translate(" + x * reach + "px," + y * reach + "px)";
      // Keep the run direction when the thumb slides from the side to the top.
      const rising=y < -(direction ? .30 : .43);
      if(rising&&!up)jumpingFrom=direction;
      if(y>-.18)jumpingFrom=null;
      const next = Math.abs(x)<(direction?.18:.28) ? jumpingFrom : x<0?"left":"right";
      if (next !== direction) {
        if (direction) set("stick:" + id, id, direction, false);
        if (next) set("stick:" + id, id, next, true);
        direction = next;
      }
      if (!up && rising) {
        up = true;
        set("jump:" + id, id, "jump", true);
        set("jump:" + id, id, "jump", false);
      }
      if (y > -0.18) up = false;
    }
    function release() {
      if (direction) set("stick:" + id, id, direction, false);
      pointer = direction = jumpingFrom = null;
      up = false;
      thumb.style.transform = "";
      stick.classList.remove("held");
    }
    release.update = update;
    stick.resetStick = release;
    sticks.push(stick);
    bindStart(stick, event => {
      if (pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      capture(stick, event, release);
      stick.classList.add("held");
      update(event);
    });

    stick.addEventListener("lostpointercapture", event => releasePointer(event.pointerId));
    stick.addEventListener("contextmenu", event => event.preventDefault());
  }
  for (const type of ["pointerup", "pointercancel"]) {
    window.addEventListener(type, event => releasePointer(event.pointerId), true);
  }
  window.addEventListener("pageshow", reset);
  document.addEventListener("freeze",reset);
  window.addEventListener("blur", reset);
  window.addEventListener("pagehide", reset);
  window.addEventListener("orientationchange", reset);
  document.addEventListener("visibilitychange", () => { if (document.hidden) reset(); });
  return { reset, pollPads };
}

