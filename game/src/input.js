// Input — one clear job: mouse + keyboard into game callbacks.
// Hit-testing of plots and buttons lives with the geometry that drew them:
// plots in garden.js, buttons in the ui registry render.js rebuilds each frame.
export function createInput(canvas, handlers) {
  const rect = () => canvas.getBoundingClientRect();
  const toGame = (e) => {
    const r = rect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    handlers.onMove(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => handlers.onMove(-1, -1));
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    handlers.onDown(p.x, p.y, e.button);
  });
  canvas.addEventListener('mouseup', (e) => {
    const p = toGame(e);
    handlers.onUp(p.x, p.y, e.button);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    handlers.onKey(e.key.toLowerCase());
  });
  return { canvas };
}
