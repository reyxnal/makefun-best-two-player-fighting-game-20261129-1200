// combat.js — Kilnclash fighting rules: movement, attacks, blocking with
// chip damage, counter-hits, unique specials, projectiles, hitstop,
// screen shake and knockouts.

import { MOVES, resolveMove, movePhase, moveTotalTicks, effectiveReach, effectiveDamage, COUNTER_MULTIPLIER, COUNTER_BONUS_STUN, METER_MAX, SUPER_MULTIPLIER, METER_PER_DAMAGE_DEALT, METER_PER_DAMAGE_TAKEN, METER_PER_BLOCKED_HIT, GUARD_MAX, GUARD_CRUSH_STUN, GUARD_REGEN_PER_TICK, guardDamageFor } from './moves.js';
import { fighterBodyBox } from './fighters.js';
import { STAGE } from './stage.js';
import { spawnHitSparks, spawnBlockSparks, spawnImpactRing, spawnTrail } from './particles.js';
import { playSwing, playHit, playBlock, playShoot, playDash, playKo } from './audio.js';

const GRAVITY = 0.85;
const JUMP_VELOCITY = -16.5;

export function createWorld() {
  return {
    projectiles: [],
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    roundOver: false,
    winnerSide: -1,
    lastHit: null,
    counter: null,
    callout: null,
    combo: null,
    slowmoT: 0
  };
}

export function startMove(fighter, moveId) {
  fighter.state = 'attack';
  fighter.stateT = 0;
  fighter.moveId = moveId;
  fighter.moveT = 0;
  fighter.hasHit = false;
  fighter.blocking = false;
  // A full meter is spent the moment the unique special starts.
  fighter.superActive = moveId === 'unique' && fighter.meter >= METER_MAX;
  if (fighter.superActive) fighter.meter = 0;
  playSwing();
}

export function gainMeter(fighter, amount) {
  fighter.meter = Math.min(METER_MAX, fighter.meter + amount);
}

export function updateFighter(fighter, opponent, input, world, particles) {
  if (fighter.hitstop > 0) {
    fighter.hitstop -= 1;
    return;
  }
  fighter.stateT += 1;
  if (fighter.flashT > 0) fighter.flashT -= 1;
  if (fighter.armorFlashT > 0) fighter.armorFlashT -= 1;
  if (fighter.landT > 0) fighter.landT -= 1;
  if (fighter.squashT > 0) fighter.squashT -= 1;
  if (fighter.guardCrushT > 0) fighter.guardCrushT -= 1;
  if (!fighter.blocking && fighter.state !== 'blockstun' && fighter.guard < GUARD_MAX) {
    fighter.guard = Math.min(GUARD_MAX, fighter.guard + GUARD_REGEN_PER_TICK);
  }
  if (fighter.ghostHp > fighter.hp) fighter.ghostHp = Math.max(fighter.hp, fighter.ghostHp - 0.35);
  if (fighter.state === 'ko') {
    fighter.koT += 1;
    applyPhysics(fighter);
    return;
  }

  const busy = fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'blockstun';
  fighter.blocking = !busy && !fighter.airborne && input.block;

  if (fighter.state === 'hit' || fighter.state === 'blockstun') {
    const stun = fighter.state === 'hit' ? fighter.stunTicks : fighter.blockStunTicks;
    if (fighter.stateT >= stun) {
      fighter.state = 'idle';
      fighter.stateT = 0;
    }
  } else if (fighter.state === 'attack') {
    updateAttack(fighter, opponent, world, particles);
  } else {
    updateNeutral(fighter, opponent, input, world);
  }

  applyPhysics(fighter);
  keepInArena(fighter);
  faceOpponent(fighter, opponent);
}

