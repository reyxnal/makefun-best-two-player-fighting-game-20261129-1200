// render.js — draws Ember Clash fighters as articulated figures with
// distinct silhouettes, attack poses, reach arcs and projectiles.

import { MOVES, movePhase, effectiveReach } from './moves.js';
import { drawImpactBurst } from './particles.js';

export function drawFighterShadow(ctx, fighter, groundY) {
  const heightAbove = Math.max(0, groundY - fighter.y);
  const scale = Math.max(0.45, 1 - heightAbove / 420);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, groundY + 12, fighter.entry.width * 0.85 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawReachArc(ctx, fighter) {
  if (fighter.state !== 'attack' || !fighter.moveId) return;
  const move = MOVES[fighter.moveId];
  if (move.projectile) return;
  const phase = movePhase(move, fighter.moveT, fighter.entry.recoveryScale);
  if (phase !== 'active') return;
  const reach = effectiveReach(move, fighter);
  const h = fighter.entry.height;
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing, 1);
  ctx.fillStyle = 'rgba(255, 209, 102, 0.30)';
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
  ctx.lineWidth = 4;
  if (move.heightBand === 'high') {
    ctx.beginPath();
    ctx.rect(6, -h * 1.18, reach, h * 0.78);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.62);
    ctx.lineTo(reach, -h * 0.62 - 34);
    ctx.lineTo(reach, -h * 0.62 + 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function limb(ctx, x1, y1, x2, y2, x3, y3, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

function fist(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawFighter(ctx, fighter, time) {
  const entry = fighter.entry;
  const c = entry.colors;
  const flash = fighter.flashT > 0;
  const main = flash ? '#ffffff' : c.main;
  const dark = flash ? '#e5e7eb' : c.dark;
  const cloth = flash ? '#f3f4f6' : c.cloth;
  const h = entry.height;
  const w = entry.width;
  const pose = computePose(fighter, time);

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  if (fighter.state === 'ko') {
    const fall = Math.min(1, fighter.koT / 18);
    ctx.rotate(-fighter.facing * fall * (Math.PI / 2) * 0.94);
  }
  ctx.scale(fighter.facing, 1);
  ctx.translate(pose.lean, pose.bob);

  if (entry.archetype === 'tortoise') drawShell(ctx, w, h, dark, c.accent);
  if (entry.archetype === 'heron') drawCoatTails(ctx, w, h, cloth, time);
  if (entry.archetype === 'dancer') drawScarf(ctx, w, h, c.accent, time, pose);

  limb(ctx, 0, -h * 0.48, pose.backKnee.x, pose.backKnee.y, pose.backFoot.x, pose.backFoot.y, w * 0.36, cloth);
  limb(ctx, 0, -h * 0.48, pose.frontKnee.x, pose.frontKnee.y, pose.frontFoot.x, pose.frontFoot.y, w * 0.36, dark);
  ctx.fillStyle = c.accent;
  ctx.fillRect(pose.frontFoot.x - 4, pose.frontFoot.y - 7, w * 0.34, 8);
  ctx.fillRect(pose.backFoot.x - w * 0.3, pose.backFoot.y - 7, w * 0.34, 8);

  ctx.fillStyle = cloth;
  ctx.fillRect(-w * 0.34, -h * 0.55, w * 0.68, h * 0.1);
  ctx.fillStyle = main;
  const torsoW = entry.archetype === 'tortoise' ? w * 1.02 : entry.archetype === 'heron' ? w * 0.78 : w * 0.88;
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2, -h * 0.46);
  ctx.lineTo(torsoW / 2, -h * 0.46);
  ctx.lineTo(torsoW * 0.42, -h * 0.82);
  ctx.lineTo(-torsoW * 0.42, -h * 0.82);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.fillRect(-torsoW / 2, -h * 0.52, torsoW, h * 0.045);
  ctx.beginPath();
  ctx.arc(torsoW * 0.16, -h * 0.7, h * 0.035, 0, Math.PI * 2);
  ctx.fill();

  limb(ctx, 0, -h * 0.76, pose.backElbow.x, pose.backElbow.y, pose.backHand.x, pose.backHand.y, w * 0.27, dark);
  limb(ctx, 0, -h * 0.76, pose.frontElbow.x, pose.frontElbow.y, pose.frontHand.x, pose.frontHand.y, w * 0.27, main);
  const fistR = entry.archetype === 'tortoise' ? w * 0.17 : w * 0.13;
  fist(ctx, pose.backHand.x, pose.backHand.y, fistR, c.skin);
  fist(ctx, pose.frontHand.x, pose.frontHand.y, fistR, c.skin);

  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(pose.head.x, pose.head.y, h * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1226';
  ctx.beginPath();
  ctx.arc(pose.head.x + h * 0.045, pose.head.y - h * 0.01, h * 0.014, 0, Math.PI * 2);
  ctx.fill();
  if (entry.archetype === 'dancer') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(pose.head.x - 4, pose.head.y - h * 0.075, h * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  if (entry.archetype === 'tortoise') {
    ctx.fillStyle = c.accent;
    ctx.fillRect(pose.head.x - h * 0.09, pose.head.y - h * 0.05, h * 0.18, h * 0.035);
  }
  if (entry.archetype === 'heron') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(pose.head.x, pose.head.y - h * 0.055, h * 0.16, h * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(pose.head.x - h * 0.06, pose.head.y - h * 0.13, h * 0.12, h * 0.08);
  }

  if (fighter.blocking || fighter.state === 'blockstun') {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(w * 0.32, -h * 0.62, h * 0.3, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.3)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(w * 0.32, -h * 0.62, h * 0.3, -1.15, 1.15);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShell(ctx, w, h, dark, accent) {
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(-w * 0.34, -h * 0.62, w * 0.44, h * 0.25, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(-w * 0.34, -h * 0.62, w * 0.3, h * 0.16, 0.12, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCoatTails(ctx, w, h, cloth, time) {
  const sway = Math.sin(time * 0.07) * 6;
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, -h * 0.5);
  ctx.lineTo(-w * 0.75 + sway, -h * 0.08);
  ctx.lineTo(-w * 0.05, -h * 0.3);
  ctx.closePath();
  ctx.fill();
}

function drawScarf(ctx, w, h, accent, time, pose) {
  const wave = Math.sin(time * 0.12) * 8;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-2, -h * 0.82);
  ctx.quadraticCurveTo(-w * 0.85, -h * 0.8 + wave, -w * 1.45, -h * 0.66 + wave * 1.3 + pose.scarfLift);
  ctx.lineTo(-w * 1.3, -h * 0.58 + wave * 1.3 + pose.scarfLift);
  ctx.quadraticCurveTo(-w * 0.8, -h * 0.7 + wave, -2, -h * 0.74);
  ctx.closePath();
  ctx.fill();
}

function computePose(fighter, time) {
  const h = fighter.entry.height;
  const w = fighter.entry.width;
  const armReach = fighter.entry.archetype === 'heron' ? 1.25 : 1.0;
  const pose = {
    bob: Math.sin(time * 0.09 + fighter.side * 2) * 3,
    lean: 0,
    scarfLift: 0,
    head: { x: 4, y: -h * 0.9 },
    frontElbow: { x: w * 0.42, y: -h * 0.66 },
    frontHand: { x: w * 0.62 * armReach, y: -h * 0.6 },
    backElbow: { x: -w * 0.3, y: -h * 0.64 },
    backHand: { x: w * 0.12, y: -h * 0.78 },
    frontKnee: { x: w * 0.3, y: -h * 0.26 },
    frontFoot: { x: w * 0.42, y: -2 },
    backKnee: { x: -w * 0.3, y: -h * 0.26 },
    backFoot: { x: -w * 0.44, y: -2 }
  };

  if (fighter.state === 'walk') {
    const swing = Math.sin(fighter.walkPhase) * w * 0.34;
    pose.frontFoot.x = w * 0.3 + swing;
    pose.backFoot.x = -w * 0.3 - swing;
    pose.frontKnee.x = w * 0.26 + swing * 0.5;
    pose.backKnee.x = -w * 0.26 - swing * 0.5;
    pose.bob = Math.abs(Math.sin(fighter.walkPhase)) * -4;
  }

  if (fighter.airborne) {
    pose.frontFoot = { x: w * 0.34, y: -h * 0.16 };
    pose.backFoot = { x: -w * 0.2, y: -h * 0.22 };
    pose.frontKnee = { x: w * 0.42, y: -h * 0.32 };
    pose.backKnee = { x: -w * 0.34, y: -h * 0.34 };
    pose.bob = 0;
  }

  if (fighter.blocking || fighter.state === 'blockstun') {
    pose.frontHand = { x: w * 0.4, y: -h * 0.66 };
    pose.backHand = { x: w * 0.34, y: -h * 0.56 };
    pose.frontElbow = { x: w * 0.24, y: -h * 0.6 };
    pose.backElbow = { x: w * 0.1, y: -h * 0.62 };
    pose.lean = -3;
  }

  if (fighter.state === 'hit') {
    pose.lean = -12;
    pose.head.x = -8;
    pose.frontHand = { x: w * 0.1, y: -h * 0.5 };
    pose.backHand = { x: -w * 0.5, y: -h * 0.7 };
    pose.bob = 2;
  }

  if (fighter.state === 'attack' && fighter.moveId) {
    applyAttackPose(fighter, pose, h, w, armReach);
  }

  if (fighter.state === 'ko') {
    pose.frontHand = { x: w * 0.5, y: -h * 0.4 };
    pose.backHand = { x: -w * 0.4, y: -h * 0.5 };
    pose.bob = 0;
  }
  return pose;
}

function applyAttackPose(fighter, pose, h, w, armReach) {
  const move = MOVES[fighter.moveId];
  const phase = movePhase(move, fighter.moveT, fighter.entry.recoveryScale);
  const reach = effectiveReach(move, fighter);
  if (move.id === 'jab') {
    if (phase === 'startup') {
      pose.frontHand = { x: w * 0.3, y: -h * 0.66 };
    } else if (phase === 'active') {
      pose.frontHand = { x: Math.min(reach * 0.85, w * 2.4) * armReach, y: -h * 0.62 };
      pose.frontElbow = { x: pose.frontHand.x * 0.55, y: -h * 0.64 };
      pose.lean = 6;
      pose.scarfLift = -14;
    } else {
      pose.frontHand = { x: w * 0.7, y: -h * 0.6 };
    }
  } else if (move.id === 'heavy') {
    if (phase === 'startup') {
      pose.frontHand = { x: -w * 0.4, y: -h * 0.92 };
      pose.backHand = { x: -w * 0.5, y: -h * 0.84 };
      pose.lean = -6;
    } else if (phase === 'active') {
      pose.frontHand = { x: Math.min(reach * 0.9, w * 2.8) * armReach, y: -h * 0.58 };
      pose.backHand = { x: pose.frontHand.x * 0.7, y: -h * 0.5 };
      pose.frontElbow = { x: pose.frontHand.x * 0.5, y: -h * 0.7 };
      pose.backElbow = { x: pose.frontHand.x * 0.3, y: -h * 0.62 };
      pose.lean = 12;
      pose.scarfLift = -22;
    } else {
      pose.frontHand = { x: w * 0.9, y: -h * 0.44 };
      pose.backHand = { x: w * 0.4, y: -h * 0.4 };
      pose.lean = 7;
    }
  } else if (move.id === 'uppercut') {
    if (phase === 'startup') {
      pose.bob = 10;
      pose.frontHand = { x: w * 0.2, y: -h * 0.44 };
    } else if (phase === 'active') {
      pose.bob = -8;
      pose.frontHand = { x: w * 0.55 * armReach, y: -h * 1.08 };
      pose.frontElbow = { x: w * 0.4, y: -h * 0.86 };
      pose.lean = 4;
    } else {
      pose.frontHand = { x: w * 0.5, y: -h * 0.8 };
    }
  } else if (move.id === 'special') {
    pose.frontHand = { x: w * 0.72 * armReach, y: -h * 0.62 };
    pose.backHand = { x: w * 0.6 * armReach, y: -h * 0.56 };
    pose.lean = 5;
  }
}

export function drawProjectile(ctx, projectile, time) {
  const c = projectile.ownerEntry.colors;
  ctx.save();
  ctx.translate(projectile.x, projectile.y);
  ctx.fillStyle = 'rgba(255, 170, 60, 0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, 42 + Math.sin(time * 0.4) * 5, 0, Math.PI * 2);
  ctx.fill();
  drawImpactBurst(ctx, 0, 0, 30, c.accent);
  ctx.fillStyle = c.main;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7ed';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
