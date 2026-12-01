/* EMBERFALL config — single source of truth for palette tokens and tuning.
   Palette: Adobe Leonardo, contrast-checked on the dark sky (see /DESIGN.md).
   Theme direction: theme-factory "midnight-galaxy" — warm light in cold dark. */
'use strict';

const EMBERFALL_CONFIG = Object.freeze({
  // Logical playfield (canvas is 960x720; CSS scales it to the stage).
  WIDTH: 960,
  HEIGHT: 720,
  GROUND_Y: 648,          // top of the scorched ground band
  EMBER_ZONE_Y: 560,      // catches below this line score x3 (the risk band)

  // Palette tokens (Leonardo values; ratios vs the dark ground).
  COLORS: Object.freeze({
    skyTop: '#070a18',
    skyBottom: '#0a0e1f',
    panel: '#1b1f2f',
    panelLine: '#3d404e',
    ember: '#ff8933',      // 7:1 — embers, lantern flame
    emberHot: '#fa3c00',   // 4.5:1 — ember core, damage flash
    emberDeep: '#c62f00',  // 3:1 — ember shadow, scorched ground
    gold: '#ff8a00',       // 7:1 — nova embers, combo, best score
    goldSoft: '#ffc531',
    cyan: '#19b3ff',       // 7:1 — dash trail, wave banners
    cyanDeep: '#0583ff',
    violet: '#926aff',     // 4.5:1 — void shards (only violet on screen)
    violetDeep: '#6c40ff', // 3:1 — shard cores
    ink: '#d7dbec',        // 12:1 — primary text
    inkDim: '#a6a8b6',     // 7:1 — secondary text
    inkFaint: '#838590',   // 4.5:1 — captions
    white: '#ffffff',
  }),

  // Player (the lantern skiff).
  PLAYER: Object.freeze({
    y: 606,
    halfWidth: 34,
    speed: 560,            // px/s keyboard
    dashSpeed: 3.2,        // multiplier during a dash
    dashTime: 0.22,        // seconds
    dashCooldown: 1.4,    // seconds
    catchRadius: 46,       // ember scoop radius
    shieldTime: 1.5,       // seconds of mercy after a shard hit
  }),

  // Scoring.
  SCORE: Object.freeze({
    ember: 10,
    nova: 50,
    shardBreak: 25,
    lastSecondMultiplier: 3,   // catches inside the ember zone
    comboStep: 0.1,            // +0.1x per consecutive catch, capped below
    comboCap: 3.0,
    waveBonus: 100,            // flat bonus on clearing a wave
  }),

  // Lives.
  LIVES: 3,

  // Wave director: a wave clears every EMBERS_PER_WAVE catches or
  // WAVE_SECONDS seconds of survival, whichever comes first.
  WAVES: Object.freeze({
    embersPerWave: 14,
    waveSeconds: 22,
    baseFallSpeed: 140,        // px/s at wave 1
    fallPerWave: 18,
    baseSpawnInterval: 0.85,  // seconds between spawns at wave 1
    spawnPerWave: 0.045,
    minSpawnInterval: 0.32,
    baseShardChance: 0.16,
    shardPerWave: 0.02,
    maxShardChance: 0.42,
    novaFromWave: 4,           // gold nova embers appear from wave 4
    streamFromWave: 3,         // vertical ember streams
    zigzagFromWave: 5,         // shards that weave
    showerFromWave: 7,         // meteor-shower bursts
  }),

  // Entities.
  EMBER: Object.freeze({ radius: 13, wobble: 26, wobbleSpeed: 2.2 }),
  NOVA: Object.freeze({ radius: 16, fallBonus: 90 }),
  SHARD: Object.freeze({ radius: 15, spin: 2.4, zigzagAmp: 70, zigzagSpeed: 1.9 }),
  PARTICLE: Object.freeze({ max: 320, life: 0.7 }),
});
