// Keyboard and mouse state. Held keys are a Set; one-shot presses queue
// up for the game loop to consume. Mouse clicks carry canvas coordinates
// (the canvas is scaled to the window, the game world is 1280x720).
import { W, H } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = [];
  const clicks = [];
  const mouse = { x: W / 2, y: H / 2 };

  const toWorld = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const clearKeys = () => { held.clear(); pressed.length = 0; };

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) pressed.push(k);
    held.add(k);
  });
  addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
  addEventListener('blur', clearKeys);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearKeys();
  });
  canvas.addEventListener('mousemove', (e) => Object.assign(mouse, toWorld(e)));
  canvas.addEventListener('mousedown', (e) => clicks.push(toWorld(e)));

  return {
    held, mouse,
    axis() {
      let x = 0, y = 0;
      if (held.has('a') || held.has('arrowleft')) x -= 1;
      if (held.has('d') || held.has('arrowright')) x += 1;
      if (held.has('w') || held.has('arrowup')) y -= 1;
      if (held.has('s') || held.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, moving: x !== 0 || y !== 0 };
    },
    sneaking: () => held.has('shift'),
    takePressed() { return pressed.splice(0, pressed.length); },
    takeClicks() { return clicks.splice(0, clicks.length); },
  };
}
