/* EMBERFALL spawner — the wave director.
   Waves clear every N embers or every M seconds, whichever first. Each wave
   raises fall speed, spawn rate and shard share, and unlocks a new readable
   pattern: ember streams (3+), weaving shards (5+), meteor showers (7+),
   gold nova embers (4+). Patterns stay readable: one new idea per wave. */
'use strict';

const EmberSpawner = (function () {
  const CFG = EMBERFALL_CONFIG;
  const W = CFG.WAVES;

  function create() {
    return {
      wave: 1,
      spawnTimer: 0.4,
      waveTimer: 0,          // seconds survived in this wave
      embersThisWave: 0,     // catches in this wave
      showerCooldown: 0,
    };
  }

  function fallSpeed(wave) {
    return W.baseFallSpeed + W.fallPerWave * (wave - 1);
  }

  function spawnInterval(wave) {
    return Math.max(W.minSpawnInterval, W.baseSpawnInterval - W.spawnPerWave * (wave - 1));
  }

  function shardChance(wave) {
    return Math.min(W.maxShardChance, W.baseShardChance + W.shardPerWave * (wave - 1));
  }

  function randomX(margin) {
    return margin + Math.random() * (CFG.WIDTH - margin * 2);
  }

  /* One spawn tick: usually a single ember or shard; from wave 3, sometimes
     a vertical stream of embers; from wave 7, sometimes a meteor shower. */
  function spawnTick(state, entities, wave) {
    const speed = fallSpeed(wave);
    const roll = Math.random();

    if (wave >= W.showerFromWave && roll < 0.10) {
      // Meteor shower: a burst of embers with one shard hidden inside.
      const cx = randomX(120);
      for (let i = 0; i < 8; i++) {
        const e = EmberEntities.makeEmber(
          Math.max(24, Math.min(CFG.WIDTH - 24, cx + (i - 3.5) * 34 + (Math.random() * 20 - 10))),
          speed * (0.95 + Math.random() * 0.2), 'ember');
        e.y = -24 - i * 26;
        entities.push(e);
      }
      const s = EmberEntities.makeShard(cx + (Math.random() * 120 - 60), speed, false);
      s.y = -24 - 4 * 26;
      entities.push(s);
      return;
    }

    if (wave >= W.streamFromWave && roll < 0.22) {
      // Ember stream: three embers in a vertical line — a clean catch run.
      const x = randomX(40);
      for (let i = 0; i < 3; i++) {
        const e = EmberEntities.makeEmber(x, speed, 'ember');
        e.y = -24 - i * 44;
        entities.push(e);
      }
      return;
    }

    if (Math.random() < shardChance(wave)) {
      entities.push(EmberEntities.makeShard(randomX(30), speed, wave >= W.zigzagFromWave && Math.random() < 0.5));
    } else if (wave >= W.novaFromWave && Math.random() < 0.06) {
      entities.push(EmberEntities.makeEmber(randomX(40), speed, 'nova'));
    } else {
      entities.push(EmberEntities.makeEmber(randomX(40), speed, 'ember'));
    }
  }

  /* Advance timers; returns 'wave' when the wave clears, else null. */
  function update(state, entities, dt, onWaveClear) {
    state.waveTimer += dt;
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = spawnInterval(state.wave);
      spawnTick(state, entities, state.wave);
    }
    const cleared = state.embersThisWave >= W.embersPerWave || state.waveTimer >= W.waveSeconds;
    if (cleared) {
      state.wave += 1;
      state.waveTimer = 0;
      state.embersThisWave = 0;
      state.spawnTimer = 0.3;
      if (onWaveClear) onWaveClear(state.wave);
      return 'wave';
    }
    return null;
  }

  /* Progress 0..1 toward the next wave (whichever meter is closer). */
  function progress(state) {
    return Math.max(
      Math.min(1, state.embersThisWave / W.embersPerWave),
      Math.min(1, state.waveTimer / W.waveSeconds));
  }

  return { create, update, progress, fallSpeed, spawnInterval, shardChance };
})();