function updateNeutral(fighter, opponent, input, world) {
  const speed = fighter.entry.walkSpeed;
  if (fighter.dashT > 0) {
    fighter.dashT -= 1;
    fighter.vx = fighter.dashDir * 11;
    fighter.state = 'walk';
    return;
  }
  if (!fighter.airborne) {
    if (input.dashLeft || input.dashRight) {
      fighter.dashDir = input.dashLeft ? -1 : 1;
      fighter.dashT = 11;
      playDash();
      return;
    }
    if (input.jump) {
      fighter.vy = JUMP_VELOCITY;
      fighter.airborne = true;
      fighter.vx = (input.right ? speed : 0) - (input.left ? speed : 0);
      return;
    }
  }
  if (input.jab) return startMove(fighter, 'jab');
  if (input.heavy) return startMove(fighter, 'heavy');
  if (input.uppercut) return startMove(fighter, 'uppercut');
  if (input.unique) return startMove(fighter, 'unique');
  if (input.special && !fighter.airborne) return startMove(fighter, 'special');

  if (fighter.airborne) return;
  if (fighter.blocking) {
    fighter.vx = 0;
    fighter.state = 'idle';
    return;
  }
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  fighter.vx = dir * speed;
  if (dir !== 0) {
    fighter.state = 'walk';
    fighter.walkPhase += 0.22;
  } else {
    fighter.state = 'idle';
  }
}

function updateAttack(fighter, opponent, world, particles) {
  const move = resolveMove(fighter, fighter.moveId);
  fighter.moveT += 1;
  if (!fighter.airborne) fighter.vx *= 0.6;
  const phase = movePhase(move, fighter.moveT, fighter.entry.recoveryScale);

  if (move.projectile && fighter.moveT === move.startup) {
    world.projectiles.push({
      x: fighter.x + fighter.facing * (fighter.entry.width / 2 + 24),
      y: fighter.y - fighter.entry.height * 0.62,
      vx: fighter.facing * 7.5,
      ownerSide: fighter.side,
      ownerEntry: fighter.entry,
      move
    });
    playShoot();
  }

  updateUniqueMotion(fighter, move, phase, particles);

  if (phase === 'active' && !move.projectile && !fighter.hasHit) {
    if (attackConnects(fighter, opponent, move)) {
      fighter.hasHit = true;
      resolveHit(fighter, opponent, move, world, particles, false);
    }
  }

  if (fighter.moveT >= moveTotalTicks(move, fighter.entry.recoveryScale)) {
    fighter.state = 'idle';
    fighter.stateT = 0;
    fighter.moveId = null;
    fighter.moveT = 0;
    fighter.superActive = false;
  }
}

// The three unique specials move their fighter, not just their hitbox.
function updateUniqueMotion(fighter, move, phase, particles) {
  if (!move.kind) return;
  if (move.kind === 'dash-slash' && phase === 'active') {
    fighter.vx = fighter.facing * 15;
    spawnTrail(particles, fighter.x - fighter.facing * 20, fighter.y - fighter.entry.height * 0.6, '#ffb35c', 26);
  } else if (move.kind === 'charge') {
    if (phase === 'active') {
      fighter.vx = fighter.facing * 10.5;
      spawnTrail(particles, fighter.x - fighter.facing * 34, fighter.y - fighter.entry.height * 0.45, '#99f6e4', 20);
    }
  } else if (move.kind === 'dive') {
    if (fighter.moveT === move.startup && !fighter.airborne) {
      fighter.vy = -14.5;
      fighter.vx = fighter.facing * 9.5;
      fighter.airborne = true;
      playDash();
    }
    if (phase === 'active' && fighter.airborne) {
      // rise first, then commit to the downward strike
      if (fighter.moveT > move.startup + 6) fighter.vy = Math.max(fighter.vy, 7);
      spawnTrail(particles, fighter.x, fighter.y - fighter.entry.height * 0.5, '#f0abfc', 18);
    }
  }
}

