# Dusk Bay Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) [![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Lisanye9527/best-fishing-duskbay-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) [![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Lisanye9527/best-fishing-duskbay-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One evening on a small bay, from golden hour to first night. You stand on
the old pier with a creel at your feet. Pick a spot, charge a cast, read
the bobber, strike on the splash, then play the fish home on a line that
can snap if you bully it and slip if you baby it. Sell the creel, upgrade
the gear, and chase the fish that only wake after dark.

Everything is procedural Canvas 2D — sky, sun path, cutaway underwater
world, six original species — with no images, no fonts and no network
requests. Open `game/index.html` in a desktop browser and it plays.

## How to play

- **Hold Space / mouse** to charge the cast, **release** to throw.
  Farther casts reach deeper water and heavier fish.
- Watch the bobber. Small dips are nibbles — striking then spooks the
  fish. Strike (**Space / click**) only on the big splash and the "!".
- In the fight, **hold** to reel and **release** to ease off, keeping the
  tension needle inside the green band. Pin it in the red and the line
  snaps; let it go slack and the fish shakes free. **A / D** leans
  against the fish's runs.
- **1 / 2 / 3** choose the spot: Reef Rocks (pike and elders, snaggy),
  Old Pier (steady bream), Reed Bay (gentle perch).
- **B** opens the bay shop: sell the creel and buy rod, line and bait
  upgrades that genuinely change cast distance, the tension safe band
  and bite rate. **L** opens the log book.
- The evening advances as you fish: golden hour, dusk, twilight, first
  night. Lantern eels and the Moonwhisker elder only rise late.

Six original species — Sunset Darter, Mossback Perch, Pearlscale Bream,
Copperfin Pike, Lantern Eel and the Moonwhisker — each with its own
procedural markings, weight range, price and fight temperament. The HUD
always shows the creel count, the day's value, your coins, the time of
evening and the spot.

Demo states for screenshots live at `game/index.html?scene=cover`,
`?scene=fight`, `?scene=catch` and `?scene=shop` — real game states with
a pre-filled evening.

## Layout

- `main.ts` — copies `game/` and `screenshots/` to the output directory
  and writes `dossier.json` via `vendor/makefun-game.ts` (kit library,
  unchanged). Run locally with `MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `game/index.html` — the page; loads only files under `game/`.
- `game/js/data.js` — species, spots, day phases and gear tables.
- `game/js/scene.js` — sky, water, underwater cutaway, pier, angler, rod.
- `game/js/fish.js` — the procedural fish painter and ambient school.
- `game/js/state.js` — evening state, economy, species picker, log book.
- `game/js/fight.js` — tension/stamina duel physics.
- `game/js/panels.js` — HUD, fight bars, catch card, shop and log panels.
- `game/js/main.js` — input, cast/wait/strike flow, demo scenes, loop.
- `screenshots/` — real renders of the game, cover first.

## License

MIT — see `LICENSE`.
