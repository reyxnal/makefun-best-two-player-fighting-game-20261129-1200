// particles.js — hit sparks, block flashes and ember motes for Ember Clash.

export function createParticleField() {
  return { sparks: [], motes: [] };
}

export function spawnHitSparks(field, x, y, color, count, power) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (1.5 + Math.random() * 4.5) * power;
    field.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 16 + Math.random() * 14,
      maxLife: 30,
      size: 2.5 + Math.random() * 4.5,
      color
    });
  }
}

export function spawnBlockSparks(field, x, y) {
  spawnHitSparks(field, x, y, '#7dd3fc', 10, 0.7);
}

export function spawnEmberMotes(field, width, groundY) {
  if (field.motes.length < 26 && Math.random() < 0.3) {
    field.motes.push({
      x: Math.random() * width,
      y: groundY - Math.random() * 40,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(0.4 + Math.random() * 0.8),
      life: 120 + Math.random() * 120,
      size: 1.5 + Math.random() * 2.5
    });
  }
}

export function updateParticles(field) {
  for (const spark of field.sparks) {
    spark.x += spark.vx;
    spark.y += spark.vy;
    spark.vy += 0.25;
    spark.life -= 1;
  }
  field.sparks = field.sparks.filter((s) => s.life > 0);
  for (const mote of field.motes) {
    mote.x += mote.vx + Math.sin(mote.life * 0.05) * 0.3;
    mote.y += mote.vy;
    mote.life -= 1;
  }
  field.motes = field.motes.filter((m) => m.life > 0);
}

export function drawParticles(ctx, field) {
  for (const mote of field.motes) {
    ctx.globalAlpha = Math.min(0.7, mote.life / 120);
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const spark of field.sparks) {
    const fade = Math.max(0, spark.life / spark.maxLife);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = spark.color;
    ctx.lineWidth = spark.size;
    ctx.beginPath();
    ctx.moveTo(spark.x, spark.y);
    ctx.lineTo(spark.x - spark.vx * 2.2, spark.y - spark.vy * 2.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawImpactBurst(ctx, x, y, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const outer = radius * (i % 2 === 0 ? 1 : 0.45);
    const px = Math.cos(angle) * outer;
    const py = Math.sin(angle) * outer;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
