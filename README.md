# Starfield Salvage

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ilhamnurkarim7676-debug/space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ilhamnurkarim7676-debug/space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original space exploration game that runs in desktop Chrome from static files — no install, no network.

## The game

You are a salvager in the Kestrel Drift: one ship, five planets, seven derelict ships. Fly to a wreck, hold E to cut it open, haul its parts back to Haven Ring and sell them. You have 5 minutes on the clock.

**The twist: fuel is money.** Every burn costs fuel. Refuelling at the station costs credits. The fuel you bring home is worth credits. So every route is a decision: burn fuel for the direct line, or whip past a planet for a free gravity slingshot — the only fast travel that costs nothing.

- **Salvage** derelicts for parts (cargo holds 6) and sometimes fuel cells.
- **Scan** (SPACE) to reveal what a wreck holds and to survey planets (+5 cr each).
- **Slingshot** around planets for free speed — fly close, feel the pull.
- **Deep wrecks pay double** — parts from wrecks far from Haven Ring are worth twice as much, so the long haul out pays and the short hop home is safe but poor.
- **The Ancient Beacon** hides at the far edge of the Drift: surveying it pays 25 cr, five times a planet. Edge arrows point at the station, the beacon and the nearest revealed wreck when they are off screen.
- **Dock** at Haven Ring to sell cargo and refuel (refuel is not free).
- **Mind the asteroids** — hull damage ends runs early. Cash out any time with END RUN.

Score = credits from sales and surveys + fuel brought home + hull bonus. Ranks run from Drifter to Starfield Legend.

## Controls

- **W / ↑ or hold mouse**: thrust (burns fuel)
- **A / D or ← / →**: turn — the ship also steers toward the mouse
- **SPACE**: scan pulse
- **E**: salvage a wreck / dock at the station (hold E to salvage)
- **H**: end the run and cash out · **P**: pause · **M**: mute

## Run it

Serve `game/` with any static HTTP server and open `index.html`:

```sh
cd game && python3 -m http.server 8000
# open http://localhost:8000/index.html
```

## Files

- `game/index.html` — the page, canvas 1280×720
- `game/styles.css` — the page around the canvas
- `game/src/main.js` — bootstrap, game loop, screens, screenshot states
- `game/src/world.js` — the Kestrel Drift: planets, station, beacon, wrecks, asteroids
- `game/src/beacon.js` — the Ancient Beacon: the far-edge survey goal (+25 cr)
- `game/src/ship.js` — thrust, turning, drift, gravity, slingshots, engine trail
- `game/src/salvage.js` — salvage, docking, refuel pricing, scoring
- `game/src/scan.js` — scanner pulse, planet and beacon surveys, the ship's log
- `game/src/render.js` — canvas drawing: starfield, planets, HUD, minimap, log, discovery banner, off-screen markers, screens
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `game/src/rng.js` — seeded random generation
- `main.ts` — the hand-in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 1-cover, 2-dock, 3-beacon, 4-end: real renders of the game in a browser

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
