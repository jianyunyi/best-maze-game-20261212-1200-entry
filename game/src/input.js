// Turns keyboard and pointer events into frame-sized movement and action intents.
export function createInput(canvas, onGesture) {
  const input = { down: new Set(), pressed: new Set(), mouse: { x: -1, y: -1 }, click: null, cancelPath: false };
  const gameKeys = new Set(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','q','f','e','t','p','escape','r','m','h','enter','shift',' ']);
  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (gameKeys.has(key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(key);
    input.down.add(key);
    input.cancelPath = true;
    onGesture();
  });
  window.addEventListener('keyup', event => input.down.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => { input.down.clear(); input.pressed.clear(); });
  function pointer(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 1280 / rect.width, y: (event.clientY - rect.top) * 720 / rect.height };
  }
  canvas.addEventListener('pointermove', event => { input.mouse = pointer(event); });
  canvas.addEventListener('pointerleave', () => { input.mouse = { x: -1, y: -1 }; });
  canvas.addEventListener('pointerdown', event => {
    input.click = pointer(event);
    input.mouse = input.click;
    onGesture();
    canvas.focus();
  });
  return input;
}

export function clearFrameInput(input) {
  input.pressed.clear();
  input.click = null;
  input.cancelPath = false;
}
