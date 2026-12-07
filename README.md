# Rover of the Hollow Moon

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200) [![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/berkahmuse/space-exploration-1204-berkahmuse/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200) [![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/berkahmuse/space-exploration-1204-berkahmuse/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A side-view space exploration game for the browser. You drive a six-wheeled
rover across the surface of a hollow moon under a giant ringed planet,
sample five strange sites — singing crystals, ruined gates, geysers, a
wrecked probe, a listening cave — and bring every sample home to the lander.

Battery and oxygen drain as you drive, hop, scan and weather dust storms.
Charge pylons refill both, so every route east is a decision: push further,
or detour to charge before the storm hits. Each sampled site writes a named
entry into the discovery log.

## Controls

- **A / D** or **← / →** — drive
- **W / ↑ / Space** — hop-thrust
- **Hold E** or **mouse** — scan + drill a site (mouse aims the scan beam)
- **R** — restart the traverse

## Run it

Static files, no build step, no network: serve `game/` with any static
server, or use the bundled one:

```
node serve.ts --port 18102
```

Then open the printed local address in desktop Chrome. Deterministic
screenshot states live at `?shot=cover|drill|storm|return&seed=1`.

## Layout

- `game/index.html`, `game/css/style.css` — page shell
- `game/src/main.js` — game state and rules
- `game/src/terrain.js` — surface height field and scatter
- `game/src/rover.js` — rover driving and drawing
- `game/src/sites.js` — lander, sites and charge pylons
- `game/src/render.js` — sky, ringed giant, ground, storms
- `game/src/hud.js` — resources, mission, discovery log, strip map
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, WebAudio
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json`
- `screenshots/` — real renders of the game (first by name is the cover)

MIT licensed; see `LICENSE`.