export function attackConnects(attacker, defender, move) {
  if (defender.state === 'ko') return false;
  const reach = effectiveReach(move, attacker);
  const box = fighterBodyBox(defender);
  const frontX = attacker.x + attacker.facing * reach;
  const nearX = attacker.x;
  const loX = Math.min(nearX, frontX);
  const hiX = Math.max(nearX, frontX);
  if (box.right < loX || box.left > hiX) return false;
  if (move.heightBand === 'dive') {
    const strikeY = attacker.y - attacker.entry.height * 0.35;
    return box.bottom > strikeY - 120 && box.top < strikeY + 160;
  }
  if (move.heightBand === 'high') {
    const topReach = attacker.y - attacker.entry.height * 1.2;
    return box.bottom > topReach && box.top < attacker.y - attacker.entry.height * 0.3;
  }
  const bandTop = attacker.y - attacker.entry.height * 0.88;
  const bandBottom = attacker.y - attacker.entry.height * 0.3;
  return box.bottom > bandTop && box.top < bandBottom;
}

function isArmored(fighter) {
  if (fighter.state !== 'attack' || !fighter.moveId) return false;
  const move = resolveMove(fighter, fighter.moveId);
  return Boolean(move.armorStartup)
    && movePhase(move, fighter.moveT, fighter.entry.recoveryScale) === 'startup';
}

function isCounterTarget(fighter) {
  if (fighter.state !== 'attack' || !fighter.moveId) return false;
  const move = resolveMove(fighter, fighter.moveId);
  return movePhase(move, fighter.moveT, fighter.entry.recoveryScale) === 'startup';
}

function calloutForHit(attacker, move, counter, fromProjectile) {
  if (move.id === 'unique' && attacker.superActive) {
    return {
      text: `SUPER ${attacker.entry.specialName}!`,
      subText: counter ? 'SUPER COUNTER HIT' : 'SUPER HIT',
      color: '#ffd166'
    };
  }
  if (move.id === 'unique') {
    return {
      text: `${attacker.entry.specialName}!`,
      subText: counter ? 'COUNTER HIT' : 'SPECIAL HIT',
      color: attacker.entry.colors.accent
    };
  }
  if (fromProjectile) {
    return {
      text: `${attacker.entry.projectileName.toUpperCase()}!`,
      subText: counter ? 'COUNTER HIT' : 'PROJECTILE HIT',
      color: attacker.entry.colors.accent
    };
  }
  if (counter) {
    return { text: 'COUNTER!', subText: `${move.label} INTERRUPTS STARTUP`, color: '#f0abfc' };
  }
  return null;
}

function registerCombo(attacker, defender, world, hitX, hitY) {
  const continuing = world.combo && world.combo.side === attacker.side && world.combo.t > 0;
  world.combo = {
    side: attacker.side,
    count: continuing ? world.combo.count + 1 : 1,
    t: 95,
    x: hitX,
    y: hitY,
    defenderSide: defender.side
  };
  attacker.stats.maxCombo = Math.max(attacker.stats.maxCombo, world.combo.count);
  defender.squashT = 7;
}

