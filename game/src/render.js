// render.js — draws Kilnclash fighters as large articulated figures with
// bold outlines, two-tone shading and unmistakable silhouettes: KIRA's
// flowing scarf and ribbon skirt, BORU's plated shell and shield, SABLE's
// wide-brim hat, feather and long coat. Attacks leave coloured arc trails.

import { resolveMove, movePhase, effectiveReach } from './moves.js';
import { drawImpactBurst } from './particles.js';

const OUTLINE = '#160a20';

export function drawFighterShadow(ctx, fighter, groundY) {
  const heightAbove = Math.max(0, groundY - fighter.y);
  const scale = Math.max(0.42, 1 - heightAbove / 430);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, groundY + 13, fighter.entry.width * 1.12 * scale, 15 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 183, 92, 0.16)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, groundY + 10, fighter.entry.width * 0.72 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Coloured swoosh that traces each attack's arc while it is active.
export function drawReachArc(ctx, fighter) {
  if (fighter.state !== 'attack' || !fighter.moveId) return;
  const move = resolveMove(fighter, fighter.moveId);
  if (move.projectile) return;
  const phase = movePhase(move, fighter.moveT, fighter.entry.recoveryScale);
  if (phase !== 'active') return;
  const reach = effectiveReach(move, fighter);
  const h = fighter.entry.height;
  const progress = Math.min(1, (fighter.moveT - move.startup) / Math.max(1, move.active));
  const c = fighter.entry.colors;
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing, 1);
  ctx.globalAlpha = 0.85 - progress * 0.35;
  if (move.heightBand === 'high') {
    swoosh(ctx, reach * 0.55, -h * 0.72, reach * 0.62, -2.2, -0.4, c.accent);
  } else if (move.kind === 'dive') {
    swoosh(ctx, reach * 0.5, -h * 0.5, reach * 0.66, -0.5, 1.1, c.accent);
  } else if (move.kind === 'charge') {
    swoosh(ctx, reach * 0.62, -h * 0.58, reach * 0.5, -1.0, 1.0, c.accent);
  } else {
    const sweep = move.id === 'heavy' || move.kind === 'dash-slash' ? 1.15 : 0.6;
    swoosh(ctx, reach * 0.52, -h * 0.62, reach * 0.58, -sweep, sweep * (0.4 + progress), c.accent);
  }
  ctx.restore();
}

function swoosh(ctx, cx, cy, radius, a0, a1, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, a0, a1);
  ctx.arc(cx, cy, radius * 0.55, a1, a0, true);
  ctx.closePath();
  ctx.globalAlpha *= 0.55;
  ctx.fill();
  ctx.globalAlpha /= 0.55;
  ctx.strokeStyle = '#fff7ed';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, a0, a1);
  ctx.stroke();
}

function limb(ctx, x1, y1, x2, y2, x3, y3, width, color) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = width + 7;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

