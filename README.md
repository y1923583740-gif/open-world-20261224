[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/y1923583740-gif/open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/y1923583740-gif/open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# Ember Vale — The Lantern Road

A complete open-world game in the browser. The vale of Emberwick has gone
dark: gather ember shards for Mira the Lantern-Keeper, drive off the thorn
wolves, light the three beacons, and face the Thorn Warden at the shrine
before dawn.

![Emberwick Village, where the road begins](screenshots/1-village.jpg)

## The world

- **One connected vale, 3400 × 2500** — Emberwick Village, Gullwing Port,
  Pinewatch Tower, the Old Mill Bridge, Frostmere Lake, the Sunken Chapel
  and the Thorn Shrine, joined by roads you can actually follow.
- **A route, always** — a golden dotted route leads to your current
  objective, the minimap tracks you live, and **M** opens a parchment map
  with every landmark and the red route across the vale.
- **Cross it your way** — on foot with a stamina sprint, swimming
  Frostmere slowly, or riding your horse (F) at a gallop.
- **A living day** — a full day/night cycle in three and a half minutes:
  lit windows, fireflies, your lantern glow, passing rain showers.
- **A quest road** — five chapters with named NPCs who talk, wander and
  remember the story: shards to collect, wolves to fight, beacons to
  light, a boss with a health bar at the shrine.
- **Combat and care** — sword swings with knockback, biting wolves,
  heart and coin drops, potions (Q), coins, and a forgiving wake-up in
  the village if you fall.
- **Save your journey** — C saves position, quest, shards and beacons to
  local storage; the game resumes where you left it.
- **All synthesized** — every sprite is drawn in code and every sound is
  generated with WebAudio. No network requests, no assets.

![The parchment map: landmarks and the red route](screenshots/2-map.jpg)

![Night ride: first beacon lit, wolves on the road](screenshots/3-beacon-night.jpg)

![The Thorn Warden at the shrine](screenshots/4-warden.jpg)

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Shift | Sprint / gallop (stamina) |
| Space / J / click | Sword |
| E | Talk, light a beacon |
| F | Mount / dismount horse |
| M | Parchment map |
| Q | Drink a potion |
| C | Save journey |
| Touch buttons | Move, sword, talk, map |

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then open http://localhost:8080
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.