export function resolveHit(attacker, defender, move, world, particles, fromProjectile) {
  const hitX = defender.x - attacker.facing * defender.entry.width * 0.3;
  const hitY = defender.y - defender.entry.height * 0.62;
  const blocked = defender.blocking && !defender.airborne && defender.facing === -attacker.facing;
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - move.chip);
    attacker.stats.damageDealt += move.chip;
    gainMeter(attacker, METER_PER_BLOCKED_HIT);
    defender.guard -= guardDamageFor(move);
    if (defender.guard <= 0 && defender.hp > 0) {
      // Guard crush: the gauge breaks and the defender is stunned open.
      defender.guard = 55;
      defender.guardCrushT = 40;
      defender.state = 'hit';
      defender.stateT = 0;
      defender.stunTicks = GUARD_CRUSH_STUN;
      defender.flashT = 8;
      defender.vx = attacker.facing * move.knockback;
      spawnHitSparks(particles, hitX, hitY, '#7dd3fc', 30, 1.4);
      spawnImpactRing(particles, hitX, hitY, '#7dd3fc', 100);
      playHit(true);
      world.shake = Math.max(world.shake, 10);
      world.callout = { text: 'GUARD CRUSH!', subText: 'GUARD GAUGE BROKEN', color: '#7dd3fc', side: defender.side, t: 0 };
      world.lastHit = { x: hitX, y: hitY, blocked: false, t: 0, power: 1.1 };
      world.combo = null;
      return;
    }
    defender.state = 'blockstun';
    defender.stateT = 0;
    defender.blockStunTicks = move.blockstun;
    defender.vx = attacker.facing * move.knockback * 0.7;
    spawnBlockSparks(particles, hitX, hitY);
    playBlock();
    world.combo = null;
    defender.squashT = 5;
    world.lastHit = { x: hitX, y: hitY, blocked: true, t: 0, power: 0.6 };
    if (defender.hp <= 0) knockOut(attacker, defender, world);
    return;
  }

  if (isArmored(defender)) {
    const grazed = Math.max(1, Math.round(effectiveDamage(move, attacker) * 0.35));
    defender.hp = Math.max(0, defender.hp - grazed);
    attacker.stats.damageDealt += grazed;
    gainMeter(defender, grazed * METER_PER_DAMAGE_TAKEN);
    defender.armorFlashT = 8;
    spawnHitSparks(particles, hitX, hitY, '#fef08a', 14, 0.8);
    spawnImpactRing(particles, hitX, hitY, '#fef08a', 70);
    playBlock();
    world.combo = null;
    world.callout = { text: 'KILN ARMOR!', subText: 'CHARGE HOLDS', color: '#fef08a', side: defender.side, t: 0 };
    world.lastHit = { x: hitX, y: hitY, blocked: true, t: 0, power: 0.7 };
    if (defender.hp <= 0) knockOut(attacker, defender, world);
    return;
  }

  const counter = isCounterTarget(defender);
  const isSuper = attacker.superActive && move.id === 'unique';
  let damage = effectiveDamage(move, attacker);
  if (counter) damage = Math.round(damage * COUNTER_MULTIPLIER);
  if (isSuper) damage = Math.round(damage * SUPER_MULTIPLIER);
  defender.hp = Math.max(0, defender.hp - damage);
  attacker.stats.damageDealt += damage;
  if (counter) attacker.stats.counters += 1;
  gainMeter(attacker, damage * METER_PER_DAMAGE_DEALT);
  gainMeter(defender, damage * METER_PER_DAMAGE_TAKEN);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.stunTicks = move.hitstun + (counter ? COUNTER_BONUS_STUN : 0);
  defender.flashT = 6;
  defender.moveId = null;
  defender.moveT = 0;
  defender.vx = attacker.facing * move.knockback * (counter ? 1.3 : 1);
  if (move.launches) {
    defender.vy = -11;
    defender.airborne = true;
  }
  const big = move.id === 'heavy' || move.id === 'uppercut' || move.id === 'unique' || counter;
  attacker.hitstop = big ? 9 : 4;
  defender.hitstop = big ? 9 : 4;
  world.shake = isSuper ? 17 : counter ? 14 : big ? 11 : 5;
  spawnHitSparks(particles, hitX, hitY, counter ? '#f0abfc' : '#ffd166', isSuper ? 52 : big ? 34 : 16, isSuper ? 2.1 : big ? 1.6 : 1.0);
  spawnImpactRing(particles, hitX, hitY, counter ? '#f0abfc' : '#ffd166', isSuper ? 150 : big ? 110 : 70);
  playHit(big);
  world.lastHit = { x: hitX, y: hitY, blocked: false, t: 0, power: big ? 1.35 : 0.85, counter };
  registerCombo(attacker, defender, world, hitX, hitY);
  const callout = calloutForHit(attacker, move, counter, fromProjectile);
  if (callout) world.callout = { ...callout, side: attacker.side, t: 0 };
  if (counter) world.counter = { x: hitX, y: hitY - 70, t: 0 };
  if (defender.hp <= 0) knockOut(attacker, defender, world);
}

