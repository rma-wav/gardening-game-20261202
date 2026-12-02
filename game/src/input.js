// Keyboard and pointer input. Held keys move the cursor; one-shot presses
// (act, buy, sell, sleep, pause) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
// Mouse clicks land on the buttons and beds the renderer drew, via its
// clickRegions(); a click on a bed moves the cursor there and uses the tool.
import { CROP_ORDER, GRID, TOOL_ORDER } from './config.js';
import { clickRegions } from './render.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BUY = 4;
export const ACTION_SELL = 8;
export const ACTION_SLEEP = 16;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas, world) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let moveCooldown = 0;

  function clickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 800);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 800 * scale) / 2;
    const x = (clientX - rect.left - ox) / scale;
    const y = (clientY - rect.top - oy) / scale;
    for (const region of clickRegions()) {
      const r = region.rect;
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        const a = region.action;
        if (a.kind === 'tool') world.state.tool = a.tool;
        else if (a.kind === 'seed') world.state.seedType = a.type;
        else if (a.kind === 'sell') actions |= ACTION_SELL;
        else if (a.kind === 'sleep') actions |= ACTION_SLEEP;
        else if (a.kind === 'plot') {
          world.state.cursor.col = a.col;
          world.state.cursor.row = a.row;
          actions |= ACTION_CONFIRM;
        }
        return;
      }
    }
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) actions |= ACTION_BUY;
    } else if (event.code === 'KeyJ') {
      if (!event.repeat) actions |= ACTION_SELL;
    } else if (event.code === 'KeyN') {
      if (!event.repeat) actions |= ACTION_SLEEP;
    } else if (event.code === 'KeyQ' && !event.repeat) {
      const i = CROP_ORDER.indexOf(world.state.seedType);
      world.state.seedType = CROP_ORDER[(i + 1) % CROP_ORDER.length];
    } else if (event.code.startsWith('Digit')) {
      const n = Number(event.code.slice(5));
      if (n >= 1 && n <= TOOL_ORDER.length) world.state.tool = TOOL_ORDER[n - 1];
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  canvas.addEventListener('pointerdown', (event) => clickAt(event.clientX, event.clientY));

  return {
    /** Move the cursor one bed per held-key step, with a short repeat delay. */
    moveStep(dt) {
      moveCooldown -= dt;
      if (moveCooldown > 0) return;
      const dCol = (right ? 1 : 0) - (left ? 1 : 0);
      const dRow = (down ? 1 : 0) - (up ? 1 : 0);
      if (dCol === 0 && dRow === 0) return;
      world.moveCursor(dCol, dRow);
      moveCooldown = 0.16;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
