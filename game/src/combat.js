// combat.js — Ember Clash fighting rules: movement, attacks, blocking,
// projectiles, hitstop and knockouts.

import { MOVES, movePhase, moveTotalTicks, effectiveReach, effectiveDamage } from './moves.js';
import { fighterBodyBox } from './fighters.js';
import { STAGE } from './stage.js';
import { spawnHitSparks, spawnBlockSparks } from './particles.js';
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
    lastHit: null
  };
}

export function startMove(fighter, moveId) {
  fighter.state = 'attack';
  fighter.stateT = 0;
  fighter.moveId = moveId;
  fighter.moveT = 0;
  fighter.hasHit = false;
  fighter.blocking = false;
  playSwing();
}

export function updateFighter(fighter, opponent, input, world, particles) {
  if (fighter.hitstop > 0) {
    fighter.hitstop -= 1;
    return;
  }
  fighter.stateT += 1;
  if (fighter.flashT > 0) fighter.flashT -= 1;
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
  const move = MOVES[fighter.moveId];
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
  if (move.heightBand === 'high') {
    const topReach = attacker.y - attacker.entry.height * 1.2;
    return box.bottom > topReach && box.top < attacker.y - attacker.entry.height * 0.3;
  }
  const bandTop = attacker.y - attacker.entry.height * 0.88;
  const bandBottom = attacker.y - attacker.entry.height * 0.3;
  return box.bottom > bandTop && box.top < bandBottom;
}

export function resolveHit(attacker, defender, move, world, particles, fromProjectile) {
  const hitX = defender.x - attacker.facing * defender.entry.width * 0.3;
  const hitY = defender.y - defender.entry.height * 0.62;
  const blocked = defender.blocking && !defender.airborne && defender.facing === -attacker.facing;
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - move.chip);
    defender.state = 'blockstun';
    defender.stateT = 0;
    defender.blockStunTicks = move.blockstun;
    defender.vx = attacker.facing * move.knockback * 0.7;
    spawnBlockSparks(particles, hitX, hitY);
    playBlock();
    world.lastHit = { x: hitX, y: hitY, blocked: true, t: 0 };
    return;
  }
  const damage = effectiveDamage(move, attacker);
  defender.hp = Math.max(0, defender.hp - damage);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.stunTicks = move.hitstun;
  defender.flashT = 5;
  defender.vx = attacker.facing * move.knockback;
  if (move.launches) {
    defender.vy = -11;
    defender.airborne = true;
  }
  const heavy = move.id === 'heavy' || move.id === 'uppercut';
  attacker.hitstop = heavy ? 8 : 4;
  defender.hitstop = heavy ? 8 : 4;
  world.shake = heavy ? 9 : 5;
  spawnHitSparks(particles, hitX, hitY, heavy ? '#ffd166' : '#fff7ed', heavy ? 22 : 13, heavy ? 1.3 : 0.9);
  playHit(heavy);
  world.lastHit = { x: hitX, y: hitY, blocked: false, t: 0 };
  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.koT = 0;
    defender.vx = attacker.facing * 9;
    defender.vy = -8;
    defender.airborne = true;
    world.roundOver = true;
    world.winnerSide = attacker.side;
    playKo();
  }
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
    spawnHitSparks(particles, (live[0].x + live[1].x) / 2, live[0].y, '#f0abfc', 16, 1);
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
}
