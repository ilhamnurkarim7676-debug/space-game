// input.js — keyboard and mouse state, in canvas pixels and world pixels.
export function createInput(canvas, camera) {
  const input = {
    keys: new Set(),
    pressed: new Set(), // edge-triggered: codes pressed since the last frame
    mouse: { x: 0, y: 0, down: false },
    mouseMoved: false,
    mouseMovedAt: 0,
    worldMouseX: 0,
    worldMouseY: 0,
    clicked: null, // {x, y} of the last click, consumed by the game loop
  };

  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    input.keys.add(e.code);
    input.pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouse.down = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouseMoved = true;
    input.mouseMovedAt = Date.now();
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toCanvas(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.clicked = { x: p.x, y: p.y };
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Project the mouse into world coordinates each frame (camera moves).
  input.updateWorldMouse = () => {
    input.worldMouseX = camera.x + input.mouse.x - canvas.width / 2;
    input.worldMouseY = camera.y + input.mouse.y - canvas.height / 2;
  };
  return input;
}
