// hud.js — Ember Clash heads-up display: health bars with damage ghost,
// round pips, timer, move range bars, banners and menu screens.

import { MOVES, MOVE_ORDER, reachBarFraction } from './moves.js';
import { ROSTER } from './fighters.js';
import { drawFighter } from './render.js';
import { PLAYER_KEYS } from './input.js';

export const SELECT_LAYOUT = {
  modeCpu: { x: 440, y: 150, w: 190, h: 46 },
  modeVersus: { x: 650, y: 150, w: 190, h: 46 },
  cards: [
    { x: 120, y: 220, w: 320, h: 300 },
    { x: 480, y: 220, w: 320, h: 300 },
    { x: 840, y: 220, w: 320, h: 300 }
  ]
};

const KEY_LABELS = [
  { jab: 'F', heavy: 'G', uppercut: 'R', special: 'H' },
  { jab: ',', heavy: '.', uppercut: '/', special: 'RShift' }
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

export function drawHealthBars(ctx, fighters, timerTicks) {
  drawOneHealthBar(ctx, fighters[0], 36, 30, 500, false);
  drawOneHealthBar(ctx, fighters[1], 744, 30, 500, true);
  ctx.fillStyle = '#1d1226';
  ctx.fillRect(592, 22, 96, 64);
  ctx.strokeStyle = '#f7b267';
  ctx.lineWidth = 3;
  ctx.strokeRect(592, 22, 96, 64);
  const seconds = Math.max(0, Math.ceil(timerTicks / 60));
  outlinedText(ctx, String(seconds), 640, 70, 'bold 44px system-ui, sans-serif', '#fff7ed');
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
  ctx.fillStyle = 'rgba(20, 12, 28, 0.78)';
  ctx.fillRect(0, 628, 1280, 92);
  drawSideRangeBars(ctx, fighters[0], 30, false, 'P1');
  drawSideRangeBars(ctx, fighters[1], 1250, true, mode === 'cpu' ? 'CPU' : 'P2');
  outlinedText(ctx, 'MOVE RANGE', 640, 652, 'bold 17px system-ui, sans-serif', '#f7b267');
  outlinedText(ctx, 'P1: A/D move · W jump · S block · F jab · G heavy · R rise · H bolt · double-tap dash', 640, 680, '15px system-ui, sans-serif', '#e7e5e4');
  outlinedText(ctx, 'P2: arrows move/jump · Down block · , jab · . heavy · / rise · RShift bolt', 640, 702, '15px system-ui, sans-serif', '#e7e5e4');
}

function drawSideRangeBars(ctx, fighter, edgeX, mirrored, tag) {
  const rowH = 18;
  MOVE_ORDER.forEach((moveId, i) => {
    const move = MOVES[moveId];
    const y = 656 + i * rowH;
    const barMax = 150;
    const barW = Math.round(barMax * reachBarFraction(move, fighter));
    const active = fighter.state === 'attack' && fighter.moveId === moveId;
    const label = move.projectile ? fighter.entry.projectileName.toUpperCase() : move.label;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = active ? '#ffd166' : '#e7e5e4';
    ctx.textAlign = mirrored ? 'right' : 'left';
    const labelX = mirrored ? edgeX - barMax - 12 : edgeX;
    ctx.fillText(`${label} [${KEY_LABELS[fighter.side][moveId]}]`, labelX, y + 4);
    const barX = mirrored ? edgeX - barW : edgeX + 128;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(mirrored ? edgeX - barMax : edgeX + 128, y - 8, barMax, 11);
    ctx.fillStyle = active ? '#ffd166' : fighter.entry.colors.main;
    ctx.fillRect(barX, y - 8, barW, 11);
  });
  outlinedText(ctx, tag, mirrored ? edgeX : edgeX + 128, 638, 'bold 14px system-ui, sans-serif', fighter.entry.colors.accent, mirrored ? 'right' : 'left');
}

export function drawBanner(ctx, text, subText, scale) {
  ctx.save();
  ctx.translate(640, 330);
  ctx.scale(scale, scale);
  outlinedText(ctx, text, 0, 0, 'bold 92px system-ui, sans-serif', '#ffd166');
  if (subText) outlinedText(ctx, subText, 0, 54, 'bold 30px system-ui, sans-serif', '#fff7ed');
  ctx.restore();
}

export function drawSelectScreen(ctx, game, time) {
  ctx.fillStyle = 'rgba(16, 8, 24, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  outlinedText(ctx, 'EMBER CLASH', 640, 84, 'bold 76px system-ui, sans-serif', '#ffd166');
  outlinedText(ctx, 'DUEL OF THE TWIN KILNS — BEST OF 3 ROUNDS', 640, 122, 'bold 22px system-ui, sans-serif', '#fff7ed');
  drawModeButton(ctx, SELECT_LAYOUT.modeCpu, 'VS CPU', game.mode === 'cpu');
  drawModeButton(ctx, SELECT_LAYOUT.modeVersus, '2 PLAYERS', game.mode === 'versus');
  outlinedText(ctx, 'TAB: mode', 640, 214, '15px system-ui, sans-serif', '#d6d3d1');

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
    ctx.save();
    ctx.translate(card.x + card.w / 2, card.y + card.h - 52);
    ctx.scale(0.68, 0.68);
    drawFighter(ctx, preview, time);
    ctx.restore();
    outlinedText(ctx, entry.name, card.x + card.w / 2, card.y + card.h - 18, 'bold 30px system-ui, sans-serif', entry.colors.accent);
    if (game.picks[0] === i) drawPickTag(ctx, card, 'P1', '#ff7a2f', game.locked[0]);
    if (game.picks[1] === i) drawPickTag(ctx, card, game.mode === 'cpu' ? 'CPU' : 'P2', '#2dd4bf', game.locked[1]);
  });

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
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#1d1226' : '#fff7ed';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 31);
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
  const stats = [
    ['PWR', entry.damageScale / 1.3],
    ['SPD', entry.walkSpeed / 5],
    ['RNG', entry.reachScale / 1.3]
  ];
  stats.forEach(([label, frac], i) => {
    const rowY = y + 48 + i * 20;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e7e5e4';
    ctx.fillText(label, x, rowY + 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x + 46, rowY - 8, 130, 11);
    ctx.fillStyle = entry.colors.main;
    ctx.fillRect(x + 46, rowY - 8, Math.round(130 * Math.min(1, frac)), 11);
  });
  outlinedText(ctx, hint, x, y + 122, '14px system-ui, sans-serif', '#d6d3d1', 'left');
}

export function drawWinnerScreen(ctx, game) {
  ctx.fillStyle = 'rgba(16, 8, 24, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  const winner = game.fighters[game.matchWinner];
  const loser = game.fighters[1 - game.matchWinner];
  outlinedText(ctx, `${winner.entry.name} WINS`, 640, 250, 'bold 96px system-ui, sans-serif', winner.entry.colors.accent);
  outlinedText(ctx, `${winner.entry.title} takes the kiln yard ${winner.roundsWon} — ${loser.roundsWon}`, 640, 310, 'bold 28px system-ui, sans-serif', '#fff7ed');
  outlinedText(ctx, 'ENTER: REMATCH      ESC: FIGHTER SELECT', 640, 380, 'bold 24px system-ui, sans-serif', '#a3e635');
}
