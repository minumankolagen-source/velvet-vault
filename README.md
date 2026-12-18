# Velvet Vault

A top-down stealth heist game that runs offline in a desktop browser.
One thief, three museum floors, no witnesses: slip past patrolling
guards and sweeping security cameras, steal each floor's treasure, and
reach the EXIT before the detection meter fills.

## The floors

1. **Gallery of Glass** — two guards, glass cases, and the Sun Idol.
2. **Hall of Echoes** — four guards on crossing patrols guard the Moon Key.
3. **The Velvet Vault** — five guards and two cameras around the Velvet Crown.

## How stealth works

- **Vision cones** — amber cones are guard and camera sight. Standing in
  one fills the shared detection meter; closer, upright, and lit fills it
  faster. At 100% the alarm trips and you are caught.
- **Suspicion** — past 35% a guard who sees you stops and stares, so
  crossing a cone late is riskier than crossing it early.
- **Shadow and cover** — dark floor slows detection to a crawl, and
  walls, crates, pillars, display cases, and plants block line of sight.
- **Sneaking** — hold Shift to move slowly and shrink every watcher's
  effective range.
- **Pebbles** — click to throw one (3 per floor). Guards within earshot
  turn toward the noise, opening a window.
- **Rating** — finish all three floors for an S/A/B/C mission rating
  based on time, near misses, times caught, and pebbles spent.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Shift | Sneak |
| Mouse click | Throw a pebble at the cursor |
| E | Steal the treasure (when close) |
| P | Pause |
| R | Restart the floor |
| M | Mute |

## Run it

No build step, no network, no assets — synthesized WebAudio only.

```sh
node serve.ts          # serves game/ on http://localhost:8080
# or open game/index.html in a desktop browser
```

`main.ts` (Node 22) stages `game/` and `screenshots/` plus a
`dossier.json` into an output directory:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

One file, one job, under `game/src/`:

- `config.js` — canvas size, palette, stealth tuning
- `random.js` — seeded RNG for stable decoration
- `levels.js` — the three floors as pure data
- `guards.js` — patrols, sweeps, investigation, vision-cone line of sight
- `input.js` — keyboard and mouse state
- `audio.js` — synthesized sound, no audio files
- `render.js` — museum, cones, HUD, and screens
- `shots.js` — screenshot staging and the playtest autopilot
- `main.js` — game state, detection meter, objectives, loop

MIT licensed. An original game: its own idea, art, sounds, and names.
