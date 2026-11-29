// hud.js — Kilnclash heads-up display: health bars with damage ghost,
// round pips, timer, stage name, five move range bars per player,
// COUNTER labels, banners and menu screens.

import { MOVES, MOVE_ORDER, resolveMove, reachBarFraction } from './moves.js';
import { ROSTER } from './fighters.js';
import { STAGES } from './stage.js';
import { drawFighter } from './render.js';

export const SELECT_LAYOUT = {
  modeCpu: { x: 440, y: 118, w: 190, h: 42 },
  modeVersus: { x: 650, y: 118, w: 190, h: 42 },
  cards: [
    { x: 120, y: 176, w: 320, h: 300 },
    { x: 480, y: 176, w: 320, h: 300 },
    { x: 840, y: 176, w: 320, h: 300 }
  ],
  stageButtons: [
    { x: 452, y: 504, w: 182, h: 38 },
    { x: 646, y: 504, w: 182, h: 38 }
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

export function drawHealthBars(ctx, fighters, timerTicks, stageName) {
  drawOneHealthBar(ctx, fighters[0], 36, 30, 500, false);
  drawOneHealthBar(ctx, fighters[1], 744, 30, 500, true);
  ctx.fillStyle = '#1d1226';
  ctx.fillRect(592, 22, 96, 64);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 3;
  ctx.strokeRect(592, 22, 96, 64);
  const seconds = Math.max(0, Math.ceil(timerTicks / 60));
  outlinedText(ctx, String(seconds), 640, 70, 'bold 44px system-ui, sans-serif', '#fff7ed');
  if (stageName) outlinedText(ctx, stageName, 640, 112, 'bold 16px system-ui, sans-serif', '#f7b267');
}

function drawOneHealthBar(ctx, fighter, x, y, w, mirrored) {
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
  const nameAlign = mirrored ? 'right' : 'left';
  const nameX = mirrored ? x + w : x;
  outlinedText(ctx, `${fighter.entry.name} · ${fighter.entry.title}`, nameX, y + h + 30, 'bold 21px system-ui, sans-serif', '#fff7ed', nameAlign);
  for (let i = 0; i < 2; i++) {
    const pipX = mirrored ? x + w - 14 - i * 30 : x + 14 + i * 30;
    ctx.fillStyle = fighter.roundsWon > i ? '#ffd166' : 'rgba(255, 247, 237, 0.25)';
    ctx.beginPath();
    ctx.arc(pipX, y + h + 52, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRangeBars(ctx, fighters, mode) {
  ctx.fillStyle = 'rgba(20, 12, 28, 0.8)';
  ctx.fillRect(0, 622, 1280, 98);
  drawSideRangeBars(ctx, fighters[0], 30, false, 'P1');
  drawSideRangeBars(ctx, fighters[1], 1250, true, mode === 'cpu' ? 'CPU' : 'P2');
  outlinedText(ctx, 'MOVE RANGE', 640, 644, 'bold 16px system-ui, sans-serif', '#f7b267');
  outlinedText(ctx, 'P1: A/D move · W jump · S block · F jab · G heavy · R rise · H bolt · E special · double-tap dash', 640, 668, '14px system-ui, sans-serif', '#e7e5e4');
  outlinedText(ctx, 'P2: arrows move/jump · Down block · , jab · . heavy · / rise · RShift bolt · ; special', 640, 690, '14px system-ui, sans-serif', '#e7e5e4');
  outlinedText(ctx, 'Hit a foe during their startup for a COUNTER bonus', 640, 710, '13px system-ui, sans-serif', '#f0abfc');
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
  outlinedText(ctx, 'KILNCLASH', 640, 72, 'bold 70px system-ui, sans-serif', '#ffd166');
  outlinedText(ctx, 'DUEL OF THE TWIN KILNS — BEST OF 3 ROUNDS', 640, 106, 'bold 21px system-ui, sans-serif', '#fff7ed');
  drawModeButton(ctx, SELECT_LAYOUT.modeCpu, 'VS CPU', game.mode === 'cpu');
  drawModeButton(ctx, SELECT_LAYOUT.modeVersus, '2 PLAYERS', game.mode === 'versus');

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
    ctx.translate(card.x + card.w / 2, card.y + card.h - 46);
    const previewScale = 224 / entry.height;
    ctx.scale(previewScale, previewScale);
    drawFighter(ctx, preview, time);
    ctx.restore();
    outlinedText(ctx, entry.name, card.x + card.w / 2, card.y + card.h - 14, 'bold 30px system-ui, sans-serif', entry.colors.accent);
    if (game.picks[0] === i) drawPickTag(ctx, card, 'P1', '#ff7a2f', game.locked[0]);
    if (game.picks[1] === i) drawPickTag(ctx, card, game.mode === 'cpu' ? 'CPU' : 'P2', '#2dd4bf', game.locked[1]);
  });

  outlinedText(ctx, 'STAGE — Q TO CHANGE', 640, 498, 'bold 15px system-ui, sans-serif', '#f7b267');
  SELECT_LAYOUT.stageButtons.forEach((rect, i) => {
    const active = game.stagePick === i;
    const autoNext = game.stagePick === null && i === 0;
    drawModeButton(ctx, rect, `${STAGES[i].name}`, active || autoNext);
  });
  if (game.stagePick === null) {
    outlinedText(ctx, 'auto: stages alternate each round', 640, 556, '13px system-ui, sans-serif', '#d6d3d1');
  }

  drawPickDetails(ctx, game.picks[0], 30, 560, 'P1 · A/D choose · F lock');
  drawPickDetails(ctx, game.picks[1], 880, 560, game.mode === 'cpu' ? 'CPU picks after P1 locks' : 'P2 · arrows choose · , lock');
  const ready = game.locked[0] && game.locked[1];
  outlinedText(ctx, ready ? 'ENTER — FIGHT!' : 'LOCK BOTH FIGHTERS TO START', 640, 700, 'bold 26px system-ui, sans-serif', ready ? '#a3e635' : '#d6d3d1');
}

function drawModeButton(ctx, rect, label, active) {
  ctx.fillStyle = active ? '#ffd166' : 'rgba(29, 18, 38, 0.9)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 3;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#1d1226' : '#fff7ed';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 27);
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
  outlinedText(ctx, `${entry.name} — ${entry.title}`, x, y, 'bold 20px system-ui, sans-serif', entry.colors.accent, 'left');
  outlinedText(ctx, entry.blurb, x, y + 26, '15px system-ui, sans-serif', '#e7e5e4', 'left');
  outlinedText(ctx, `Special: ${entry.specialName}`, x, y + 48, 'bold 15px system-ui, sans-serif', entry.colors.main, 'left');
  const stats = [
    ['PWR', entry.damageScale / 1.3],
    ['SPD', entry.walkSpeed / 5],
    ['RNG', entry.reachScale / 1.3]
  ];
  stats.forEach(([label, frac], i) => {
    const rowY = y + 70 + i * 20;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e7e5e4';
    ctx.fillText(label, x, rowY + 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x + 46, rowY - 8, 130, 11);
    ctx.fillStyle = entry.colors.main;
    ctx.fillRect(x + 46, rowY - 8, Math.round(130 * Math.min(1, frac)), 11);
  });
  outlinedText(ctx, hint, x, y + 138, '14px system-ui, sans-serif', '#d6d3d1', 'left');
}

export function drawWinnerScreen(ctx, game) {
  ctx.fillStyle = 'rgba(16, 8, 24, 0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  const winner = game.fighters[game.matchWinner];
  const loser = game.fighters[1 - game.matchWinner];
  outlinedText(ctx, 'K.O.!', 640, 228, 'bold 120px system-ui, sans-serif', '#ffd166');
  outlinedText(ctx, `${winner.entry.name} WINS`, 640, 320, 'bold 84px system-ui, sans-serif', winner.entry.colors.accent);
  outlinedText(ctx, `${winner.entry.title} takes the kiln yard ${winner.roundsWon} — ${loser.roundsWon}`, 640, 376, 'bold 28px system-ui, sans-serif', '#fff7ed');
  outlinedText(ctx, winner.entry.winLine, 640, 412, 'bold 22px system-ui, sans-serif', '#f7b267');
  outlinedText(ctx, 'ENTER: REMATCH      ESC: FIGHTER SELECT', 640, 458, 'bold 24px system-ui, sans-serif', '#a3e635');
}
