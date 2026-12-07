// Keyboard and mouse state. The game reads this module only; no module
// writes into it except the listeners registered here, so input stays
// testable from the screenshot presets.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    moveX: 0,
    moveY: 0,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    switchPressed: false,
    demoPressed: false,
    restartPressed: false,
    startPressed: false,
    mutePressed: false,
    click: null,
    clickWorld: null,
    mouseWorld: { x: 0, y: 0 },
    consumeClick() {
      const c = input.click;
      input.click = null;
      return c;
    },
  };

  const codeOf = (event) => event.code;
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(codeOf(event));
    if (event.code === 'KeyX' || event.code === 'KeyJ') input.passPressed = true;
    if (event.code === 'Space' || event.code === 'KeyK') input.shootPressed = true;
    if (event.code === 'Tab' || event.code === 'KeyQ') { input.switchPressed = true; event.preventDefault(); }
    if (event.code === 'KeyD') input.demoPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'Enter') input.startPressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => keys.delete(codeOf(event)));
  window.addEventListener('blur', () => keys.clear());

  function refreshMove() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    input.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    input.moveY = (down ? 1 : 0) - (up ? 1 : 0);
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  function toWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    input.mouseWorld = toWorld(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toWorld(event.clientX, event.clientY);
    input.mouseWorld = p;
    input.click = { x: p.x, y: p.y, button: event.button };
  });

  input.refresh = refreshMove;
  return input;
}
