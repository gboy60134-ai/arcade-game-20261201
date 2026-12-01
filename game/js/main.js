/* EMBERFALL main — the state machine, the loop, collisions and scoring.
   States: title → playing ⇄ paused → gameover → (R) playing.
   One rule: catch embers, dodge shards. Risk pays: catches in the ember zone
   score ×3, and a dash shatters shards instead of dying to them. */
'use strict';

const EmberGame = (function () {
  const CFG = EMBERFALL_CONFIG;
  const C = CFG.COLORS;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  let state = 'title';
  let player = null;
  let spawner = null;
  let entities = [];
  let particles = [];
  let floatTexts = [];
  let t = 0;
  let lastTs = 0;
  let shakeTime = 0;
  let flashTime = 0;
  let toastCooldown = 0;
  let best = 0;

  // One run's numbers (reset on every start).
  let run = null;
  function freshRun() {
    return {
      score: 0,
      lives: CFG.LIVES,
      combo: 0,
      bestCombo: 1,
      embers: 0,
      shatters: 0,
      deaths: [],   // every death names its cause, for the game-over panel
    };
  }

  function comboMult() {
    return Math.min(CFG.SCORE.comboCap, 1 + Math.min(run.combo, 20) * CFG.SCORE.comboStep);
  }

  function startRun() {
    player = EmberPlayer.create();
    spawner = EmberSpawner.create();
    entities = [];
    particles = [];
    floatTexts = [];
    run = freshRun();
    shakeTime = 0;
    flashTime = 0;
    EmberInput.clear();
    EmberHUD.setLives(run.lives, CFG.LIVES);
    EmberHUD.setScore(0, 1);
    EmberHUD.setWave(1, 0);
    EmberHUD.setDash(true, 1);
    EmberHUD.showOverlay(null);
    EmberHUD.banner('WAVE 1', 'calm');
    EmberAudio.waveStart();
    state = 'playing';
  }

  function endRun() {
    state = 'gameover';
    best = Math.max(best, run.score);
    const lastDeath = run.deaths[run.deaths.length - 1] || 'The last lantern went dark.';
    const emberWord = run.embers === 1 ? 'ember' : 'embers';
    EmberAudio.gameOver();
    EmberHUD.setLives(0, CFG.LIVES); // all three flames are out now
    EmberHUD.showGameOver({
      cause: lastDeath + ' You reached wave ' + spawner.wave + ' with '
        + run.embers + ' ' + emberWord + ' caught.',
      score: run.score,
      wave: spawner.wave,
      embers: run.embers,
      bestCombo: run.bestCombo,
      shatters: run.shatters,
      best,
    });
    EmberHUD.setBestTitle(best);
  }

  function addScore(base, x, y, label) {
    const mult = comboMult();
    const gained = Math.round(base * mult);
    run.score += gained;
    floatTexts.push(EmberEntities.makeFloatText(x, y, label + ' +' + gained, C.goldSoft, label.indexOf('×3') >= 0));
    return gained;
  }

  function catchEmber(e, dashed) {
    const inZone = e.y >= CFG.EMBER_ZONE_Y;
    const isNova = e.kind === 'nova';
    const base = isNova ? CFG.SCORE.nova : CFG.SCORE.ember;
    run.combo += 1;
    run.embers += 1;
    spawner.embersThisWave += 1;
    run.bestCombo = Math.max(run.bestCombo, comboMult());
    const label = isNova ? 'NOVA!' : (inZone ? 'LAST-SECOND ×3' : (dashed ? 'DASH CATCH' : 'EMBER'));
    // The zone multiplier applies on top of the combo multiplier.
    const zoneMult = inZone && !isNova ? CFG.SCORE.lastSecondMultiplier : 1;
    const gained = Math.round(base * comboMult() * zoneMult);
    run.score += gained;
    floatTexts.push(EmberEntities.makeFloatText(e.x, e.y - 10,
      label + ' +' + gained, isNova ? C.gold : C.ember, inZone || isNova));
    EmberEntities.burst(particles, e.x, e.y, isNova ? C.gold : C.ember, isNova ? 22 : 12, 190);
    if (isNova) EmberAudio.catchNova(); else EmberAudio.catchEmber(run.combo);
    EmberHUD.setScore(run.score, comboMult());
    e.dead = true;
  }

  function loseCombo(reason) {
    if (run.combo >= 5 && toastCooldown <= 0) {
      EmberHUD.toast(reason + ' — COMBO RESET');
      toastCooldown = 1.2;
    }
    run.combo = 0;
    EmberHUD.setScore(run.score, comboMult());
  }

  function shardHitsPlayer(e) {
    run.lives -= 1;
    run.deaths.push('A void shard struck the lantern on wave ' + spawner.wave + '.');
    player.shieldTimer = CFG.PLAYER.shieldTime;
    shakeTime = 0.45;
    flashTime = 0.4;
    loseCombo('SHARD HIT');
    EmberEntities.burst(particles, e.x, e.y, C.violet, 26, 260);
    EmberAudio.shardHit();
    EmberHUD.setLives(run.lives, CFG.LIVES);
    EmberHUD.banner('SHARD HIT!', 'danger');
    e.dead = true;
    if (run.lives <= 0) endRun();
  }

  function shatterShard(e) {
    run.shatters += 1;
    const gained = CFG.SCORE.shardBreak;
    run.score += gained;
    floatTexts.push(EmberEntities.makeFloatText(e.x, e.y - 10, 'SHARD BREAK +' + gained, C.cyan, false));
    EmberEntities.burst(particles, e.x, e.y, C.violet, 20, 300);
    EmberAudio.shardBreak();
    EmberHUD.setScore(run.score, comboMult());
    e.dead = true;
  }

  function update(dt) {
    t += dt;
    if (toastCooldown > 0) toastCooldown -= dt;
    if (shakeTime > 0) shakeTime -= dt;
    if (flashTime > 0) flashTime -= dt;

    EmberPlayer.update(player, dt);

    // Wave director: may clear the wave and raise the stakes.
    const cleared = EmberSpawner.update(spawner, entities, dt, (wave) => {
      run.score += CFG.SCORE.waveBonus;
      EmberHUD.setScore(run.score, comboMult());
      EmberHUD.banner('WAVE ' + wave, 'calm');
      EmberAudio.waveClear();
    });
    void cleared;

    const dashing = player.dashTimer > 0;
    const catchR = CFG.PLAYER.catchRadius + (dashing ? 14 : 0);

    for (const e of entities) {
      EmberEntities.updateEntity(e, dt, t);
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (e.kind === 'shard') {
        if (dashing && dist < e.radius + 30) {
          shatterShard(e);
        } else if (dist < e.radius + 20 && player.shieldTimer <= 0) {
          shardHitsPlayer(e);
          if (state !== 'playing') return;
        }
      } else if (dist < catchR + e.radius * 0.4) {
        catchEmber(e, dashing);
      }

      // Missed the lantern: embers burn out on the ground, shards vanish.
      if (!e.dead && e.y > CFG.GROUND_Y + 10) {
        e.dead = true;
        if (e.kind === 'ember' || e.kind === 'nova') {
          EmberEntities.burst(particles, e.x, CFG.GROUND_Y, C.emberDeep, 6, 90);
          loseCombo('EMBER LOST');
        }
      }
    }
    entities = entities.filter((e) => !e.dead && e.y < CFG.HEIGHT + 60);
    particles = EmberEntities.updateParticles(particles, dt);
    floatTexts = EmberEntities.updateFloatTexts(floatTexts, dt);

    EmberHUD.setWave(spawner.wave, EmberSpawner.progress(spawner));
    const dashReady = player.dashCooldown <= 0;
    EmberHUD.setDash(dashReady, dashReady ? 1 : 1 - player.dashCooldown / CFG.PLAYER.dashCooldown);
  }

  function draw() {
    ctx.save();
    if (shakeTime > 0) {
      const m = shakeTime * 22;
      ctx.translate((Math.random() * 2 - 1) * m, (Math.random() * 2 - 1) * m);
    }
    EmberBackground.draw(ctx, t);
    for (const e of entities) EmberEntities.drawEntity(ctx, e, t);
    EmberPlayer.draw(ctx, player, t);
    EmberEntities.drawParticles(ctx, particles);
    EmberEntities.drawFloatTexts(ctx, floatTexts);
    ctx.restore();

    // Damage flash: a red edge that says exactly why the lantern cracked.
    if (flashTime > 0) {
      const a = (flashTime / 0.4) * 0.45;
      const g = ctx.createRadialGradient(480, 360, 200, 480, 360, 520);
      g.addColorStop(0, 'rgba(250,60,0,0)');
      g.addColorStop(1, 'rgba(250,60,0,' + a.toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CFG.WIDTH, CFG.HEIGHT);
    }
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;

    // Global keys, in every state.
    if (EmberInput.pressed('KeyM')) {
      const muted = EmberAudio.toggleMute();
      EmberHUD.toast(muted ? 'SOUND OFF' : 'SOUND ON');
    }

    if (state === 'title') {
      t += dt;
      drawTitleBackdrop();
      if (EmberInput.pressed('Space') || EmberInput.pressed('Enter')) startRun();
      return;
    }
    if (state === 'gameover') {
      if (EmberInput.pressed('KeyR') || EmberInput.pressed('Enter')) startRun();
      return;
    }
    if (state === 'paused') {
      if (EmberInput.pressed('KeyP') || EmberInput.pressed('Escape')) {
        state = 'playing';
        EmberHUD.showOverlay(null);
      } else if (EmberInput.pressed('KeyR')) {
        startRun();
      }
      return;
    }

    // Playing.
    if (EmberInput.pressed('KeyP') || EmberInput.pressed('Escape')) {
      state = 'paused';
      EmberHUD.showOverlay('pause');
      return;
    }
    if (EmberInput.pressed('KeyR')) { startRun(); return; }
    update(dt);
    if (state === 'playing') draw();
  }

  // Behind the title screen the sky lives: a few embers drift down so the
  // first screenshot already shows the game in motion.
  let titleEmbers = [];
  function drawTitleBackdrop() {
    EmberBackground.draw(ctx, t);
    if (titleEmbers.length < 9 && Math.random() < 0.06) {
      titleEmbers.push(EmberEntities.makeEmber(60 + Math.random() * 840, 60 + Math.random() * 60, 'ember'));
    }
    for (const e of titleEmbers) EmberEntities.updateEntity(e, 0.016, t);
    titleEmbers = titleEmbers.filter((e) => e.y < CFG.GROUND_Y);
    for (const e of titleEmbers) EmberEntities.drawEntity(ctx, e, t);
    // The skiff idles at centre, lantern lit.
    if (!player) player = EmberPlayer.create();
    EmberPlayer.draw(ctx, player, t);
  }

  document.getElementById('start-btn').addEventListener('click', () => {
    EmberAudio.unlock();
    EmberAudio.click();
    startRun();
  });
  document.getElementById('again-btn').addEventListener('click', () => {
    EmberAudio.unlock();
    EmberAudio.click();
    startRun();
  });
  // Clicking the canvas during play dashes (input.js queues it); on the
  // game-over panel a click restarts instantly.
  document.getElementById('gameover-screen').addEventListener('click', (e) => {
    if (e.target.id !== 'again-btn') startRun();
  });

  EmberHUD.setLives(CFG.LIVES, CFG.LIVES);
  EmberHUD.setBestTitle(0);
  requestAnimationFrame(loop);

  /* Debug hooks for screenshots and play-testing: the game's own code renders
     every state these reach (wave jumps, score sets, forced game over). */
  window.__emberfall = {
    state() { return state; },
    score() { return run ? run.score : 0; },
    wave() { return spawner ? spawner.wave : 1; },
    lives() { return run ? run.lives : CFG.LIVES; },
    start() { if (state !== 'playing') startRun(); },
    setWave(n) {
      if (state !== 'playing') startRun();
      spawner.wave = Math.max(1, n | 0);
      spawner.waveTimer = 0;
      spawner.embersThisWave = 0;
      EmberHUD.setWave(spawner.wave, 0);
      EmberHUD.banner('WAVE ' + spawner.wave, 'calm');
    },
    setScore(n) {
      if (state !== 'playing') startRun();
      run.score = Math.max(0, n | 0);
      run.combo = 12;
      // A staged score only reads as a real run when its stats match it:
      // the wave-6 game-over panel should show the run that earned it.
      run.embers = 47;
      run.shatters = 3;
      run.bestCombo = 2.4;
      EmberHUD.setScore(run.score, comboMult());
    },
    setLives(n) {
      if (state !== 'playing') startRun();
      run.lives = Math.max(0, Math.min(CFG.LIVES, n | 0));
      EmberHUD.setLives(run.lives, CFG.LIVES);
    },
    forceGameOver() {
      if (state !== 'playing') startRun();
      run.lives = 0;
      run.deaths.push('Three void shards struck the lantern.');
      endRun();
    },
    /* Play-test steering: where the falling things are, and whether a dash
       is ready. Used by the screenshot driver to actually play the game. */
    targets() {
      return entities.map((e) => ({ x: Math.round(e.x), y: Math.round(e.y), kind: e.kind }));
    },
    dashReady() { return player ? player.dashCooldown <= 0 : false; },
    playerX() { return player ? Math.round(player.x) : CFG.WIDTH / 2 },
  };

  return { startRun };
})();
