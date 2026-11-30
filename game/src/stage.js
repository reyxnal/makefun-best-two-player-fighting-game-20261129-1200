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
  drawCloudBands(ctx, 'rgba(255, 170, 120, 0.25)', time);
  drawKilnPair(ctx, time, '#33183f', '#452257', true);
  drawGround(ctx, '#241331', '#ffb35c');
  drawKilnReflections(ctx, time, '#ffb35c', '#ff8c42');
  drawLanternString(ctx, time, ['#ffd166', '#ff8c42']);
  drawGlyphBanners(ctx, time, '#7c2d12', '#ffd166');
  drawForeground(ctx, '#180b24');
  drawForegroundKilns(ctx, '#12071d', '#ffb35c');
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
  drawCloudBands(ctx, 'rgba(148, 163, 255, 0.14)', time);
  drawKilnPair(ctx, time, '#141033', '#1f1850', true);
  drawGround(ctx, '#120e2e', '#a5b4fc');
  drawKilnReflections(ctx, time, '#a5b4fc', '#f0abfc');
  drawLanternString(ctx, time, ['#f0abfc', '#7dd3fc']);
  drawGlyphBanners(ctx, time, '#312e81', '#f0abfc');
  drawForeground(ctx, '#0a0820');
  drawForegroundKilns(ctx, '#07051a', '#a5b4fc');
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

function drawCloudBands(ctx, color, time) {
  ctx.fillStyle = color;
  const bands = [
    [140, 150, 300, 20], [760, 110, 380, 16], [420, 230, 260, 14],
    [60, 300, 220, 12], [950, 280, 280, 14], [250, 84, 220, 10], [880, 196, 300, 11]
  ];
  bands.forEach(([x, y, w, h], i) => {
    const drift = Math.sin(time * 0.008 + i * 1.7) * 8;
    ctx.globalAlpha = i % 2 === 0 ? 0.82 : 0.55;
    ctx.beginPath();
    ctx.ellipse(x + w / 2 + drift, y, w / 2, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + w * 0.38 + drift, y - h * 0.35, w * 0.3, h * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  drawAmbientEmbers(ctx, time);
}

function drawAmbientEmbers(ctx, time) {
  for (let i = 0; i < 86; i++) {
    const seed = i * 73.17;
    const x = (seed * 19 + Math.sin(time * 0.012 + i) * 10) % STAGE.width;
    const y = 170 + ((seed * 11 + time * (0.12 + (i % 5) * 0.018)) % 420);
    const r = i % 11 === 0 ? 3.2 : i % 4 === 0 ? 2.1 : 1.25;
    ctx.globalAlpha = 0.22 + (i % 5) * 0.08;
    ctx.fillStyle = i % 6 === 0 ? '#ffd166' : '#ffb35c';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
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
  for (let i = 0; i < 7; i++) {
    const rise = ((time * 0.55 + i * 31 + phase * 30) % 205);
    const y = topY - rise;
    const x = cx + Math.sin((time + i * 20) * 0.03 + phase) * 14 + rise * 0.2;
    ctx.fillStyle = `rgba(226, 220, 235, ${0.17 - rise / 205 * 0.11})`;
    ctx.beginPath();
    ctx.arc(x, y, 12 + rise * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 12, y + 5, 8 + rise * 0.1, 0, Math.PI * 2);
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

function drawKilnReflections(ctx, time, color, accent) {
  for (const cx of [150, 640, 1130]) {
    const shimmer = Math.sin(time * 0.08 + cx * 0.01) * 5;
    ctx.fillStyle = color;
    ctx.globalAlpha = cx === 640 ? 0.12 : 0.2;
    ctx.beginPath();
    ctx.ellipse(cx + shimmer, STAGE.groundY + 38, cx === 640 ? 150 : 86, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.ellipse(cx - shimmer, STAGE.groundY + 58, cx === 640 ? 96 : 58, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGlyphBanners(ctx, time, cloth, glyph) {
  const banners = [
    { x: 54, y: 150, phase: 0 },
    { x: 1192, y: 150, phase: 2.2 },
    { x: 330, y: 128, phase: 1.1 },
    { x: 916, y: 128, phase: 3.3 }
  ];
  for (const banner of banners) {
    const sway = Math.sin(time * 0.035 + banner.phase) * 4;
    ctx.fillStyle = cloth;
    ctx.strokeStyle = 'rgba(10, 6, 20, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(banner.x, banner.y);
    ctx.lineTo(banner.x + 34, banner.y);
    ctx.lineTo(banner.x + 30 + sway, banner.y + 104);
    ctx.lineTo(banner.x + 17 + sway, banner.y + 88);
    ctx.lineTo(banner.x + 4 + sway, banner.y + 104);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = glyph;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(banner.x + 17 + sway * 0.4, banner.y + 28, 8, 0, Math.PI * 2);
    ctx.moveTo(banner.x + 8 + sway * 0.5, banner.y + 52);
    ctx.lineTo(banner.x + 26 + sway * 0.5, banner.y + 52);
    ctx.moveTo(banner.x + 17 + sway * 0.6, banner.y + 44);
    ctx.lineTo(banner.x + 17 + sway * 0.6, banner.y + 68);
    ctx.stroke();
  }
}

function drawForegroundKilns(ctx, color, glow) {
  ctx.fillStyle = color;
  drawKiln(ctx, -28, STAGE.height + 18, 190, 150);
  drawKiln(ctx, STAGE.width + 28, STAGE.height + 18, 190, 150);
  ctx.fillStyle = glow;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.arc(18, STAGE.height - 34, 16, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(STAGE.width - 18, STAGE.height - 34, 16, Math.PI, 0);
  ctx.fill();
  ctx.globalAlpha = 1;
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
