# Emberfall Vale

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Gordon809/emberfall-vale/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Gordon809/emberfall-vale/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A survival game built for the [make.fun "Make the best survival game" bounty](https://make.fun/bounty/best-survival-game-20261130-2200) ($100 prize pool, 50 paid places).

**Play with referral:** https://make.fun/r/5g7k5t7n

## The game

Wren the forager is stranded in Emberfall Vale after a meteor shower of embers. Survive **5 days and 5 nights**, then raise the **Beacon of Embers** to call rescue.

- **By day** — gather wood, stone, berries, herbs and fiber from the vale. The river, the Duskdeer and the drifting Emberwisps are harmless; the daylight is yours.
- **By night** — Ashwolves hunt in packs (2 a night early, 4 late), and the cold drains your health away from firelight. The red edge-arrow points at the nearest wolf before you can see it.
- **Craft to answer the danger** — a campfire for light and warmth, a shelter to sleep the night away, a spear to drive wolves off, a torch to carry light, bandages and cooked meals to recover. Every log is a choice: fire, shelter or spear — you cannot have all three at once.
- **Win** by surviving to dawn of day 5 with the Beacon built. **Lose** when health reaches zero. Score = days × 100 + crafted × 25 + wolves driven off × 50. Best score is kept in localStorage.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Walk (camera looks ahead so danger shows first) |
| Shift | Sprint — faster, but hunger drains 2.4× |
| E | Gather / interact with the nearest node |
| Click | Gather a node, or click ground to walk there |
| Space | Swing the spear |
| Q | Eat berries (+22 hunger) |
| F | Sleep at a shelter / cook at a campfire |
| C then 1–7 | Crafting panel and recipes |
| P / M / H | Pause / mute / help |

## How to run

No build step, no network. Serve `game/` with any static server and open `game/index.html`, or just open the file in desktop Chrome:

```sh
npx serve game   # or: python3 -m http.server -d game
```

## Files

- `game/index.html` — canvas + HUD shell
- `game/src/config.js` — all tuning numbers and recipes
- `game/src/random.js` — seeded RNG (deterministic days)
- `game/src/input.js` — keyboard + mouse
- `game/src/player.js` — Wren: movement, hunger, spear, eating
- `game/src/world.js` — the vale: ground, river, light, weather
- `game/src/gather.js` — resource nodes and pickups
- `game/src/craft.js` — recipes and buildings
- `game/src/enemy.js` — Ashwolf AI, Duskdeer, Emberwisps
- `game/src/hud.js` — health/hunger, day dial, inventory, panels
- `game/src/audio.js` — WebAudio synth sounds, no audio files
- `game/src/shots.js` — screenshot autopilot (`?shot=…&seed=1`)
- `game/src/main.js` — game loop and state machine
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json` (Node 22 stdlib only)
- `shots.json` — the four screenshot definitions

## Screenshots

1. `1-start.jpg` — day one, campfire built, full health and hunger
2. `2-play.jpg` — gathering berries with an Ashwolf at the treeline
3. `3-night.jpg` — night, torch and firelight, wolves closing in, cold warning
4. `4-build.jpg` — shelter and Beacon standing at dusk

## License

MIT — see [LICENSE](LICENSE).
