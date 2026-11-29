// stage.js — the two Kilnclash arenas: Kiln Yard at dusk and the Night
// Kilns under a blue-violet sky. Both keep a clear mid-ground band so the
// fighters' silhouettes always read against sky or kiln glow.

export const STAGE = {
  width: 1280,
  height: 720,
  groundY: 612,
  leftBound: 70,
  rightBound: 1210
};

export const STAGES = [
  { id: 'yard', name: 'KILN YARD', sub: 'dusk' },
  { id: 'night', name: 'NIGHT KILNS', sub: 'moonlit' }
];

export function drawStage(ctx, time, stageIndex) {
  if (stageIndex === 1) drawNightKilns(ctx, time);
  else drawKilnYard(ctx, time);
}

function drawKilnYard(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.groundY);
  sky.addColorStop(0, '#2a1748');
  sky.addColorStop(0.45, '#6d2b52');
  sky.addColorStop(0.78, '#c65a33');
  sky.addColorStop(1, '#e8935c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.groundY);
  // low sun with halo
  ctx.fillStyle = 'rgba(255, 190, 110, 0.22)';
  ctx.beginPath();
  ctx.arc(640, 470, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb35c';
  ctx.beginPath();
  ctx.arc(640, 470, 118, 0, Math.PI * 2);
  ctx.fill();
  drawCloudBands(ctx, 'rgba(255, 170, 120, 0.25)');
  drawKilnPair(ctx, time, '#33183f', '#452257', true);
  drawGround(ctx, '#241331', '#ffb35c');
  drawLanternString(ctx, time, ['#ffd166', '#ff8c42']);
  drawForeground(ctx, '#180b24');
}

function drawNightKilns(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.groundY);
  sky.addColorStop(0, '#0b1030');
  sky.addColorStop(0.55, '#1d1b4b');
  sky.addColorStop(1, '#3b2a63');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.groundY);
  drawStars(ctx);
  // moon with halo
  ctx.fillStyle = 'rgba(199, 210, 254, 0.18)';
  ctx.beginPath();
  ctx.arc(1058, 128, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0e7ff';
  ctx.beginPath();
  ctx.arc(1058, 128, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c7d2fe';
  ctx.beginPath();
  ctx.arc(1040, 114, 10, 0, Math.PI * 2);
  ctx.arc(1074, 142, 7, 0, Math.PI * 2);
  ctx.fill();
  drawCloudBands(ctx, 'rgba(148, 163, 255, 0.14)');
  drawKilnPair(ctx, time, '#141033', '#1f1850', true);
  drawGround(ctx, '#120e2e', '#a5b4fc');
  drawLanternString(ctx, time, ['#f0abfc', '#7dd3fc']);
  drawForeground(ctx, '#0a0820');
}

// dark foreground rubble at the frame edges adds depth without
// covering the fighters or the HUD strip
function drawForeground(ctx, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, STAGE.height);
  ctx.lineTo(0, STAGE.height - 26);
  ctx.lineTo(70, STAGE.height - 40);
  ctx.lineTo(150, STAGE.height - 18);
  ctx.lineTo(210, STAGE.height);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(STAGE.width, STAGE.height);
  ctx.lineTo(STAGE.width, STAGE.height - 30);
  ctx.lineTo(STAGE.width - 80, STAGE.height - 44);
  ctx.lineTo(STAGE.width - 160, STAGE.height - 16);
  ctx.lineTo(STAGE.width - 220, STAGE.height);
  ctx.closePath();
  ctx.fill();
}

