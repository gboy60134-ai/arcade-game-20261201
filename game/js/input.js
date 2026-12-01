/* EMBERFALL input — keyboard + mouse, same-frame response.
   The skiff's position is set directly from input each frame: no input lag,
   no acceleration ramp on the mouse. Dash is edge-triggered (SPACE / click). */
'use strict';

/* One shared input state. main.js reads it once per frame; the player applies
   it the same frame it was pressed. */
const EmberInput = (function () {
  const keys = new Set();
  let mouseX = null;        // last pointer x in logical canvas coordinates
  let dashQueued = false;   // consumed by the player once per press
  let anyGesture = false;   // first gesture unlocks audio

  const canvas = () => document.getElementById('game');

  function toLogicalX(clientX) {
    const rect = canvas().getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * EMBERFALL_CONFIG.WIDTH;
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') {
      dashQueued = true;
      e.preventDefault(); // keep the page from scrolling on Space
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') e.preventDefault();
    anyGesture = true;
    EmberAudio.unlock();
  }

  function onKeyUp(e) { keys.delete(e.code); }

  function onPointerMove(e) {
    mouseX = toLogicalX(e.clientX);
    anyGesture = true;
  }

  function onPointerDown(e) {
    mouseX = toLogicalX(e.clientX);
    dashQueued = true;
    anyGesture = true;
    EmberAudio.unlock();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('blur', () => keys.clear());

  return {
    get left() { return keys.has('ArrowLeft') || keys.has('KeyA'); },
    get right() { return keys.has('ArrowRight') || keys.has('KeyD'); },
    get mouseX() { return mouseX; },
    get hadGesture() { return anyGesture; },

    /* True once per dash press/click; the player consumes it. */
    consumeDash() {
      const d = dashQueued;
      dashQueued = false;
      return d;
    },

    /* Single-press helpers for menus: true once per physical press. */
    pressed(code) {
      if (!keys.has(code)) return false;
      keys.delete(code);
      return true;
    },

    clear() {
      keys.clear();
      mouseX = null;
      dashQueued = false;
    },
  };
})();
