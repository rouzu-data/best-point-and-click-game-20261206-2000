# The Lantern of Hollowmere

[![make.fun best point and click game](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![make.fun rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/rouzu-data/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![make.fun reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/rouzu-data/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)

**An original atmospheric point-and-click mystery, painted entirely in code.**

Mara Vell comes home to Hollowmere to find the lighthouse dark for the third
night. Nessa the fishmonger keeps the only lamp on the docks. Keeper Orin has
shut himself in the tower with a journal he cannot finish. The tide is keeping
something, and the Vigil is the only light that can call it back.

![The Lantern of Hollowmere — cover](screenshots/01-cover.png)

## Play

The game is static files: no build step, no assets, no network. Serve `game/`
with any static file server, or play the hosted entry on make.fun.

```sh
cd game
python -m http.server 8080
```

Then open <http://localhost:8080>. (Any static server works; only `game/`
needs to be served.)

### Controls

| Input | Action |
| --- | --- |
| Mouse | Click the ground to walk; hover a lit hotspot to read its action; click to use it |
| Arrow keys / WASD | Walk |
| Tab | Cycle the scene's hotspots |
| Enter / Space | Interact with the focused hotspot |
| 1–4 | Lift an inventory object; press another number to combine |
| H / M / Esc | Help, mute, close or put an object down |

## The mystery

- Three painted scenes: the dusk harbour, the lighthouse stair, the lamp room.
- Five usable hotspots per scene, each with its own cursor verb and hover glow.
- Story-gated puzzles: Nessa's trust, Orin's journal, the salt-glass lens,
  moonwire wick and the warded lantern.
- Two NPCs who remember how you treated them, and dialogue worth re-reading.
- A procedural Web Audio score: surf, wind, bell, paper, ticking lens and the
  beacon's chord. No audio files.

## Built by hand, drawn by code

Every pixel is canvas drawing and every sound is Web Audio synthesis. The
source is split by job:

| File | Job |
| --- | --- |
| `game/scene-painter.js` | Paints the harbour, stair and lamp room, characters, weather and hotspot cues |
| `game/puzzle-engine.js` | World state, inventory, combination, dialogue memory and scene transitions |
| `game/story-data.js` | Scenes, hotspots, items, dialogue trees, lore and narration |
| `game/game-controller.js` | Pointer and keyboard input, walking, cursor, dialogue and inventory UI |
| `game/audio-synth.js` | Procedural ambience and interaction sounds |
| `main.ts` | Copies the game and screenshots to the output tree and writes `dossier.json` |

The vendored `vendor/makefun-game.ts` is the kit's dossier library, unchanged.

## Hand-in

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` uses Node 22's standard library only. It copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
`buildDossier`.

## License

MIT — see [LICENSE](LICENSE).
