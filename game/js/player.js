/* EMBERFALL player — the lantern skiff.
   Moves the same frame input arrives (mouse sets x directly; keys apply full
   speed instantly). Dash is a short burst that shatters shards and scoops
   embers; a cooldown ring shows when it is ready again. */
'use strict';

const EmberPlayer = (function () {
  const CFG = EMBERFALL_CONFIG;
  const C = CFG.COLORS;
  const P = CFG.PLAYER;

  function create() {
    return {
      x: CFG.WIDTH / 2,
      y: P.y,
      tilt: 0,              // visual lean, eased toward the motion
      dashTimer: 0,         // >0 while dashing
      dashCooldown: 0,      // >0 while recharging
      dashDir: 1,
      shieldTimer: 0,       // mercy invulnerability after a shard hit
      trail: [],            // after-image positions during a dash
    };
  }

  function update(p, dt) {
    const speed = P.speed * (p.dashTimer > 0 ? P.dashSpeed : 1);
    let moved = 0;

    // Mouse steers directly: the skiff is where the pointer is, this frame.
    if (EmberInput.mouseX !== null) {
      const target = Math.max(P.halfWidth, Math.min(CFG.WIDTH - P.halfWidth, EmberInput.mouseX));
      moved = target - p.x;
      p.x = target;
    } else {
      if (EmberInput.left) { p.x -= speed * dt; moved = -speed * dt; }
      if (EmberInput.right) { p.x += speed * dt; moved = speed * dt; }
      p.x = Math.max(P.halfWidth, Math.min(CFG.WIDTH - P.halfWidth, p.x));
    }

    // Dash: edge-triggered, locks direction at press time.
    if (EmberInput.consumeDash() && p.dashCooldown <= 0) {
      p.dashTimer = P.dashTime;
      p.dashCooldown = P.dashCooldown;
      p.dashDir = EmberInput.left && !EmberInput.right ? -1
        : EmberInput.right && !EmberInput.left ? 1
        : (moved < 0 ? -1 : 1);
      EmberAudio.dash();
    }
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.x = Math.max(P.halfWidth, Math.min(CFG.WIDTH - P.halfWidth,
        p.x + p.dashDir * P.speed * (P.dashSpeed - 1) * dt));
      p.trail.push({ x: p.x, y: p.y, a: 0.55 });
      if (p.trail.length > 10) p.trail.shift();
    } else {
      for (const t of p.trail) t.a -= dt * 2.2;
      p.trail = p.trail.filter((t) => t.a > 0);
    }
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.shieldTimer > 0) p.shieldTimer -= dt;

    // Lean into the motion; ease back to level when still.
    const targetTilt = Math.max(-0.28, Math.min(0.28, moved * 0.004));
    p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 14);
  }

  function drawLanternFlame(ctx, x, y, t, scale) {
    const flick = 1 + Math.sin(t * 11 + x) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * flick, scale);
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(0.45, C.ember);
    grad.addColorStop(1, 'rgba(250,60,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    // Flame tongue.
    ctx.fillStyle = C.goldSoft;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(7, -2, 0, 6);
    ctx.quadraticCurveTo(-7, -2, 0, -13);
    ctx.fill();
    ctx.restore();
  }

  function draw(ctx, p, t) {
    // Dash after-images.
    for (const tr of p.trail) {
      ctx.globalAlpha = Math.max(0, tr.a);
      ctx.fillStyle = C.cyan;
      ctx.beginPath();
      ctx.ellipse(tr.x, tr.y, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Shield shimmer while merciful.
    if (p.shieldTimer > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.45;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.tilt);

    // Hull: a little skiff, warm wood with a cyan trim.
    ctx.fillStyle = '#3a2415';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-20, 14, 0, 14);
    ctx.quadraticCurveTo(20, 14, 34, 0);
    ctx.lineTo(26, -6);
    ctx.lineTo(-26, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 2;
    ctx.stroke();

    // The lantern on its mast — the brightest warm object on screen.
    ctx.strokeStyle = '#6b4a26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, -34);
    ctx.stroke();
    drawLanternFlame(ctx, 0, -38, t, 1);

    // Catch net: a faint golden arc above the skiff, showing the scoop.
    ctx.strokeStyle = 'rgba(255,197,49,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6, P.catchRadius, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    ctx.restore();
    ctx.globalAlpha = 1;

    // Dash cooldown ring around the skiff.
    if (p.dashCooldown > 0) {
      const frac = 1 - p.dashCooldown / P.dashCooldown;
      ctx.strokeStyle = 'rgba(25,179,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 46, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    } else if (p.dashTimer <= 0) {
      ctx.strokeStyle = 'rgba(25,179,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 46, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return { create, update, draw, drawLanternFlame };
})();