function fist(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function outlinedPoly(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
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
  ctx.scale(fighter.facing * pose.scaleX, pose.scaleY);
  if (pose.tilt) ctx.rotate(pose.tilt);
  ctx.translate(pose.lean, pose.bob);

  if (entry.archetype === 'tortoise') drawShell(ctx, w, h, dark, c.accent, flash);
  if (entry.archetype === 'heron') drawCoat(ctx, w, h, cloth, time, pose);
  if (entry.archetype === 'dancer') drawScarf(ctx, w, h, c.accent, time, pose);
  if (entry.archetype === 'heron') drawHeronStaff(ctx, fighter, pose, w, h, c, dark);
  if (entry.archetype === 'dancer') drawRibbonFan(ctx, pose.backHand, w, h, c, pose.fanOpen, -1);

  // back limbs
  limb(ctx, 0, -h * 0.48, pose.backKnee.x, pose.backKnee.y, pose.backFoot.x, pose.backFoot.y, w * 0.34, cloth);
  limb(ctx, 0, -h * 0.76, pose.backElbow.x, pose.backElbow.y, pose.backHand.x, pose.backHand.y, w * 0.26, dark);
  drawShoe(ctx, pose.backFoot, w, dark, true);

  drawTorso(ctx, entry, w, h, main, dark, cloth, c.accent, time, pose);

  // front limbs
  limb(ctx, 0, -h * 0.48, pose.frontKnee.x, pose.frontKnee.y, pose.frontFoot.x, pose.frontFoot.y, w * 0.36, dark);
  drawShoe(ctx, pose.frontFoot, w, dark, false);
  if (entry.archetype === 'dancer') drawRibbonSkirt(ctx, w, h, c.accent, time, pose);
  limb(ctx, 0, -h * 0.76, pose.frontElbow.x, pose.frontElbow.y, pose.frontHand.x, pose.frontHand.y, w * 0.28, main);
  const fistR = entry.archetype === 'tortoise' ? w * 0.16 : w * 0.15;
  fist(ctx, pose.backHand.x, pose.backHand.y, fistR, c.skin);
  if (entry.archetype === 'dancer') drawRibbonFan(ctx, pose.frontHand, w, h, c, pose.fanOpen, 1);
  if (entry.archetype === 'tortoise') drawShield(ctx, pose.frontHand, w, h, main, c.accent);
  else fist(ctx, pose.frontHand.x, pose.frontHand.y, fistR, c.skin);

  drawHead(ctx, fighter, entry, pose, h, c, dark, flash);

  if (fighter.armorFlashT > 0) {
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.95)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -h * 0.6, h * 0.42, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (fighter.blocking || fighter.state === 'blockstun') {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.95)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w * 0.36, -h * 0.62, h * 0.32, -1.2, 1.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.3)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(w * 0.36, -h * 0.62, h * 0.32, -1.2, 1.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShoe(ctx, foot, w, color, back) {
  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  const x = back ? foot.x - w * 0.3 : foot.x - 3;
  ctx.beginPath();
  ctx.rect(x, foot.y - 9, w * 0.36, 10);
  ctx.fill();
  ctx.stroke();
}

function drawTorso(ctx, entry, w, h, main, dark, cloth, accent, time, pose) {
  const torsoW = entry.archetype === 'tortoise' ? w * 1.04 : entry.archetype === 'heron' ? w * 0.8 : w * 0.9;
  // two-tone torso: lit front panel over shaded back panel
  outlinedPoly(ctx, [
    [-torsoW / 2, -h * 0.46], [torsoW / 2, -h * 0.46],
    [torsoW * 0.44, -h * 0.84], [-torsoW * 0.44, -h * 0.84]
  ], dark);
  outlinedPoly(ctx, [
    [-torsoW * 0.06, -h * 0.46], [torsoW / 2, -h * 0.46],
    [torsoW * 0.44, -h * 0.84], [torsoW * 0.02, -h * 0.84]
  ], main);
  // belt and chest emblem
  ctx.fillStyle = accent;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(-torsoW / 2, -h * 0.53, torsoW, h * 0.05);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(torsoW * 0.18, -h * 0.71, h * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (entry.archetype === 'tortoise') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.3, -h * 0.62);
    ctx.lineTo(torsoW * 0.36, -h * 0.62);
    ctx.moveTo(-torsoW * 0.28, -h * 0.76);
    ctx.lineTo(torsoW * 0.34, -h * 0.76);
    ctx.stroke();
  }
  // hip cloth
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.rect(-w * 0.36, -h * 0.56, w * 0.72, h * 0.09);
  ctx.fill();
}

function drawHead(ctx, fighter, entry, pose, h, c, dark, flash) {
  const skin = flash ? '#ffffff' : c.skin;
  ctx.fillStyle = skin;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(pose.head.x, pose.head.y, h * 0.104, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const attacking = fighter.state === 'attack';
  const hurt = fighter.state === 'hit' || fighter.state === 'ko';
  const blocking = fighter.blocking || fighter.state === 'blockstun';
  // Two visible eyes and state-driven brows make the face read at
  // screenshot scale: attack narrows and angles down, hurt squeezes shut.
  ctx.fillStyle = '#1d1226';
  ctx.strokeStyle = '#1d1226';
  ctx.lineCap = 'round';
  if (hurt) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pose.head.x + h * 0.028, pose.head.y - h * 0.018);
    ctx.lineTo(pose.head.x + h * 0.062, pose.head.y + h * 0.006);
    ctx.moveTo(pose.head.x + h * 0.062, pose.head.y - h * 0.018);
    ctx.lineTo(pose.head.x + h * 0.028, pose.head.y + h * 0.006);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(pose.head.x + h * 0.052, pose.head.y - h * 0.006, attacking ? h * 0.013 : h * 0.017, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pose.head.x + h * 0.018, pose.head.y - h * 0.004, h * 0.01, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = attacking || blocking ? 5 : 3.5;
  ctx.beginPath();
  if (attacking) {
    ctx.moveTo(pose.head.x + h * 0.012, pose.head.y - h * 0.052);
    ctx.lineTo(pose.head.x + h * 0.082, pose.head.y - h * 0.026);
  } else if (hurt) {
    ctx.moveTo(pose.head.x + h * 0.012, pose.head.y - h * 0.034);
    ctx.lineTo(pose.head.x + h * 0.082, pose.head.y - h * 0.055);
  } else {
    ctx.moveTo(pose.head.x + h * 0.012, pose.head.y - h * 0.045);
    ctx.lineTo(pose.head.x + h * 0.08, pose.head.y - h * 0.038);
  }
  ctx.stroke();
  // mouth: gritted on attack, open on hurt, firm line otherwise
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (hurt) {
    ctx.arc(pose.head.x + h * 0.048, pose.head.y + h * 0.045, h * 0.018, 0, Math.PI * 2);
  } else if (attacking) {
    ctx.moveTo(pose.head.x + h * 0.026, pose.head.y + h * 0.048);
    ctx.lineTo(pose.head.x + h * 0.074, pose.head.y + h * 0.042);
    ctx.moveTo(pose.head.x + h * 0.04, pose.head.y + h * 0.041);
    ctx.lineTo(pose.head.x + h * 0.04, pose.head.y + h * 0.052);
    ctx.moveTo(pose.head.x + h * 0.058, pose.head.y + h * 0.04);
    ctx.lineTo(pose.head.x + h * 0.058, pose.head.y + h * 0.05);
  } else {
    ctx.moveTo(pose.head.x + h * 0.03, pose.head.y + h * 0.047);
    ctx.lineTo(pose.head.x + h * 0.068, pose.head.y + h * 0.044);
  }
  ctx.stroke();
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pose.head.x - h * 0.035, pose.head.y + h * 0.035);
  ctx.lineTo(pose.head.x - h * 0.005, pose.head.y + h * 0.052);
  ctx.stroke();
  if (entry.archetype === 'dancer') {
    // swept hair with a bun and ribbon at the back
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(pose.head.x, pose.head.y, h * 0.1, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pose.head.x - h * 0.075, pose.head.y - h * 0.07, h * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = c.hair;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(pose.head.x - h * 0.045, pose.head.y - h * 0.085);
    ctx.quadraticCurveTo(pose.head.x - h * 0.11, pose.head.y - h * 0.02, pose.head.x - h * 0.085, pose.head.y + h * 0.055);
    ctx.moveTo(pose.head.x + h * 0.025, pose.head.y - h * 0.095);
    ctx.quadraticCurveTo(pose.head.x - h * 0.025, pose.head.y - h * 0.055, pose.head.x - h * 0.018, pose.head.y - h * 0.005);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pose.head.x - h * 0.1, pose.head.y - h * 0.105);
    ctx.lineTo(pose.head.x - h * 0.025, pose.head.y - h * 0.065);
    ctx.stroke();
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(pose.head.x - h * 0.07, pose.head.y - h * 0.1);
    ctx.lineTo(pose.head.x - h * 0.16, pose.head.y - h * 0.04);
    ctx.lineTo(pose.head.x - h * 0.08, pose.head.y - h * 0.035);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (entry.archetype === 'tortoise') {
    // knotted headband above the brow, tails at the back
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.rect(pose.head.x - h * 0.1, pose.head.y - h * 0.088, h * 0.2, h * 0.036);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.arc(pose.head.x - h * 0.088, pose.head.y - h * 0.07, h * 0.022, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(pose.head.x - h * 0.09, pose.head.y - h * 0.07);
    ctx.lineTo(pose.head.x - h * 0.17, pose.head.y + h * 0.03);
    ctx.lineTo(pose.head.x - h * 0.07, pose.head.y + h * 0.01);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(pose.head.x - h * 0.095, pose.head.y - h * 0.055);
    ctx.lineTo(pose.head.x - h * 0.19, pose.head.y + h * 0.055);
    ctx.lineTo(pose.head.x - h * 0.085, pose.head.y + h * 0.035);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // wide-brim hat with a long feather
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(pose.head.x, pose.head.y - h * 0.055, h * 0.19, h * 0.032, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(pose.head.x - h * 0.07, pose.head.y - h * 0.145, h * 0.14, h * 0.095);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.rect(pose.head.x - h * 0.07, pose.head.y - h * 0.082, h * 0.14, h * 0.024);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pose.head.x - h * 0.16, pose.head.y - h * 0.045);
    ctx.lineTo(pose.head.x + h * 0.16, pose.head.y - h * 0.06);
    ctx.stroke();
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(pose.head.x + h * 0.05, pose.head.y - h * 0.13);
    ctx.quadraticCurveTo(pose.head.x + h * 0.17, pose.head.y - h * 0.2, pose.head.x + h * 0.21, pose.head.y - h * 0.24);
    ctx.quadraticCurveTo(pose.head.x + h * 0.09, pose.head.y - h * 0.17, pose.head.x + h * 0.05, pose.head.y - h * 0.13);
    ctx.fill();
    ctx.stroke();
  }
}

function drawRibbonFan(ctx, hand, w, h, c, open, side) {
  const spread = 0.45 + open * 0.75;
  const radius = h * (0.13 + open * 0.075);
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(side > 0 ? -0.25 : 2.65);
  for (let i = -2; i <= 2; i++) {
    const angle = i * spread * 0.38;
    ctx.fillStyle = i % 2 === 0 ? c.accent : c.main;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle - 0.16) * radius, Math.sin(angle - 0.16) * radius);
    ctx.quadraticCurveTo(Math.cos(angle) * radius * 1.08, Math.sin(angle) * radius * 1.08, Math.cos(angle + 0.16) * radius, Math.sin(angle + 0.16) * radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(6, w * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHeronStaff(ctx, fighter, pose, w, h, c, dark) {
  const front = pose.frontHand;
  const back = pose.backHand;
  const dx = front.x - back.x;
  const dy = front.y - back.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const tail = { x: back.x - ux * h * 0.34, y: back.y - uy * h * 0.34 };
  const tip = { x: front.x + ux * h * 0.38, y: front.y + uy * h * 0.38 };
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, h * 0.045, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = c.accent;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(tip.x + h * 0.09, tip.y - h * 0.08, tip.x + h * 0.13, tip.y - h * 0.13);
  ctx.quadraticCurveTo(tip.x + h * 0.045, tip.y - h * 0.045, tip.x, tip.y);
  ctx.fill();
  ctx.stroke();
  if (fighter.state === 'attack' && fighter.moveId === 'unique') {
    ctx.strokeStyle = 'rgba(240, 171, 252, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(front.x, front.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
  }
}

function drawShell(ctx, w, h, dark, accent, flash) {
  ctx.fillStyle = dark;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(-w * 0.3, -h * 0.6, w * 0.52, h * 0.3, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = flash ? '#d1d5db' : accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(-w * 0.3, -h * 0.6, w * 0.36, h * 0.2, 0.1, 0, Math.PI * 2);
  ctx.stroke();
  // layered shell plates, like overlapping kiln-door scales
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i % 2 === 0 ? dark : flash ? '#e5e7eb' : '#0b5f59';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(-w * 0.31, -h * (0.76 - i * 0.15), w * (0.38 - i * 0.025), h * 0.085, 0.06, Math.PI * 0.08, Math.PI * 0.92);
    ctx.lineTo(-w * 0.31, -h * (0.76 - i * 0.15));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = flash ? '#d1d5db' : accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -h * 0.88);
  ctx.lineTo(-w * 0.3, -h * 0.34);
  ctx.moveTo(-w * 0.68, -h * 0.6);
  ctx.lineTo(w * 0.08, -h * 0.6);
  ctx.stroke();
  // kiln-door rivets
  ctx.fillStyle = accent;
  for (const [rx, ry] of [[-0.62, -0.78], [-0.02, -0.78], [-0.62, -0.42], [-0.02, -0.42]]) {
    ctx.beginPath();
    ctx.arc(w * rx, h * ry, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShield(ctx, hand, w, h, main, accent) {
  const sw = w * 0.74;
  const sh = h * 0.47;
  outlinedPoly(ctx, [
    [hand.x - sw * 0.24, hand.y - sh / 2],
    [hand.x + sw * 0.62, hand.y - sh * 0.44],
    [hand.x + sw * 0.62, hand.y + sh * 0.32],
    [hand.x + sw * 0.18, hand.y + sh / 2],
    [hand.x - sw * 0.24, hand.y + sh * 0.32]
  ], main);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hand.x - sw * 0.12, hand.y - sh * 0.38);
  ctx.lineTo(hand.x + sw * 0.52, hand.y - sh * 0.32);
  ctx.lineTo(hand.x + sw * 0.52, hand.y + sh * 0.24);
  ctx.lineTo(hand.x + sw * 0.16, hand.y + sh * 0.38);
  ctx.lineTo(hand.x - sw * 0.12, hand.y + sh * 0.24);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hand.x + sw * 0.19, hand.y - sh * 0.42);
  ctx.lineTo(hand.x + sw * 0.19, hand.y + sh * 0.42);
  ctx.moveTo(hand.x - sw * 0.16, hand.y - sh * 0.08);
  ctx.lineTo(hand.x + sw * 0.56, hand.y - sh * 0.08);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hand.x + sw * 0.19, hand.y - sh * 0.05, h * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (const [rx, ry] of [[-0.08, -0.36], [0.5, -0.34], [-0.08, 0.27], [0.5, 0.24]]) {
    ctx.beginPath();
    ctx.arc(hand.x + sw * rx, hand.y + sh * ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCoat(ctx, w, h, cloth, time, pose) {
  const sway = Math.sin(time * 0.07) * 7 + pose.lean * 0.6;
  outlinedPoly(ctx, [
    [-w * 0.24, -h * 0.52],
    [-w * 0.95 + sway, -h * 0.06],
    [-w * 0.55 + sway, -h * 0.1],
    [-w * 0.05, -h * 0.32]
  ], cloth);
  outlinedPoly(ctx, [
    [-w * 0.1, -h * 0.52],
    [-w * 0.5 + sway * 0.6, -h * 0.02],
    [-w * 0.18, -h * 0.28]
  ], cloth);
}

function drawScarf(ctx, w, h, accent, time, pose) {
  const wave = Math.sin(time * 0.13) * 9;
  const wave2 = Math.sin(time * 0.13 + 1.4) * 12;
  ctx.fillStyle = accent;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  // two tapered ribbons streaming behind the dancer
  ctx.beginPath();
  ctx.moveTo(-2, -h * 0.84);
  ctx.quadraticCurveTo(-w * 0.85, -h * 0.86 + wave, -w * 1.55, -h * 0.74 + wave2 + pose.scarfLift);
  ctx.quadraticCurveTo(-w * 1.35, -h * 0.66 + wave2 + pose.scarfLift, -w * 1.5, -h * 0.62 + wave2 + pose.scarfLift);
  ctx.quadraticCurveTo(-w * 0.8, -h * 0.74 + wave, -2, -h * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2, -h * 0.78);
  ctx.quadraticCurveTo(-w * 0.65, -h * 0.72 + wave2, -w * 1.2, -h * 0.54 + wave + pose.scarfLift * 0.7);
  ctx.quadraticCurveTo(-w * 1.05, -h * 0.47 + wave + pose.scarfLift * 0.7, -w * 1.14, -h * 0.44 + wave + pose.scarfLift * 0.7);
  ctx.quadraticCurveTo(-w * 0.55, -h * 0.63 + wave2, -2, -h * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawRibbonSkirt(ctx, w, h, accent, time, pose) {
  const flutter = Math.sin(time * 0.18) * 5;
  for (let i = 0; i < 4; i++) {
    const x = -w * 0.3 + i * w * 0.2;
    const len = h * (0.14 + (i % 2) * 0.035);
    outlinedPoly(ctx, [
      [x, -h * 0.5],
      [x + w * 0.16, -h * 0.5],
      [x + w * 0.1 + flutter * (i % 2 ? 1 : -0.6), -h * 0.5 + len]
    ], accent);
  }
}

function computePose(fighter, time) {
  const h = fighter.entry.height;
  const w = fighter.entry.width;
  const armReach = fighter.entry.archetype === 'heron' ? 1.28 : 1.0;
  const pose = {
    bob: Math.sin(time * 0.09 + fighter.side * 2) * 3.5,
    lean: 0,
    tilt: 0,
    scaleX: 1,
    scaleY: 1,
    fanOpen: 0.25,
    scarfLift: 0,
    head: { x: 5, y: -h * 0.905 },
    frontElbow: { x: w * 0.44, y: -h * 0.66 },
    frontHand: { x: w * 0.66 * armReach, y: -h * 0.6 },
    backElbow: { x: -w * 0.32, y: -h * 0.64 },
    backHand: { x: w * 0.14, y: -h * 0.78 },
    frontKnee: { x: w * 0.32, y: -h * 0.26 },
    frontFoot: { x: w * 0.46, y: -2 },
    backKnee: { x: -w * 0.32, y: -h * 0.26 },
    backFoot: { x: -w * 0.48, y: -2 }
  };

  if (fighter.state === 'walk') {
    const swing = Math.sin(fighter.walkPhase) * w * 0.36;
    pose.frontFoot.x = w * 0.32 + swing;
    pose.backFoot.x = -w * 0.32 - swing;
    pose.frontKnee.x = w * 0.28 + swing * 0.5;
    pose.backKnee.x = -w * 0.28 - swing * 0.5;
    pose.bob = Math.abs(Math.sin(fighter.walkPhase)) * -4;
    pose.lean = 3;
  }

  if (fighter.airborne) {
    pose.frontFoot = { x: w * 0.36, y: -h * 0.16 };
    pose.backFoot = { x: -w * 0.22, y: -h * 0.24 };
    pose.frontKnee = { x: w * 0.46, y: -h * 0.33 };
    pose.backKnee = { x: -w * 0.36, y: -h * 0.35 };
    pose.bob = 0;
  }

  if (fighter.blocking || fighter.state === 'blockstun') {
    pose.frontHand = { x: w * 0.42, y: -h * 0.66 };
    pose.backHand = { x: w * 0.36, y: -h * 0.56 };
    pose.frontElbow = { x: w * 0.26, y: -h * 0.6 };
    pose.backElbow = { x: w * 0.12, y: -h * 0.62 };
    pose.lean = -4;
  }

  if (fighter.state === 'hit') {
    pose.lean = -17;
    pose.tilt = -0.06;
    pose.scaleY = Math.min(pose.scaleY, 0.95);
    pose.scaleX = Math.max(pose.scaleX, 1.05);
    pose.head.x = -11;
    pose.frontHand = { x: w * 0.08, y: -h * 0.48 };
    pose.backHand = { x: -w * 0.62, y: -h * 0.74 };
    pose.bob = 4;
  }

  if (fighter.landT > 0 || fighter.squashT > 0) {
    const squash = Math.max(fighter.landT / 9, fighter.squashT / 7);
    pose.scaleY = 1 - 0.13 * squash;
    pose.scaleX = 1 + 0.09 * squash;
    pose.bob += 3 * squash;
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
  const move = resolveMove(fighter, fighter.moveId);
  const phase = movePhase(move, fighter.moveT, fighter.entry.recoveryScale);
  const reach = effectiveReach(move, fighter);
  if (phase === 'active') {
    pose.scaleX = Math.max(pose.scaleX, 1.035);
    pose.scaleY = Math.min(pose.scaleY, 0.985);
  }
  if (move.kind === 'dash-slash') pose.fanOpen = phase === 'active' ? 1 : phase === 'startup' ? 0.62 : 0.42;
  else if (move.id === 'heavy') pose.fanOpen = phase === 'active' ? 0.72 : 0.35;
  else pose.fanOpen = 0.3;
  if (move.id === 'jab') {
    if (phase === 'startup') {
      pose.frontHand = { x: w * 0.32, y: -h * 0.66 };
    } else if (phase === 'active') {
      pose.frontHand = { x: Math.min(reach * 0.88, w * 2.5) * armReach, y: -h * 0.62 };
      pose.frontElbow = { x: pose.frontHand.x * 0.55, y: -h * 0.65 };
      pose.lean = 7;
      pose.scarfLift = -16;
    } else {
      pose.frontHand = { x: w * 0.72, y: -h * 0.6 };
    }
  } else if (move.id === 'heavy') {
    if (phase === 'startup') {
      pose.frontHand = { x: -w * 0.42, y: -h * 0.94 };
      pose.backHand = { x: -w * 0.52, y: -h * 0.86 };
      pose.lean = -7;
    } else if (phase === 'active') {
      pose.frontHand = { x: Math.min(reach * 0.92, w * 2.9) * armReach, y: -h * 0.58 };
      pose.backHand = { x: pose.frontHand.x * 0.72, y: -h * 0.5 };
      pose.frontElbow = { x: pose.frontHand.x * 0.5, y: -h * 0.71 };
      pose.backElbow = { x: pose.frontHand.x * 0.3, y: -h * 0.63 };
      pose.lean = 13;
      pose.scarfLift = -24;
    } else {
      pose.frontHand = { x: w * 0.95, y: -h * 0.44 };
      pose.backHand = { x: w * 0.42, y: -h * 0.4 };
      pose.lean = 8;
    }
  } else if (move.id === 'uppercut') {
    if (phase === 'startup') {
      pose.bob = 12;
      pose.frontHand = { x: w * 0.2, y: -h * 0.44 };
    } else if (phase === 'active') {
      pose.bob = -9;
      pose.frontHand = { x: w * 0.58 * armReach, y: -h * 1.1 };
      pose.frontElbow = { x: w * 0.42, y: -h * 0.87 };
      pose.lean = 5;
    } else {
      pose.frontHand = { x: w * 0.52, y: -h * 0.8 };
    }
  } else if (move.id === 'special') {
    pose.frontHand = { x: w * 0.76 * armReach, y: -h * 0.62 };
    pose.backHand = { x: w * 0.64 * armReach, y: -h * 0.56 };
    pose.lean = 6;
  } else if (move.kind === 'dash-slash') {
    if (phase === 'startup') {
      pose.lean = -8;
      pose.frontHand = { x: -w * 0.3, y: -h * 0.8 };
      pose.scarfLift = 8;
    } else if (phase === 'active') {
      pose.lean = 20;
      pose.tilt = 0.1;
      pose.frontHand = { x: Math.min(reach * 0.95, w * 2.8), y: -h * 0.6 };
      pose.frontElbow = { x: pose.frontHand.x * 0.5, y: -h * 0.7 };
      pose.backHand = { x: -w * 0.5, y: -h * 0.55 };
      pose.frontFoot = { x: w * 0.2, y: -h * 0.1 };
      pose.backFoot = { x: -w * 0.75, y: -h * 0.14 };
      pose.scarfLift = -34;
    } else {
      pose.lean = 10;
      pose.frontHand = { x: w * 0.9, y: -h * 0.5 };
    }
  } else if (move.kind === 'charge') {
    if (phase === 'startup') {
      pose.lean = -6;
      pose.bob = 8;
      pose.frontHand = { x: w * 0.5, y: -h * 0.6 };
    } else if (phase === 'active') {
      pose.lean = 16;
      pose.frontHand = { x: w * 0.95, y: -h * 0.58 };
      pose.frontElbow = { x: w * 0.55, y: -h * 0.62 };
      pose.backHand = { x: -w * 0.45, y: -h * 0.6 };
      pose.frontFoot = { x: w * 0.5, y: -2 };
      pose.backFoot = { x: -w * 0.6, y: -h * 0.06 };
    } else {
      pose.lean = 6;
      pose.frontHand = { x: w * 0.7, y: -h * 0.55 };
    }
  } else if (move.kind === 'dive') {
    if (phase === 'startup') {
      pose.bob = 10;
      pose.frontHand = { x: w * 0.3, y: -h * 0.5 };
    } else if (phase === 'active') {
      pose.tilt = 0.5;
      pose.frontHand = { x: w * 0.8 * armReach, y: -h * 0.42 };
      pose.backHand = { x: -w * 0.3, y: -h * 0.75 };
      pose.frontFoot = { x: -w * 0.15, y: -h * 0.3 };
      pose.backFoot = { x: -w * 0.55, y: -h * 0.38 };
      pose.frontKnee = { x: -w * 0.05, y: -h * 0.42 };
      pose.backKnee = { x: -w * 0.4, y: -h * 0.48 };
    } else {
      pose.tilt = 0.15;
      pose.frontHand = { x: w * 0.5, y: -h * 0.6 };
    }
  }
}

export function drawProjectile(ctx, projectile, time) {
  const c = projectile.ownerEntry.colors;
  ctx.save();
  ctx.translate(projectile.x, projectile.y);
  ctx.fillStyle = 'rgba(255, 170, 60, 0.3)';
  ctx.beginPath();
  ctx.arc(0, 0, 48 + Math.sin(time * 0.4) * 5, 0, Math.PI * 2);
  ctx.fill();
  drawImpactBurst(ctx, 0, 0, 34, c.accent);
  ctx.fillStyle = c.main;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7ed';
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