function drawStars(ctx) {
  ctx.fillStyle = 'rgba(226, 232, 255, 0.85)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173 + 41) % STAGE.width;
    const y = (i * 97 + 23) % 300;
    const r = i % 5 === 0 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCloudBands(ctx, color) {
  ctx.fillStyle = color;
  const bands = [
    [140, 150, 300, 20], [760, 110, 380, 16], [420, 230, 260, 14],
    [60, 300, 220, 12], [950, 280, 280, 14]
  ];
  for (const [x, y, w, h] of bands) {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y, w / 2, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKilnPair(ctx, time, kilnColor, roofColor, glow) {
  ctx.fillStyle = kilnColor;
  drawKiln(ctx, 150, STAGE.groundY, 250, 310);
  drawKiln(ctx, 1130, STAGE.groundY, 250, 310);
  ctx.fillStyle = roofColor;
  ctx.fillRect(0, STAGE.groundY - 132, 330, 132);
  ctx.fillRect(950, STAGE.groundY - 132, 330, 132);
  drawRoof(ctx, 0, STAGE.groundY - 132, 330);
  drawRoof(ctx, 950, STAGE.groundY - 132, 330);
  if (glow) {
    drawKilnMouth(ctx, 150, STAGE.groundY, time, 0);
    drawKilnMouth(ctx, 1130, STAGE.groundY, time, 2.1);
    drawSmoke(ctx, 150, STAGE.groundY - 380, time, 0);
    drawSmoke(ctx, 1130, STAGE.groundY - 380, time, 3.4);
  }
}

function drawRoof(ctx, x, baseY, w) {
  ctx.beginPath();
  ctx.moveTo(x - 12, baseY);
  ctx.lineTo(x + w / 2, baseY - 74);
  ctx.lineTo(x + w + 12, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawKiln(ctx, cx, baseY, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.quadraticCurveTo(cx - w / 2, baseY - h * 0.82, cx, baseY - h);
  ctx.quadraticCurveTo(cx + w / 2, baseY - h * 0.82, cx + w / 2, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 16, baseY - h - 58, 32, 64);
  ctx.fillRect(cx - 24, baseY - h - 66, 48, 12);
}

function drawKilnMouth(ctx, cx, baseY, time, phase) {
  const flicker = 0.82 + Math.sin(time * 0.16 + phase) * 0.12 + Math.sin(time * 0.41 + phase * 2) * 0.06;
  ctx.fillStyle = 'rgba(255, 140, 66, 0.30)';
  ctx.beginPath();
  ctx.arc(cx, baseY - 58, 74 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath();
  ctx.moveTo(cx - 34, baseY);
  ctx.lineTo(cx - 34, baseY - 64);
  ctx.quadraticCurveTo(cx, baseY - 104, cx + 34, baseY - 64);
  ctx.lineTo(cx + 34, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(cx - 19, baseY);
  ctx.lineTo(cx - 19, baseY - 48);
  ctx.quadraticCurveTo(cx, baseY - 78, cx + 19, baseY - 48);
  ctx.lineTo(cx + 19, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawSmoke(ctx, cx, topY, time, phase) {
  for (let i = 0; i < 4; i++) {
    const rise = ((time * 0.6 + i * 46 + phase * 30) % 170);
    const y = topY - rise;
    const x = cx + Math.sin((time + i * 20) * 0.03 + phase) * 12 + rise * 0.18;
    ctx.fillStyle = `rgba(226, 220, 235, ${0.16 - rise / 170 * 0.1})`;
    ctx.beginPath();
    ctx.arc(x, y, 14 + rise * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround(ctx, base, ringColor) {
  ctx.fillStyle = base;
  ctx.fillRect(0, STAGE.groundY, STAGE.width, STAGE.height - STAGE.groundY);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(0, STAGE.groundY, STAGE.width, 8);
  ctx.strokeStyle = ringColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(640, STAGE.groundY + 36, 460, 32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(640, STAGE.groundY + 36, 380, 24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 2;
  for (let x = 40; x < STAGE.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, STAGE.groundY + 14);
    ctx.lineTo(x - 18, STAGE.height);
    ctx.stroke();
  }
}

function drawLanternString(ctx, time, colors) {
  ctx.strokeStyle = 'rgba(10, 6, 20, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 104);
  ctx.quadraticCurveTo(640, 176, 1280, 104);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = t * 1280;
    const y = 104 + Math.sin(t * Math.PI) * 40 + Math.sin(time * 0.04 + i) * 2;
    const warm = colors[i % 2];
    ctx.fillStyle = warm;
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.arc(x, y + 18, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 14, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 10, 26, 0.55)';
    ctx.fillRect(x - 7, y + 2, 14, 4);
    ctx.fillRect(x - 7, y + 32, 14, 4);
  }
}
