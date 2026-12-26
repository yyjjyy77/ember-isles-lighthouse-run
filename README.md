# ember-isles-lighthouse-run

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/yyjjyy77/ember-isles-lighthouse-run/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/yyjjyy77/ember-isles-lighthouse-run/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world game: courier Rin crosses Ember Isles on foot and by buggy to collect three sun-crystals — at the Old Windmill, the Stone Circle and the Crystal Cave — and relight the Ember Lighthouse. Three villagers give hints, boars charge if you get close, and the run is scored on crystals, villagers met and time.

## The island

One hand-placed island (3200×2400) ringed by sea and sand: Fisher Village with cottages, a well and a market stall; the Old Windmill turning over its wheat field; a seven-stone circle with humming runes; a snow-capped Crystal Cave; the South Dock with fishing boats and gulls; a lily lake with reeds; pine woods, orchard trees and boulders scattered by seed. Dirt roads link every landmark, and the minimap draws the whole island — roads, lake, landmark pins, crystal markers and a dotted route to your objective, which also marches across the world itself to a bouncing beacon.

## Systems

- **Quest route** — crystals in any order the road takes you; HUD shows the objective, distance in metres, crystal and heart icons, score and travel mode.
- **Two ways to cross** — walk and dash on foot, or take the orange buggy (much faster, Space to boost, dust trail behind).
- **Villagers** — Elder Mara, Fisher Bo and Hermit Sage each have three lines of hints; talking scores.
- **Boars** — wander the meadow, charge when you come close, knock you down a heart; wake in the village at zero.
- **Day and dusk** — dawn title, cloud shadows and birds by day; light the lamp and dusk falls: stars, moon, fireflies, lit cottage windows and twin rotating lighthouse beams.
- **Score** — crystals, villagers met, hearts and a time bonus; best score kept locally. Tiny WebAudio blips, no audio files.

## Run it

```sh
node serve.ts
```

Open http://localhost:8080 in a desktop browser. (ES modules need http, not `file://` — same as the kit starter.)

- **WASD / arrows** — walk. **Click** — walk to that spot.
- **E** — talk to a villager / climb in the buggy / light the lighthouse.
- **F** — get in / out of the buggy. **Space** — dash on foot, boost in the buggy.
- **P** — pause. **M** — mute.

## Layout (kit structure, unchanged)

- `main.ts` — kit entrypoint; copies `game/` + `screenshots/` to the output and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — copied from the kit, byte for byte.
- `game/` — static files only, no network requests: `index.html` and `src/` — `config` (island map, landmarks, roads), `world` (rules and state, no drawing), `render` (the painted island, HUD, minimap, atmosphere), `input`, `random`, `shots` (staged screenshot scenes), `main` (boot and loop).
- `screenshots/` — 4 real renders of the running game (`?shot=start|play|drive|end&seed=1`), 1280×720 JPEG.
- `LICENSE` — MIT (kit starter text, kept as shipped).

## Build the dossier locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
