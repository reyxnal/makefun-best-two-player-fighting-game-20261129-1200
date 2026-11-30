// moves.js — Kilnclash move data: distinct reach, startup and recovery,
// a projectile for every fighter, and one unique special per fighter.
// Reach is in pixels from the fighter's centre; recovery is in 60fps ticks.

export const MOVES = {
  jab: {
    id: 'jab',
    label: 'JAB',
    startup: 5,
    active: 4,
    recovery: 9,
    reach: 92,
    heightBand: 'mid',
    damage: 4,
    hitstun: 12,
    blockstun: 8,
    knockback: 3,
    chip: 1
  },
  heavy: {
    id: 'heavy',
    label: 'HEAVY',
    startup: 13,
    active: 5,
    recovery: 21,
    reach: 142,
    heightBand: 'mid',
    damage: 11,
    hitstun: 20,
    blockstun: 14,
    knockback: 8,
    chip: 2
  },
  uppercut: {
    id: 'uppercut',
    label: 'RISE',
    startup: 9,
    active: 5,
    recovery: 24,
    reach: 72,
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
    chip: 2,
    projectile: true
  }
};

// Unique specials, one per fighter. `kind` drives the motion in combat.js:
// dash-slash lunges forward, charge rams with startup armour, dive leaps
// and strikes on the way down.
export const SPECIALS = {
  kira: {
    id: 'unique',
    kind: 'dash-slash',
    label: 'DASH-SLASH',
    startup: 6,
    active: 9,
    recovery: 17,
    reach: 132,
    heightBand: 'mid',
    damage: 10,
    hitstun: 18,
    blockstun: 12,
    knockback: 7,
    chip: 2
  },
  boru: {
    id: 'unique',
    kind: 'charge',
    label: 'CHARGE',
    startup: 12,
    active: 11,
    recovery: 24,
    reach: 104,
    heightBand: 'mid',
    damage: 13,
    hitstun: 22,
    blockstun: 15,
    knockback: 11,
    chip: 3,
    armorStartup: true
  },
  sable: {
    id: 'unique',
    kind: 'dive',
    label: 'CRANE DIVE',
    startup: 8,
    active: 16,
    recovery: 16,
    reach: 118,
    heightBand: 'dive',
    damage: 10,
    hitstun: 19,
    blockstun: 12,
    knockback: 6,
    chip: 2
  }
};

export const MOVE_ORDER = ['jab', 'heavy', 'uppercut', 'special', 'unique'];

// Landing a hit while the defender is still in startup is a counter-hit:
// it deals half again as much damage and extra hitstun.
export const COUNTER_MULTIPLIER = 1.5;
export const COUNTER_BONUS_STUN = 6;

// Super meter: fills as a fighter deals and takes damage. A full meter
// turns the next unique special into a SUPER dealing 40% more damage.
export const METER_MAX = 100;
export const SUPER_MULTIPLIER = 1.4;
export const METER_PER_DAMAGE_DEALT = 1.15;
export const METER_PER_DAMAGE_TAKEN = 0.7;
export const METER_PER_BLOCKED_HIT = 4;

// Guard gauge: blocking drains it; an empty gauge guard-crushes the
// defender into a brief stun. It refills slowly while not blocking.
export const GUARD_MAX = 100;
export const GUARD_CRUSH_STUN = 46;
export const GUARD_REGEN_PER_TICK = 0.07;

export function guardDamageFor(move) {
  return Math.round(move.damage * 2.1 + move.chip * 3);
}

// Frame data as printed on the select cards: startup/active/recovery.
export function frameDataText(move, recoveryScale = 1) {
  return `${move.startup}/${move.active}/${Math.round(move.recovery * recoveryScale)}`;
}

export function resolveMove(fighter, moveId) {
  if (moveId === 'unique') return SPECIALS[fighter.entry.id];
  return MOVES[moveId];
}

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
  return Math.min(1, effectiveReach(move, fighter) / 170);
}

// Progress inside the current phase, for the HUD frame strip.
export function phaseProgress(move, moveT, recoveryScale) {
  const phase = movePhase(move, moveT, recoveryScale);
  if (phase === 'startup') return { phase, frac: moveT / move.startup };
  if (phase === 'active') return { phase, frac: (moveT - move.startup) / move.active };
  if (phase === 'recovery') {
    const rec = Math.round(move.recovery * recoveryScale);
    return { phase, frac: (moveT - move.startup - move.active) / Math.max(1, rec) };
  }
  return { phase, frac: 1 };
}
