# Aurora Sheet Curling Club
[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/zax66633/aurora-sheet-curling-club/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/zax66633/aurora-sheet-curling-club/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete, original curling game that runs offline in a desktop browser
from its own static files — no build step, no network requests, no assets.
Every sound is synthesised with WebAudio; every pixel is drawn on canvas.

You throw red against an AI skip throwing yellow: four ends, eight stones a
side, the hammer (last stone) changing hands whenever a team scores, and an
extra end if the match is tied.

## How to play

Serve the folder and open the game:

```sh
node serve.ts          # then open http://localhost:8080
```

- **Mouse** — aim the line (the dashed preview shows the predicted curl)
- **Hold mouse / Space, release** — set the weight and throw
  (guard ≈ 34%, draw ≈ 46%, hit ≈ 66%, peel ≈ 86%)
- **Q / E** — in-turn / out-turn (which way the stone curls)
- **← → or A/D** — fine aim; **↑ ↓** — preset weight
- **Hold S / Space / mouse while your stone runs** — SWEEP: the brush trail
  polishes the ice, so the stone runs farther and straighter
- **1 / 2 / 3** — AI skill (club / skip / champion), **M** sound, **R** restart

Stones that stop short of the hog line untouched are hogged and removed.
Only the team with shot stone scores, one point per stone closer than the
opponent's best. The AI reads the house, calls a plan (draw, guard, freeze
or takeout), searches angle/weight/turn by simulating candidates with the
real physics, and sweeps its own draws.

## Layout

- `game/index.html` — the playable page (static, offline)
- `game/src/config.js` — sheet geometry and tuning
- `game/src/physics.js` — friction, curl, sweeping, collisions, scoring
- `game/src/ai.js` — the AI skip's shot search
- `game/src/render.js` — ice, house, stones, brush trails, scoreboard HUD
- `game/src/audio.js` — synthesised granite, ice and brush sounds
- `game/src/shots.js` — screenshot scenes staged through the real physics
- `game/src/main.js` — match flow and input
- `main.ts` + `vendor/makefun-game.ts` — hands `game/` and `screenshots/`
  in and writes the dossier
- `screenshots/` — real renders of the game (`?shot=aim|sweep|score|final`)

## Tests

```sh
node test/physics.test.mjs
```
