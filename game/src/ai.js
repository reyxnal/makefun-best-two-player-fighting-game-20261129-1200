// ai.js — the CPU duelist: reads distance, punishes whiffs, blocks
// on reaction sometimes, anti-airs jump-ins and fires its unique
// special when the range suits it.

import { IDLE_INPUT } from './input.js';
import { resolveMove, movePhase } from './moves.js';

export function createCpuBrain() {
  return { thinkT: 0, plan: 'approach', planT: 0, blockT: 0 };
}

export function cpuInput(brain, cpu, opponent, world) {
  const input = { ...IDLE_INPUT };
  if (cpu.state === 'ko' || cpu.state === 'hit') return input;
  brain.thinkT -= 1;
  brain.planT -= 1;
  if (brain.blockT > 0) {
    brain.blockT -= 1;
    input.block = true;
    return input;
  }

  const dx = opponent.x - cpu.x;
  const dist = Math.abs(dx);
  const toward = dx > 0 ? 'right' : 'left';
  const away = dx > 0 ? 'left' : 'right';

  const incoming = world.projectiles.find((p) => p.ownerSide !== cpu.side && Math.abs(p.x - cpu.x) < 260);
  if (incoming && Math.random() < 0.6) {
    brain.blockT = 16;
    input.block = true;
    return input;
  }

  if (opponent.airborne && dist < 190 && cpu.state !== 'attack') {
    input.uppercut = true;
    return input;
  }

  if (opponent.state === 'attack' && opponent.moveId) {
    const phase = movePhase(resolveMove(opponent, opponent.moveId), opponent.moveT, opponent.entry.recoveryScale);
    if (phase === 'startup' && dist < 150 && Math.random() < 0.45) {
      // fast jab into their startup scores a counter-hit
      input.jab = true;
      return input;
    }
    if (phase === 'startup' && dist < 220 && Math.random() < 0.5) {
      brain.blockT = 14;
      input.block = true;
      return input;
    }
    if (phase === 'recovery' && dist < 170) {
      input[dist < 105 ? 'jab' : 'heavy'] = true;
      return input;
    }
  }

  if (brain.thinkT <= 0) {
    brain.thinkT = 10 + Math.floor(Math.random() * 14);
    const roll = Math.random();
    // A full super meter begs to be spent: close in and fire the unique.
    if (cpu.meter >= 100 && dist < 460) brain.plan = dist < 230 ? 'unique' : 'approach';
    else if (dist > 420) brain.plan = roll < 0.45 ? 'special' : 'approach';
    else if (dist > 230) brain.plan = roll < 0.45 ? 'approach' : roll < 0.62 ? 'unique' : roll < 0.82 ? 'dash' : 'special';
    else if (dist > 120) brain.plan = roll < 0.4 ? 'heavy' : roll < 0.62 ? 'unique' : roll < 0.85 ? 'approach' : 'retreat';
    else brain.plan = roll < 0.5 ? 'jab' : roll < 0.72 ? 'heavy' : roll < 0.86 ? 'retreat' : 'jump';
    brain.planT = 16;
  }

  switch (brain.plan) {
    case 'approach':
      input[toward] = true;
      break;
    case 'retreat':
      input[away] = true;
      break;
    case 'dash':
      input[toward === 'right' ? 'dashRight' : 'dashLeft'] = true;
      brain.plan = 'approach';
      break;
    case 'jump':
      input.jump = true;
      input[toward] = true;
      brain.plan = 'approach';
      break;
    case 'jab':
      input.jab = true;
      brain.plan = 'approach';
      break;
    case 'heavy':
      input.heavy = true;
      brain.plan = 'approach';
      break;
    case 'unique':
      input.unique = true;
      brain.plan = 'approach';
      break;
    case 'special':
      input.special = true;
      brain.plan = 'approach';
      break;
    default:
      input[toward] = true;
  }
  return input;
}
