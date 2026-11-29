// stage.js — the Twin Kilns courtyard at dusk: a quiet backdrop that
// never fights the fighters' silhouettes.

export const STAGE = {
  width: 1280,
  height: 720,
  groundY: 612,
  leftBound: 70,
  rightBound: 1210
};

export function drawStage(ctx, time) {
  drawSky(ctx);
  drawKilnSilhouettes(ctx, time);
  drawGround(ctx);
  drawLanterns(ctx, time);
}

function drawSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.groundY);
  sky.addColorStop(0, '#241536');
  sky.addColorStop(0.55, '#4a2545');
  sky.addColorStop(1, '#8a4632');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.groundY);
  ctx.fillStyle = '#e8935c';
  ctx.beginPath();
  ctx.arc(640, 448, 94, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232, 147, 92, 0.16)';
  ctx.beginPath();
  ctx.arc(640, 448, 138, 0, Math.PI * 2);
  ctx.fill();
}

function drawKilnSilhouettes(ctx, time) {
  ctx.fillStyle = '#2b1a33';
  drawKiln(ctx, 120, STAGE.groundY, 210, 250);
  drawKiln(ctx, 1160, STAGE.groundY, 210, 250);
  ctx.fillStyle = '#33203d';
  ctx.fillRect(0, STAGE.groundY - 120, 300, 120);
  ctx.fillRect(980, STAGE.groundY - 120, 300, 120);
  ctx.fillStyle = '#3d2749';
  ctx.beginPath();
  ctx.moveTo(0, STAGE.groundY - 120);
  ctx.lineTo(150, STAGE.groundY - 190);
  ctx.lineTo(300, STAGE.groundY - 120);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(980, STAGE.groundY - 120);
  ctx.lineTo(1130, STAGE.groundY - 190);
  ctx.lineTo(1280, STAGE.groundY - 120);
  ctx.closePath();
  ctx.fill();
  const glow = 0.55 + Math.sin(time * 0.05) * 0.1;
  ctx.fillStyle = `rgba(255, 140, 66, ${glow})`;
  ctx.fillRect(96, STAGE.groundY - 96, 48, 62);
  ctx.fillRect(1136, STAGE.groundY - 96, 48, 62);
}

function drawKiln(ctx, cx, baseY, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.quadraticCurveTo(cx - w / 2, baseY - h, cx, baseY - h);
  ctx.quadraticCurveTo(cx + w / 2, baseY - h, cx + w / 2, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 14, baseY - h - 56, 28, 60);
}

function drawGround(ctx) {
  ctx.fillStyle = '#1d1226';
  ctx.fillRect(0, STAGE.groundY, STAGE.width, STAGE.height - STAGE.groundY);
  ctx.fillStyle = '#2a1a38';
  ctx.fillRect(0, STAGE.groundY, STAGE.width, 10);
  ctx.strokeStyle = 'rgba(247, 178, 103, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, STAGE.groundY + 34, 430, 30, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 2;
  for (let x = 40; x < STAGE.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, STAGE.groundY + 14);
    ctx.lineTo(x - 18, STAGE.height);
    ctx.stroke();
  }
}

function drawLanterns(ctx, time) {
  ctx.strokeStyle = 'rgba(20, 12, 28, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 118);
  ctx.quadraticCurveTo(640, 186, 1280, 118);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = t * 1280;
    const y = 118 + Math.sin(t * Math.PI) * 44 + Math.sin(time * 0.04 + i) * 2;
    const warm = i % 2 === 0 ? '#ffd166' : '#ff8c42';
    ctx.fillStyle = warm;
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 209, 102, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y + 16, 30, 0, Math.PI * 2);
    ctx.fill();
  }
}
