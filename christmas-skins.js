(() => {
  const owned = globalThis.burgerAdvent.christmasCompleted();
  const key = 'burgerblox:christmas-skins';
  let settings = {};
  try { settings = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  const active = id => owned && settings[id] === true;
  function control(id, name, parent, change) {
    if (!owned || !parent) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.style.cssText = 'width:auto;padding:7px 10px;margin:4px;font:inherit;font-weight:bold';
    function refresh() {
      button.textContent = name + (active(id) ? ' · På' : ' · Av');
      button.setAttribute('aria-pressed', String(active(id)));
    }
    button.onclick = () => {
      settings[id] = !active(id);
      try {
        const previous = JSON.parse(localStorage.getItem(key)) || {};
        localStorage.setItem(key, JSON.stringify({...previous, [id]:settings[id]}));
      } catch {}
      refresh();
      change?.();
    };
    refresh();
    parent.append(button);
  }
  globalThis.burgerChristmasSkins = {active, control};
})();
