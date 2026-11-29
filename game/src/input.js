// input.js — keyboard state for two players on one keyboard, with
// double-tap dash detection and edge-triggered attack presses.

const held = new Set();
const pressed = new Set();
const tapHistory = { left: [], right: [] };

export const PLAYER_KEYS = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', uppercut: 'KeyR', special: 'KeyH' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', heavy: 'Period', uppercut: 'Slash', special: 'ShiftRight' }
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
  for (const keys of PLAYER_KEYS) {
    if (code === keys.left) tapHistory.left.push(now);
    if (code === keys.right) tapHistory.right.push(now);
  }
  tapHistory.left = tapHistory.left.filter((t) => now - t < 400);
  tapHistory.right = tapHistory.right.filter((t) => now - t < 400);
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
  const now = performance.now();
  const dashLeft = tapHistory.left.length >= 2 && now - tapHistory.left[tapHistory.left.length - 1] < 120;
  const dashRight = tapHistory.right.length >= 2 && now - tapHistory.right[tapHistory.right.length - 1] < 120;
  return {
    left: isHeld(keys.left),
    right: isHeld(keys.right),
    jump: wasPressed(keys.jump),
    block: isHeld(keys.block),
    jab: wasPressed(keys.jab),
    heavy: wasPressed(keys.heavy),
    uppercut: wasPressed(keys.uppercut),
    special: wasPressed(keys.special),
    dashLeft,
    dashRight
  };
}

export function consumeDash(side) {
  tapHistory.left = [];
  tapHistory.right = [];
}

export const IDLE_INPUT = Object.freeze({
  left: false, right: false, jump: false, block: false,
  jab: false, heavy: false, uppercut: false, special: false,
  dashLeft: false, dashRight: false
});
