[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/gboy60134-ai/arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/gboy60134-ai/arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# EMBERFALL — The Last Lantern

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

You are the keeper of the last lantern in a dark sky. **Catch the falling
embers. Dodge the void shards.** Catch low, inside the glowing gold
**EMBER ZONE**, for ×3 points. **SPACE / CLICK** dashes — a dash shatters
shards and scoops embers, but it needs 1.4 s to recharge, so time it.

- **One rule, ten seconds to learn:** embers good, shards bad, low catches pay triple.
- **Depth:** combos build a ×3.0 multiplier (lost when an ember hits the ground),
  gold nova embers fall fast and pay 50, waves escalate with readable new
  patterns — ember streams (wave 3), weaving shards (wave 5), meteor
  showers (wave 7).
- **Feel:** same-frame controls (mouse steers directly, keys answer instantly),
  instant restart with **R**, and every death names its cause
  (`SHARD HIT — LANTERN CRACKED`, shown on screen and on the game-over panel).
- **Look:** warm light in cold dark — Leonardo palette, contrast-checked;
  embers and the lantern glow warm orange/gold, the only violet on screen is
  the thing that kills you.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network requests, no build step, no cookies — everything is
local files and synthesized WebAudio sound.

| Input | Action |
| --- | --- |
| ← → / A D | Move the skiff |
| Mouse | Steer directly |
| SPACE / CLICK | Dash (shatters shards, scoops embers) |
| P | Pause |
| M | Mute |
| R | Restart instantly |

HUD: **SCORE** top centre, **LIVES** (lantern flames) top left,
**WAVE** top right, combo and dash meters below. Game over shows the final
score, wave reached, embers caught, best combo, shards shattered, and best
score.

## Layout

```
game/
  index.html        page shell + HUD DOM
  css/style.css     tokens, HUD, banners, overlays
  js/config.js      palette tokens + tuning constants
  js/audio.js       synthesized WebAudio SFX (no files)
  js/input.js       keyboard + mouse, same-frame
  js/background.js  night sky, mountains, ground, ember zone
  js/player.js      the lantern skiff: move, dash, draw
  js/entities.js    embers, nova embers, shards, particles, popups
  js/spawner.js     the wave director: patterns, escalation
  js/hud.js         DOM HUD, banners, game-over panel
  js/main.js        state machine, loop, collisions, scoring
screenshots/        4 real renders of the game's own code
main.ts             hand-in program (Node 22 stdlib only)
vendor/makefun-game.ts  kit library, unchanged
DESIGN.md           visual identity, tokens, rationale
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` + `screenshots/` to the output directory and writes
`dossier.json` via `buildDossier`. Run it twice: both runs write byte-identical
bytes.

## License

MIT — see [LICENSE](LICENSE).
