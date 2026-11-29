// input.js — keyboard state for two players on one keyboard, with
// double-tap dash detection and edge-triggered attack presses.

const held = new Set();
const pressed = new Set();
// double-tap history is kept per player so one player's taps never
// trigger the other player's dash
const tapHistory = [
  { left: [], right: [] },
  { left: [], right: [] }
];

export const PLAYER_KEYS = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', uppercut: 'KeyR', special: 'KeyH', unique: 'KeyE' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', heavy: 'Period', uppercut: 'Slash', special: 'ShiftRight', unique: 'Semicolon' }
];

export function installInput(target) {
  target.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    recordTap(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space' || event.code === 'Tab') event.preventDefault();
  });
  target.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  target.addEventListener('blur', () => {
    held.clear();
  });
}

function recordTap(code) {
  const now = performance.now();
  PLAYER_KEYS.forEach((keys, side) => {
    if (code === keys.left) tapHistory[side].left.push(now);
    if (code === keys.right) tapHistory[side].right.push(now);
    tapHistory[side].left = tapHistory[side].left.filter((t) => now - t < 400);
    tapHistory[side].right = tapHistory[side].right.filter((t) => now - t < 400);
  });
}

export function isHeld(code) {
  return held.has(code);
}

export function wasPressed(code) {
  return pressed.has(code);
}

export function clearPressed() {
  pressed.clear();
}

export function readPlayerInput(side) {
  const keys = PLAYER_KEYS[side];
  const taps = tapHistory[side];
  const now = performance.now();
  const dashLeft = taps.left.length >= 2 && now - taps.left[taps.left.length - 1] < 120;
  const dashRight = taps.right.length >= 2 && now - taps.right[taps.right.length - 1] < 120;
  return {
    left: isHeld(keys.left),
    right: isHeld(keys.right),
    jump: wasPressed(keys.jump),
    block: isHeld(keys.block),
    jab: wasPressed(keys.jab),
    heavy: wasPressed(keys.heavy),
    uppercut: wasPressed(keys.uppercut),
    special: wasPressed(keys.special),
    unique: wasPressed(keys.unique),
    dashLeft,
    dashRight
  };
}

export function consumeDash(side) {
  tapHistory[side].left = [];
  tapHistory[side].right = [];
}

export const IDLE_INPUT = Object.freeze({
  left: false, right: false, jump: false, block: false,
  jab: false, heavy: false, uppercut: false, special: false, unique: false,
  dashLeft: false, dashRight: false
});
