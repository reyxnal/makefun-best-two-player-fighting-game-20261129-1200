// hud.js — Kilnclash heads-up display: health bars with damage ghost,
// round pips, timer, stage name, five move range bars per player,
// COUNTER labels, banners and menu screens.

import { MOVES, MOVE_ORDER, resolveMove, reachBarFraction, frameDataText, phaseProgress, METER_MAX, GUARD_MAX } from './moves.js';
import { ROSTER } from './fighters.js';
import { STAGES } from './stage.js';
import { drawFighter } from './render.js';

export const SELECT_LAYOUT = {
  modeCpu: { x: 405, y: 98, w: 230, h: 46 },
  modeVersus: { x: 645, y: 98, w: 230, h: 46 },
  cards: [
    { x: 120, y: 172, w: 320, h: 330 },
    { x: 480, y: 172, w: 320, h: 330 },
    { x: 840, y: 172, w: 320, h: 330 }
  ],
  stageButtons: [
    { x: 452, y: 530, w: 182, h: 62 },
    { x: 646, y: 530, w: 182, h: 62 }
  ]
};

const KEY_LABELS = [
  { jab: 'F', heavy: 'G', uppercut: 'R', special: 'H', unique: 'E' },
  { jab: ',', heavy: '.', uppercut: '/', special: 'RShift', unique: ';' }
];