function knockOut(attacker, defender, world) {
  defender.state = 'ko';
  defender.koT = 0;
  defender.vx = attacker.facing * 9;
  defender.vy = -8;
  defender.airborne = true;
  world.roundOver = true;
  world.winnerSide = attacker.side;
  world.slowmoT = 26;
  world.shake = Math.max(world.shake, 13);
  playKo();
}

export function updateProjectiles(world, fighters, particles) {
  for (const projectile of world.projectiles) {
    projectile.x += projectile.vx;
    const defender = fighters[1 - projectile.ownerSide];
    const attacker = fighters[projectile.ownerSide];
    const box = fighterBodyBox(defender);
    if (projectile.x > box.left && projectile.x < box.right && projectile.y > box.top && projectile.y < box.bottom) {
      resolveHit(attacker, defender, projectile.move, world, particles, true);
      projectile.dead = true;
    }
    if (projectile.x < -40 || projectile.x > STAGE.width + 40) projectile.dead = true;
  }
  const live = world.projectiles.filter((p) => !p.dead);
  if (live.length === 2 && Math.abs(live[0].x - live[1].x) < 30) {
    spawnHitSparks(particles, (live[0].x + live[1].x) / 2, live[0].y, '#f0abfc', 20, 1.1);
    spawnImpactRing(particles, (live[0].x + live[1].x) / 2, live[0].y, '#f0abfc', 80);
    world.projectiles = [];
    return;
  }
  world.projectiles = live;
}

function applyPhysics(fighter) {
  fighter.x += fighter.vx;
  if (fighter.airborne || fighter.y < STAGE.groundY) {
    fighter.vy += GRAVITY;
    fighter.y += fighter.vy;
    if (fighter.y >= STAGE.groundY) {
      fighter.y = STAGE.groundY;
      fighter.vy = 0;
      fighter.airborne = false;
      fighter.landT = 9;
      fighter.squashT = Math.max(fighter.squashT, 7);
      if (fighter.state === 'hit') {
        fighter.state = 'idle';
        fighter.stateT = 0;
      }
    }
  }
  if (!fighter.airborne && fighter.state !== 'hit' && fighter.state !== 'blockstun') {
    fighter.vx *= 0.8;
  }
}

function keepInArena(fighter) {
  fighter.x = Math.max(STAGE.leftBound, Math.min(STAGE.rightBound, fighter.x));
}

export function separateFighters(a, b) {
  const minDist = (a.entry.width + b.entry.width) / 2 + 6;
  const dx = b.x - a.x;
  if (Math.abs(dx) < minDist && Math.abs(a.y - b.y) < 120) {
    const push = (minDist - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    keepInArena(a);
    keepInArena(b);
  }
}

function faceOpponent(fighter, opponent) {
  if (fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'ko') return;
  fighter.facing = opponent.x >= fighter.x ? 1 : -1;
}

export function updateShake(world) {
  if (world.shake > 0) {
    world.shakeX = (Math.random() - 0.5) * world.shake;
    world.shakeY = (Math.random() - 0.5) * world.shake * 0.6;
    world.shake *= 0.82;
    if (world.shake < 0.4) {
      world.shake = 0;
      world.shakeX = 0;
      world.shakeY = 0;
    }
  }
  if (world.lastHit) world.lastHit.t += 1;
  if (world.counter) {
    world.counter.t += 1;
    if (world.counter.t > 55) world.counter = null;
  }
  if (world.callout) {
    world.callout.t += 1;
    if (world.callout.t > 82) world.callout = null;
  }
  if (world.combo) {
    world.combo.t -= 1;
    if (world.combo.t <= 0) world.combo = null;
  }
  if (world.slowmoT > 0) world.slowmoT -= 1;
}

export { MOVES };
