/* EMBERFALL background — the night sky the game lives in: gradient sky,
   twinkling stars, far mountains, scorched ground, and the glowing ember zone.
   Pure canvas vector art; no image assets. */
'use strict';

const EmberBackground = (function () {
  const C = EMBERFALL_CONFIG.COLORS;
  const W = EMBERFALL_CONFIG.WIDTH;
  const H = EMBERFALL_CONFIG.HEIGHT;
  const GROUND_Y = EMBERFALL_CONFIG.GROUND_Y;
  const ZONE_Y = EMBERFALL_CONFIG.EMBER_ZONE_Y;

  // A fixed starfield, seeded once so the sky never flickers between runs.
  const stars = [];
  let seed = 1337;
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rand() * W,
      y: rand() * (GROUND_Y - 60),
      r: 0.6 + rand() * 1.7,
      phase: rand() * Math.PI * 2,
      speed: 0.6 + rand() * 1.8,
      warm: rand() < 0.25,
    });
  }

  // Two ridge lines for depth: far (violet haze) and near (dark silhouette).
  function ridge(ctx, baseY, amp, step, color) {
    ctx.beginPath();
    ctx.moveTo(0, H);
    let x = 0;
    let i = 0;
    while (x <= W) {
      const y = baseY - Math.abs(Math.sin(i * 1.7 + 2)) * amp - Math.sin(i * 0.9) * amp * 0.4;
      ctx.lineTo(x, y);
      x += step;
      i++;
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawSky(ctx, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, C.skyTop);
    grad.addColorStop(0.7, C.skyBottom);
    grad.addColorStop(1, '#10142a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // A cold violet moon-glow in the top corner, for depth.
    const moon = ctx.createRadialGradient(830, 90, 8, 830, 90, 150);
    moon.addColorStop(0, 'rgba(146,106,255,0.20)');
    moon.addColorStop(1, 'rgba(146,106,255,0)');
    ctx.fillStyle = moon;
    ctx.fillRect(640, 0, 320, 260);
    ctx.beginPath();
    ctx.arc(830, 90, 26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(215,219,236,0.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(822, 84, 7, 0, Math.PI * 2);
    ctx.arc(840, 98, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(166,168,182,0.5)';
    ctx.fill();

    // Twinkling stars.
    for (const s of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.warm ? '#ffd9a0' : '#d7dbec';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGround(ctx, t) {
    // The ember zone: a glowing gold band. Catches below its top line pay x3.
    const zoneGlow = ctx.createLinearGradient(0, ZONE_Y, 0, GROUND_Y);
    zoneGlow.addColorStop(0, 'rgba(255,138,0,0)');
    zoneGlow.addColorStop(1, 'rgba(255,138,0,0.16)');
    ctx.fillStyle = zoneGlow;
    ctx.fillRect(0, ZONE_Y, W, GROUND_Y - ZONE_Y);

    // Zone label line, drawn on the canvas so it survives in screenshots.
    ctx.strokeStyle = 'rgba(255,197,49,0.55)';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, ZONE_Y);
    ctx.lineTo(W, ZONE_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,197,49,0.85)';
    ctx.fillText('EMBER ZONE  ×3', 14, ZONE_Y - 8);

    // Scorched ground.
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    g.addColorStop(0, '#1a1410');
    g.addColorStop(0.25, '#241a12');
    g.addColorStop(1, '#0a0812');
    ctx.fillStyle = g;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.strokeStyle = C.emberDeep;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(W, GROUND_Y);
    ctx.stroke();

    // Faint embers smouldering on the ground line.
    for (let i = 0; i < 7; i++) {
      const x = ((i * 173 + 40) % W);
      const flicker = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1);
      ctx.globalAlpha = 0.25 + 0.3 * flicker;
      ctx.fillStyle = C.ember;
      ctx.beginPath();
      ctx.arc(x, GROUND_Y + 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return {
    draw(ctx, t) {
      drawSky(ctx, t);
      ridge(ctx, GROUND_Y - 6, 46, 34, 'rgba(108,64,255,0.10)');
      ridge(ctx, GROUND_Y + 2, 30, 26, '#0d0f1e');
      drawGround(ctx, t);
    },
  };
})();