function outlinedText(ctx, text, x, y, font, fill, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(20, 10, 26, 0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function drawHealthBars(ctx, fighters, timerTicks, stageName, mode = 'versus', round = 1) {
  drawOneHealthBar(ctx, fighters[0], 36, 30, 500, false, 'P1');
  drawOneHealthBar(ctx, fighters[1], 744, 30, 500, true, mode === 'cpu' ? 'CPU' : 'P2');
  ctx.fillStyle = '#1d1226';
  ctx.fillRect(592, 22, 96, 64);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 3;
  ctx.strokeRect(592, 22, 96, 64);
  const seconds = Math.max(0, Math.ceil(timerTicks / 60));
  outlinedText(ctx, String(seconds), 640, 70, 'bold 44px system-ui, sans-serif', '#fff7ed');
  if (stageName) outlinedText(ctx, `${stageName} · ROUND ${round} · BEST OF 3`, 640, 112, 'bold 16px system-ui, sans-serif', '#f7b267');
  const modeLabel = mode === 'cpu' ? 'VS CPU' : '2 PLAYERS · P1 VS P2';
  ctx.fillStyle = 'rgba(29, 18, 38, 0.88)';
  ctx.fillRect(540, 122, 200, 28);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 2;
  ctx.strokeRect(540, 122, 200, 28);
  outlinedText(ctx, modeLabel, 640, 142, 'bold 15px system-ui, sans-serif', '#ffd166');
}

function drawOneHealthBar(ctx, fighter, x, y, w, mirrored, tag) {
  const h = 30;
  const frac = Math.max(0, fighter.hp / fighter.entry.maxHp);
  const ghostFrac = Math.max(0, fighter.ghostHp / fighter.entry.maxHp);
  ctx.fillStyle = '#1d1226';
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = '#3f1220';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fda4af';
  const ghostW = w * ghostFrac;
  ctx.fillRect(mirrored ? x + w - ghostW : x, y, ghostW, h);
  const hpColor = frac > 0.45 ? '#a3e635' : frac > 0.22 ? '#facc15' : '#ef4444';
  ctx.fillStyle = hpColor;
  const hpW = w * frac;
  ctx.fillRect(mirrored ? x + w - hpW : x, y, hpW, h);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
  drawMeterAndGuard(ctx, fighter, x, y + h + 10, w, mirrored);
  const nameAlign = mirrored ? 'right' : 'left';
  const nameX = mirrored ? x + w : x;
  outlinedText(ctx, `${tag} · ${fighter.entry.name} · ${fighter.entry.title}`, nameX, y + h + 62, 'bold 21px system-ui, sans-serif', '#fff7ed', nameAlign);
  for (let i = 0; i < 2; i++) {
    const pipX = mirrored ? x + w - 14 - i * 30 : x + 14 + i * 30;
    ctx.fillStyle = fighter.roundsWon > i ? '#ffd166' : 'rgba(255, 247, 237, 0.25)';
    ctx.beginPath();
    ctx.arc(pipX, y + h + 84, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Super meter (segmented, glows when full) over a thin guard gauge.
function drawMeterAndGuard(ctx, fighter, x, y, w, mirrored) {
  const meterFrac = Math.max(0, Math.min(1, fighter.meter / METER_MAX));
  const full = fighter.meter >= METER_MAX;
  ctx.fillStyle = '#1d1226';
  ctx.fillRect(x - 3, y - 3, w + 6, 17);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(x, y, w, 11);
  ctx.fillStyle = full ? '#ffd166' : '#38bdf8';
  const mw = w * meterFrac;
  ctx.fillRect(mirrored ? x + w - mw : x, y, mw, 11);
  ctx.strokeStyle = 'rgba(29, 18, 38, 0.9)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const sx = x + (w / 4) * i;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(sx, y + 11);
    ctx.stroke();
  }
  ctx.strokeStyle = full ? '#ffd166' : '#7dd3fc';
  ctx.lineWidth = full ? 3 : 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, 17);
  if (full) {
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1d1226';
    ctx.fillText('SUPER READY', x + w / 2, y + 9);
  }
  const guardFrac = Math.max(0, Math.min(1, fighter.guard / GUARD_MAX));
  const gy = y + 17;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(x, gy, w, 6);
  ctx.fillStyle = fighter.guardCrushT > 0 ? '#ef4444' : guardFrac < 0.3 ? '#f97316' : '#a3e635';
  const gw = w * guardFrac;
  ctx.fillRect(mirrored ? x + w - gw : x, gy, gw, 6);
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = mirrored ? 'right' : 'left';
  ctx.fillStyle = '#d6d3d1';
  ctx.fillText('GUARD', mirrored ? x + w : x, gy + 16);
}

export function drawRangeBars(ctx, fighters, mode) {
  drawFrameStrip(ctx, fighters[0], 30, false);
  drawFrameStrip(ctx, fighters[1], 1250, true);
  ctx.fillStyle = 'rgba(20, 12, 28, 0.8)';
  ctx.fillRect(0, 622, 1280, 98);
  drawSideRangeBars(ctx, fighters[0], 30, false, 'P1');
  drawSideRangeBars(ctx, fighters[1], 1250, true, mode === 'cpu' ? 'CPU' : 'P2');
  outlinedText(ctx, mode === 'cpu' ? 'MOVE RANGE — P1 VS CPU' : 'MOVE RANGE — P1 VS P2', 640, 644, 'bold 17px system-ui, sans-serif', '#f7b267');
  outlinedText(ctx, 'P1: A/D move · W jump · S block · F jab · G heavy · R rise · H bolt · E special · double-tap dash', 640, 668, '14px system-ui, sans-serif', '#e7e5e4');
  outlinedText(ctx, 'P2: arrows move/jump · Down block · , jab · . heavy · / rise · RShift bolt · ; special', 640, 690, '14px system-ui, sans-serif', '#e7e5e4');
  outlinedText(ctx, 'Hit a foe during their startup for a COUNTER bonus', 640, 710, '13px system-ui, sans-serif', '#f0abfc');
}

// Live frame strip: startup/active/recovery segments for the attacking
// fighter, with the frame-data numbers printed beside it.
function drawFrameStrip(ctx, fighter, edgeX, mirrored) {
  const w = 300;
  const x = mirrored ? edgeX - w : edgeX;
  const y = 588;
  ctx.fillStyle = 'rgba(20, 12, 28, 0.82)';
  ctx.fillRect(x - 6, y - 20, w + 12, 46);
  ctx.strokeStyle = 'rgba(247, 178, 103, 0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 6, y - 20, w + 12, 46);
  const attacking = fighter.state === 'attack' && fighter.moveId;
  const move = attacking ? resolveMove(fighter, fighter.moveId) : null;
  const label = attacking
    ? `${fighter.entry.name} ${move.projectile ? fighter.entry.projectileName.toUpperCase() : moveIdLabel(fighter, fighter.moveId)} · ${frameDataText(move, fighter.entry.recoveryScale)}f`
    : `${fighter.entry.name} FRAME DATA`;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = mirrored ? 'right' : 'left';
  ctx.fillStyle = '#f7b267';
  ctx.fillText(label, mirrored ? edgeX : edgeX, y - 6);
  const segments = [
    ['STARTUP', '#38bdf8'],
    ['ACTIVE', '#ffd166'],
    ['RECOVERY', '#f472b6']
  ];
  const segW = w / 3;
  const progress = attacking ? phaseProgress(move, fighter.moveT, fighter.entry.recoveryScale) : null;
  segments.forEach(([name, color], i) => {
    const sx = x + i * segW;
    const isCurrent = progress && progress.phase === name.toLowerCase();
    ctx.fillStyle = isCurrent ? color : 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(sx, y, segW - 4, 12);
    if (isCurrent) {
      ctx.fillStyle = 'rgba(20, 10, 26, 0.85)';
      ctx.fillRect(sx + (segW - 4) * Math.min(1, progress.frac), y, 3, 12);
    }
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isCurrent ? '#1d1226' : '#d6d3d1';
    ctx.fillText(name, sx + segW / 2 - 2, y + 10);
  });
}

function moveIdLabel(fighter, moveId) {
  return moveId === 'unique' ? fighter.entry.specialName : resolveMove(fighter, moveId).label;
}

function drawSideRangeBars(ctx, fighter, edgeX, mirrored, tag) {
  const rowH = 15;
  MOVE_ORDER.forEach((moveId, i) => {
    const move = resolveMove(fighter, moveId);
    const y = 646 + i * rowH;
    const barMax = 140;
    const barW = Math.round(barMax * reachBarFraction(move, fighter));
    const active = fighter.state === 'attack' && fighter.moveId === moveId;
    const label = move.projectile ? fighter.entry.projectileName.toUpperCase()
      : moveId === 'unique' ? fighter.entry.specialName : move.label;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = active ? '#ffd166' : '#e7e5e4';
    ctx.textAlign = mirrored ? 'right' : 'left';
    const labelX = mirrored ? edgeX - barMax - 12 : edgeX;
    ctx.fillText(`${label} [${KEY_LABELS[fighter.side][moveId]}]`, labelX, y + 4);
    const barX = mirrored ? edgeX - barW : edgeX + 150;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(mirrored ? edgeX - barMax : edgeX + 150, y - 7, barMax, 10);
    ctx.fillStyle = active ? '#ffd166' : fighter.entry.colors.main;
    ctx.fillRect(barX, y - 7, barW, 10);
  });
  outlinedText(ctx, tag, mirrored ? edgeX : edgeX + 150, 636, 'bold 14px system-ui, sans-serif', fighter.entry.colors.accent, mirrored ? 'right' : 'left');
}

export function drawCounterLabel(ctx, counter) {
  const rise = counter.t * 1.1;
  const scale = counter.t < 6 ? 0.6 + counter.t * 0.09 : 1.12;
  ctx.save();
  ctx.translate(counter.x, counter.y - rise);
  ctx.scale(scale, scale);
  outlinedText(ctx, 'COUNTER!', 0, 0, 'bold 44px system-ui, sans-serif', '#f0abfc');
  ctx.restore();
}

export function drawCallout(ctx, callout) {
  const pop = callout.t < 8 ? 0.72 + callout.t * 0.045 : 1.08;
  const fade = callout.t > 68 ? Math.max(0, 1 - (callout.t - 68) / 14) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(640, 196);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(20, 10, 26, 0.88)';
  ctx.strokeStyle = callout.color || '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-300, -34);
  ctx.lineTo(300, -34);
  ctx.lineTo(268, 34);
  ctx.lineTo(-268, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  outlinedText(ctx, callout.text, 0, 8, 'bold 42px system-ui, sans-serif', callout.color || '#ffd166');
  if (callout.subText) outlinedText(ctx, callout.subText, 0, 29, 'bold 14px system-ui, sans-serif', '#fff7ed');
  ctx.restore();
}

export function drawComboCounter(ctx, combo) {
  if (!combo || combo.count < 2) return;
  const age = 95 - combo.t;
  const pop = age < 8 ? 0.7 + age * 0.06 : 1.18;
  const x = combo.side === 0 ? 218 : 1062;
  const y = 252;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(combo.side === 0 ? -0.05 : 0.05);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(20, 10, 26, 0.9)';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-92, -38);
  ctx.lineTo(92, -38);
  ctx.lineTo(76, 38);
  ctx.lineTo(-76, 38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  outlinedText(ctx, `${combo.count} HITS`, 0, 7, 'bold 38px system-ui, sans-serif', '#ffd166');
  outlinedText(ctx, 'COMBO', 0, 29, 'bold 14px system-ui, sans-serif', '#fff7ed');
  ctx.restore();
}

export function drawBanner(ctx, text, subText, scale) {
  ctx.save();
  ctx.translate(640, 320);
  ctx.scale(scale, scale);
  outlinedText(ctx, text, 0, 0, 'bold 104px system-ui, sans-serif', '#ffd166');
  if (subText) outlinedText(ctx, subText, 0, 58, 'bold 30px system-ui, sans-serif', '#fff7ed');
  ctx.restore();
}

export function drawSelectScreen(ctx, game, time) {
  ctx.fillStyle = 'rgba(16, 8, 24, 0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  outlinedText(ctx, 'KILNCLASH', 640, 58, 'bold 66px system-ui, sans-serif', '#ffd166');
  outlinedText(ctx, 'DUEL OF THE TWIN KILNS — BEST OF 3 ROUNDS', 640, 88, 'bold 20px system-ui, sans-serif', '#fff7ed');
  drawModeButton(ctx, SELECT_LAYOUT.modeCpu, 'VS CPU', game.mode === 'cpu');
  drawModeButton(ctx, SELECT_LAYOUT.modeVersus, '2 PLAYERS', game.mode === 'versus');
  outlinedText(ctx, game.mode === 'versus' ? 'LOCAL VERSUS — P1 VS P2 ON ONE KEYBOARD' : 'SOLO — P1 VS CPU', 640, 164, 'bold 15px system-ui, sans-serif', '#f0abfc');

  SELECT_LAYOUT.cards.forEach((card, i) => {
    const entry = ROSTER[i];
    ctx.fillStyle = 'rgba(29, 18, 38, 0.92)';
    ctx.fillRect(card.x, card.y, card.w, card.h);
    ctx.strokeStyle = entry.colors.main;
    ctx.lineWidth = 4;
    ctx.strokeRect(card.x, card.y, card.w, card.h);
    const preview = game.previewFighters[i];
    preview.x = 0;
    preview.y = 0;
    preview.facing = 1;
    preview.state = 'idle';
    ctx.save();
    ctx.translate(card.x + card.w / 2, card.y + 198);
    const previewScale = 178 / entry.height;
    ctx.scale(previewScale, previewScale);
    drawFighter(ctx, preview, time);
    ctx.restore();
    outlinedText(ctx, entry.name, card.x + card.w / 2, card.y + 224, 'bold 27px system-ui, sans-serif', entry.colors.accent);
    outlinedText(ctx, `SPECIAL: ${entry.specialName}`, card.x + card.w / 2, card.y + 244, 'bold 13px system-ui, sans-serif', entry.colors.main);
    drawCardMoveList(ctx, entry, card);
    if (game.picks[0] === i) drawPickTag(ctx, card, 'P1', '#ff7a2f', game.locked[0]);
    if (game.picks[1] === i) drawPickTag(ctx, card, game.mode === 'cpu' ? 'CPU' : 'P2', '#2dd4bf', game.locked[1]);
  });

  outlinedText(ctx, 'STAGE — Q TO CHANGE', 640, 522, 'bold 15px system-ui, sans-serif', '#f7b267');
  SELECT_LAYOUT.stageButtons.forEach((rect, i) => {
    const active = game.stagePick === i;
    const autoNext = game.stagePick === null && i === 0;
    drawStageThumbnail(ctx, rect, i, active || autoNext);
  });
  if (game.stagePick === null) {
    outlinedText(ctx, 'auto: stages alternate each round', 640, 608, '13px system-ui, sans-serif', '#d6d3d1');
  }

  drawPickDetails(ctx, game.picks[0], 30, 612, 'P1 · A/D choose · F lock');
  drawPickDetails(ctx, game.picks[1], 880, 612, game.mode === 'cpu' ? 'CPU picks after P1 locks' : 'P2 · arrows choose · , lock');
  const ready = game.locked[0] && game.locked[1];
  outlinedText(ctx, ready ? 'ENTER — FIGHT!' : 'LOCK BOTH FIGHTERS TO START', 640, 694, 'bold 25px system-ui, sans-serif', ready ? '#a3e635' : '#d6d3d1');
}

function drawCardMoveList(ctx, entry, card) {
  const fakeFighter = { entry };
  MOVE_ORDER.forEach((moveId, i) => {
    const move = resolveMove(fakeFighter, moveId);
    const y = card.y + 262 + i * 15;
    const label = move.projectile ? entry.projectileName.toUpperCase()
      : moveId === 'unique' ? 'SPECIAL' : move.label;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff7ed';
    ctx.fillText(label, card.x + 18, y + 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(card.x + 142, y - 6, 104, 9);
    ctx.fillStyle = entry.colors.main;
    ctx.fillRect(card.x + 142, y - 6, Math.round(104 * reachBarFraction(move, fakeFighter)), 9);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f7b267';
    ctx.fillText(frameDataText(move, entry.recoveryScale), card.x + 254, y + 4);
  });
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#d6d3d1';
  ctx.fillText('S/A/R', card.x + 254, card.y + 256);
}

function drawStageThumbnail(ctx, rect, stageIndex, active) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  if (stageIndex === 0) {
    sky.addColorStop(0, '#6d2b52');
    sky.addColorStop(1, '#e8935c');
  } else {
    sky.addColorStop(0, '#0b1030');
    sky.addColorStop(1, '#3b2a63');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = stageIndex === 0 ? '#ffb35c' : '#e0e7ff';
  ctx.beginPath();
  ctx.arc(rect.x + rect.w * (stageIndex === 0 ? 0.5 : 0.78), rect.y + 24, stageIndex === 0 ? 17 : 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = stageIndex === 0 ? '#33183f' : '#141033';
  for (const cx of [rect.x + 28, rect.x + rect.w - 28]) {
    ctx.beginPath();
    ctx.moveTo(cx - 24, rect.y + rect.h - 12);
    ctx.quadraticCurveTo(cx - 22, rect.y + 16, cx, rect.y + 12);
    ctx.quadraticCurveTo(cx + 22, rect.y + 16, cx + 24, rect.y + rect.h - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.arc(cx, rect.y + rect.h - 14, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = stageIndex === 0 ? '#33183f' : '#141033';
  }
  ctx.fillStyle = stageIndex === 0 ? '#241331' : '#120e2e';
  ctx.fillRect(rect.x, rect.y + rect.h - 12, rect.w, 12);
  ctx.restore();
  ctx.strokeStyle = active ? '#ffd166' : '#f7b267';
  ctx.lineWidth = active ? 5 : 3;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(20, 10, 26, 0.9)';
  ctx.strokeText(STAGES[stageIndex].name, rect.x + rect.w / 2, rect.y + rect.h - 18);
  ctx.fillStyle = '#fff7ed';
  ctx.fillText(STAGES[stageIndex].name, rect.x + rect.w / 2, rect.y + rect.h - 18);
}

function drawModeButton(ctx, rect, label, active) {
  ctx.fillStyle = active ? '#ffd166' : 'rgba(29, 18, 38, 0.9)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 3;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#1d1226' : '#fff7ed';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 30);
}

function drawPickTag(ctx, card, tag, color, locked) {
  ctx.fillStyle = color;
  ctx.fillRect(card.x + 10, card.y + 10, 74, 34);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1d1226';
  ctx.fillText(locked ? `${tag} ✓` : tag, card.x + 47, card.y + 34);
}

function drawPickDetails(ctx, rosterIndex, x, y, hint) {
  const entry = ROSTER[rosterIndex];
  outlinedText(ctx, `${entry.name} — ${entry.title}`, x, y, 'bold 19px system-ui, sans-serif', entry.colors.accent, 'left');
  outlinedText(ctx, `${entry.propName} · ${entry.specialName}`, x, y + 23, 'bold 13px system-ui, sans-serif', entry.colors.main, 'left');
  const stats = [
    ['PWR', entry.damageScale / 1.3],
    ['SPD', entry.walkSpeed / 5],
    ['RNG', entry.reachScale / 1.3]
  ];
  stats.forEach(([label, frac], i) => {
    const sx = x + i * 118;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e7e5e4';
    ctx.fillText(label, sx, y + 45);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(sx + 34, y + 36, 62, 9);
    ctx.fillStyle = entry.colors.main;
    ctx.fillRect(sx + 34, y + 36, Math.round(62 * Math.min(1, frac)), 9);
  });
  outlinedText(ctx, hint, x, y + 66, '13px system-ui, sans-serif', '#d6d3d1', 'left');
}

export function drawWinnerScreen(ctx, game) {
  ctx.fillStyle = 'rgba(16, 8, 24, 0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  const winner = game.fighters[game.matchWinner];
  const loser = game.fighters[1 - game.matchWinner];
  outlinedText(ctx, 'K.O.!', 640, 228, 'bold 120px system-ui, sans-serif', '#ffd166');
  outlinedText(ctx, `${winner.entry.name} WINS`, 640, 320, 'bold 84px system-ui, sans-serif', winner.entry.colors.accent);
  outlinedText(ctx, `${winner.entry.title} takes the kiln yard ${winner.roundsWon} — ${loser.roundsWon}`, 640, 376, 'bold 28px system-ui, sans-serif', '#fff7ed');
  outlinedText(ctx, `${game.matchWinner === 0 ? 'P1' : game.mode === 'cpu' ? 'CPU' : 'P2'} wins the best-of-3`, 640, 404, 'bold 19px system-ui, sans-serif', '#f0abfc');
  outlinedText(ctx, winner.entry.winLine, 640, 432, 'bold 22px system-ui, sans-serif', '#f7b267');
  drawRoundStats(ctx, game);
  outlinedText(ctx, 'ENTER: REMATCH      ESC: FIGHTER SELECT', 640, 612, 'bold 24px system-ui, sans-serif', '#a3e635');
}

// Match statistics panel: damage dealt, best combo and counter hits.
function drawRoundStats(ctx, game) {
  const [a, b] = game.fighters;
  const x = 390;
  const y = 456;
  const w = 500;
  const h = 128;
  ctx.fillStyle = 'rgba(20, 12, 28, 0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  outlinedText(ctx, 'ROUND STATS', 640, y + 28, 'bold 20px system-ui, sans-serif', '#ffd166');
  const rows = [
    ['DAMAGE DEALT', a.stats.damageDealt, b.stats.damageDealt],
    ['BEST COMBO', `${a.stats.maxCombo} HITS`, `${b.stats.maxCombo} HITS`],
    ['COUNTER HITS', a.stats.counters, b.stats.counters]
  ];
  outlinedText(ctx, `P1 ${a.entry.name}`, x + 130, y + 54, 'bold 15px system-ui, sans-serif', a.entry.colors.accent);
  outlinedText(ctx, `${game.mode === 'cpu' ? 'CPU' : 'P2'} ${b.entry.name}`, x + w - 130, y + 54, 'bold 15px system-ui, sans-serif', b.entry.colors.accent);
  rows.forEach(([label, va, vb], i) => {
    const ry = y + 78 + i * 20;
    outlinedText(ctx, String(va), x + 130, ry, 'bold 16px system-ui, sans-serif', '#fff7ed');
    outlinedText(ctx, label, 640, ry, 'bold 13px system-ui, sans-serif', '#d6d3d1');
    outlinedText(ctx, String(vb), x + w - 130, ry, 'bold 16px system-ui, sans-serif', '#fff7ed');
  });
}
