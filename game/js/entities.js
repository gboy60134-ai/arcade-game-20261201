/* EMBERFALL entities — everything that falls, bursts, or floats.
   Ember (catch it), NovaEmber (rare, fast, worth 50), Shard (dodge it or
   shatter it with a dash), Particle (catch/shatter bursts), FloatText
   (score popups that name the reason: LAST-SECOND, SHARD BREAK, COMBO LOST). */
'use strict';

const EmberEntities = (function () {
  const CFG = EMBERFALL_CONFIG;
  const C = CFG.COLORS;

  let nextId = 1;

  function makeEmber(x, speed, kind) {
    const isNova = kind === 'nova';
    return {
      id: nextId++,
      kind: kind || 'ember',
      x,
      y: -24,
      vx: 0,
      vy: speed * (isNova ? 1.35 : 1),
      radius: isNova ? CFG.NOVA.radius : CFG.EMBER.radius,
      baseX: x,
      wobblePhase: Math.random() * Math.PI * 2,
      spin: Math.random() * Math.PI * 2,
      dead: false,
    };
  }

  function makeShard(x, speed, zigzag) {
    return {
      id: nextId++,
      kind: 'shard',
      x,
      y: -24,
      vx: 0,
      vy: speed * (0.9 + Math.random() * 0.25),
      radius: CFG.SHARD.radius,
      baseX: x,
      zigzag: !!zigzag,
      zigzagPhase: Math.random() * Math.PI * 2,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: (Math.random() < 0.5 ? -1 : 1) * CFG.SHARD.spin,
      dead: false,
    };
  }

  function makeParticle(x, y, color, speed) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.4 + Math.random() * 0.6) * speed;
    return {
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: CFG.PARTICLE.life * (0.7 + Math.random() * 0.6),
      maxLife: CFG.PARTICLE.life,
      radius: 1.5 + Math.random() * 3,
      color,
    };
  }

  function makeFloatText(x, y, text, color, big) {
    return { x, y, text, color, big: !!big, life: 1.1, maxLife: 1.1 };
  }

  function burst(particles, x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      if (particles.length >= CFG.PARTICLE.max) return;
      particles.push(makeParticle(x, y, color, speed));
    }
  }

  function updateEntity(e, dt, t) {
    e.y += e.vy * dt;
    if (e.kind === 'ember' || e.kind === 'nova') {
      e.x = e.baseX + Math.sin(t * CFG.EMBER.wobbleSpeed + e.wobblePhase) * CFG.EMBER.wobble;
    } else if (e.kind === 'shard') {
      if (e.zigzag) {
        e.x = e.baseX + Math.sin(t * CFG.SHARD.zigzagSpeed + e.zigzagPhase) * CFG.SHARD.zigzagAmp;
      }
      e.spin += e.spinSpeed * dt;
    }
  }

  function updateParticles(particles, dt) {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
    }
    return particles.filter((p) => p.life > 0);
  }

  function updateFloatTexts(texts, dt) {
    for (const f of texts) {
      f.y -= 42 * dt;
      f.life -= dt;
    }
    return texts.filter((f) => f.life > 0);
  }

  function drawGlowOrb(ctx, x, y, radius, core, halo, t, pulse) {
    const r = radius * (1 + Math.sin(t * 6 + x) * 0.06 * (pulse || 1));
    const g = ctx.createRadialGradient(x, y, 1, x, y, r * 2.6);
    g.addColorStop(0, halo);
    g.addColorStop(0.45, halo.replace(/[\d.]+\)$/, '0.25)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawShardShape(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.spin);
    // Jagged violet crystal: 6 uneven points, the only violet shape on screen.
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = e.radius * (i % 2 === 0 ? 1.15 : 0.62);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = C.violet;
    ctx.fill();
    ctx.strokeStyle = C.violetDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = C.violetDeep;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEntity(ctx, e, t) {
    if (e.kind === 'ember') {
      drawGlowOrb(ctx, e.x, e.y, e.radius, C.ember, 'rgba(255,137,51,0.9)', t, 1);
    } else if (e.kind === 'nova') {
      drawGlowOrb(ctx, e.x, e.y, e.radius, C.goldSoft, 'rgba(255,197,49,0.95)', t, 1.6);
      // Gold ring marks the rare one at a glance.
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 6 + Math.sin(t * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.kind === 'shard') {
      drawShardShape(ctx, e);
    }
  }

  function drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloatTexts(ctx, texts) {
    ctx.textAlign = 'center';
    for (const f of texts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life / (f.maxLife * 0.6)));
      ctx.font = (f.big ? '700 22px' : '700 16px') + ' "Trebuchet MS", sans-serif';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  return {
    makeEmber, makeShard, makeParticle, makeFloatText,
    burst, updateEntity, updateParticles, updateFloatTexts,
    drawEntity, drawParticles, drawFloatTexts,
  };
})();
