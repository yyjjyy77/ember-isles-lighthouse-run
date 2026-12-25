// Keyboard + mouse. WASD / arrows move, click sets a walk target,
// E interact, F mount/dismount the buggy, Space dash, P pause, M mute.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_INTERACT = 4;
export const ACTION_MOUNT = 8;
export const ACTION_DASH = 16;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let clickTarget = null; // {x, y} in screen pixels, converted by the caller

  function keyDown(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ' || k === 'Enter') actions |= ACTION_CONFIRM;
    if (k === 'p' || k === 'Escape') actions |= ACTION_PAUSE;
    if (k === 'e') actions |= ACTION_INTERACT;
    if (k === 'f') actions |= ACTION_MOUNT;
    if (k === ' ') actions |= ACTION_DASH;
  }
  function keyUp(e) {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  }
  function mouseDown(e) {
    const r = canvas.getBoundingClientRect();
    clickTarget = { x: e.clientX - r.left, y: e.clientY - r.top };
    actions |= ACTION_CONFIRM;
  }
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousedown', mouseDown);

  function direction() {
    let x = 0; let y = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }
  function takeActions() { const a = actions; actions = 0; return a; }
  function takeClick() { const c = clickTarget; clickTarget = null; return c; }
  function isMutedToggle() { return keys.has('m'); }
  return { direction, takeActions, takeClick, isMutedToggle };
}
