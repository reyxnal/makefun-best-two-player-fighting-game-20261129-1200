// particles.js — hit sparks, impact rings, block flashes, motion trails
// and ember motes for Kilnclash. Impacts are big and readable: a star
// burst, an expanding ring and a spray of sparks.

export function createParticleField() {
  return { sparks: [], motes: [], rings: [], trails: [] };
}

export function spawnHitSparks(field, x, y, color, count, power) {
  if (field.sparks.length > 260) field.sparks.splice(0, field.sparks.length - 260);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (2 + Math.random() * 6.5) * power;
    field.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.4,
      life: 18 + Math.random() * 16,
      maxLife: 34,
      size: 3 + Math.random() * 5.5,
      color
    });
  }
}

export function spawnBlockSparks(field, x, y) {
  spawnHitSparks(field, x, y, '#7dd3fc', 16, 0.85);
  spawnImpactRing(field, x, y, '#7dd3fc', 64);
}

export function spawnImpactRing(field, x, y, color, maxRadius) {
  field.rings.push({ x, y, color, r: 10, maxR: maxRadius, life: 16, maxLife: 16 });
}

export function spawnTrail(field, x, y, color, size) {
  field.trails.push({ x, y, color, size, life: 14, maxLife: 14 });
}

export function spawnEmberMotes(field, width, groundY) {
  if (field.motes.length < 34 && Math.random() < 0.4) {
    field.motes.push({
      x: Math.random() * width,
      y: groundY - Math.random() * 60,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -(0.5 + Math.random() * 1.1),
      life: 130 + Math.random() * 130,
      size: 1.6 + Math.random() * 3
    });
  }
}

export function updateParticles(field) {
  for (const spark of field.sparks) {
    spark.x += spark.vx;
    spark.y += spark.vy;
    spark.vy += 0.28;
    spark.life -= 1;
  }
  field.sparks = field.sparks.filter((s) => s.life > 0);
  for (const ring of field.rings) {
    ring.r += (ring.maxR - ring.r) * 0.32;
    ring.life -= 1;
  }
  field.rings = field.rings.filter((r) => r.life > 0);
  for (const trail of field.trails) trail.life -= 1;
  field.trails = field.trails.filter((t) => t.life > 0);
  for (const mote of field.motes) {
    mote.x += mote.vx + Math.sin(mote.life * 0.05) * 0.3;
    mote.y += mote.vy;
    mote.life -= 1;
  }
  field.motes = field.motes.filter((m) => m.life > 0);
}

export function drawParticles(ctx, field) {
  for (const mote of field.motes) {
    ctx.globalAlpha = Math.min(0.75, mote.life / 120);
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const trail of field.trails) {
    ctx.globalAlpha = (trail.life / trail.maxLife) * 0.5;
    ctx.fillStyle = trail.color;
    ctx.beginPath();
    ctx.arc(trail.x, trail.y, trail.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const ring of field.rings) {
    ctx.globalAlpha = (ring.life / ring.maxLife) * 0.85;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const spark of field.sparks) {
    const fade = Math.max(0, spark.life / spark.maxLife);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = spark.color;
    ctx.lineWidth = spark.size;
    ctx.beginPath();
    ctx.moveTo(spark.x, spark.y);
    ctx.lineTo(spark.x - spark.vx * 2.4, spark.y - spark.vy * 2.4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// A layered star burst: hot core, coloured spikes and a soft halo, so a
// landed hit reads instantly even in a small screenshot.
export function drawImpactBurst(ctx, x, y, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const outer = radius * (i % 2 === 0 ? 1 : 0.42);
    const px = Math.cos(angle) * outer;
    const py = Math.sin(angle) * outer;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff7ed';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
