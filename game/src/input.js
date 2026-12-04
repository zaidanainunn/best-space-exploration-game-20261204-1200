// Keyboard and pointer input. Held keys give a thrust vector; one-shot presses
// (confirm, scan, return, cycle) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
// A click on the chart is kept as a chart position for the loop to resolve.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_SCAN = 2;
export const ACTION_RETURN = 4;
export const ACTION_CYCLE_LEFT = 8;
export const ACTION_CYCLE_RIGHT = 16;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const SCAN = new Set(['KeyF']);
const RETURN = new Set(['KeyR']);

export function createInput(canvas) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) {
      left = true;
      // ← also steps the chart selection (the map footer promises it);
      // on the map thrust is ignored, in flight the cycle flag is ignored.
      if (!event.repeat) actions |= ACTION_CYCLE_LEFT;
    } else if (RIGHT.has(event.code)) {
      right = true;
      if (!event.repeat) actions |= ACTION_CYCLE_RIGHT;
    }
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (SCAN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SCAN;
    } else if (RETURN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RETURN;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    click = { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
  });

  return {
    /** The thrust vector, -1..1 on each axis (up is -y, as the screen shows it). */
    thrust() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The chart position of the last click, once, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
