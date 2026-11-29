// moves.js — Ember Clash move data: distinct reach, startup and recovery.
// Reach is in pixels from the fighter's centre; recovery is in 60fps ticks.

export const MOVES = {
  jab: {
    id: 'jab',
    label: 'JAB',
    startup: 5,
    active: 4,
    recovery: 9,
    reach: 86,
    heightBand: 'mid',
    damage: 4,
    hitstun: 12,
    blockstun: 8,
    knockback: 3,
    chip: 0
  },
  heavy: {
    id: 'heavy',
    label: 'HEAVY',
    startup: 13,
    active: 5,
    recovery: 21,
    reach: 134,
    heightBand: 'mid',
    damage: 11,
    hitstun: 20,
    blockstun: 14,
    knockback: 8,
    chip: 1
  },
  uppercut: {
    id: 'uppercut',
    label: 'RISE',
    startup: 9,
    active: 5,
    recovery: 24,
    reach: 66,
    heightBand: 'high',
    damage: 9,
    hitstun: 22,
    blockstun: 12,
    knockback: 5,
    chip: 1,
    launches: true
  },
  special: {
    id: 'special',
    label: 'BOLT',
    startup: 16,
    active: 1,
    recovery: 26,
    reach: 999,
    heightBand: 'mid',
    damage: 8,
    hitstun: 16,
    blockstun: 12,
    knockback: 6,
    chip: 1,
    projectile: true
  }
};

export const MOVE_ORDER = ['jab', 'heavy', 'uppercut', 'special'];

export function moveTotalTicks(move, recoveryScale) {
  return move.startup + move.active + Math.round(move.recovery * recoveryScale);
}

export function movePhase(move, moveT, recoveryScale) {
  if (moveT < move.startup) return 'startup';
  if (moveT < move.startup + move.active) return 'active';
  if (moveT < moveTotalTicks(move, recoveryScale)) return 'recovery';
  return 'done';
}

export function effectiveReach(move, fighter) {
  if (move.projectile) return move.reach;
  return Math.round(move.reach * fighter.entry.reachScale);
}

export function effectiveDamage(move, fighter) {
  return Math.max(1, Math.round(move.damage * fighter.entry.damageScale));
}

export function reachBarFraction(move, fighter) {
  if (move.projectile) return 1;
  return Math.min(1, effectiveReach(move, fighter) / 160);
}
