# Inkfall — The Drowned Archive

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/0xzunid/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/0xzunid/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete, original roguelike deckbuilder that plays offline in a desktop
browser. You are the Tide-Cartographer, climbing nine rooms of a flooded
library: pick your road on the room map, fight creatures whose **intent
bubbles** telegraph their next move, add a card after every victory, rest to
heal or upgrade, shop, gamble on mystery rooms, collect relics — and face
**the Flood itself** at the top.

Built for the make.fun bounty
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600).

## Play

Serve the folder with any static server and open `game/index.html`:

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network requests, no tracking scripts. Canvas primitives
and WebAudio synth only — every file the game loads lives under `game/`.

## How it plays

- **Battle:** 3 Energy and a hand of 5 each turn. Click a card (or press
  1–9), then click the enemy it should hit. Enter ends the turn.
- **Statuses:** Scorch burns at end of turn, Chill weakens attacks,
  Exposed means +50% damage taken, Might adds damage to every hit,
  Block absorbs the next hits. Powers stay for the whole battle.
- **The map:** battle / elite (relic) / rest / shop / mystery / relic rooms
  branch upward; the last rest sits before the boss. Every run shuffles a
  new map, rewards and relics from its seed (`?seed=123` to replay one).
- **Deckbuilding:** 26 cards across common/uncommon/rare, every card
  upgradeable, plus 8 relics and 3 mystery events with real trade-offs.
- Keys: 1–9 cards, ←/→ target, Enter/E end turn, D deck, M mute, Esc close.

## Source layout

| File | Job |
| --- | --- |
| `game/src/config.js` | every card, enemy, relic and event as data |
| `game/src/world.js` | DOM-free rules: map, battles, intents, rewards |
| `game/src/render.js` | all drawing: cards, creatures, map, screens |
| `game/src/input.js` | mouse/keyboard → named actions |
| `game/src/audio.js` | WebAudio synth effects and drone |
| `game/src/random.js` | seeded PRNG |
| `game/src/shots.js` | screenshot staging scenes |
| `game/src/main.js` | boot, action dispatch, combat floaters |
| `main.ts` | hands the game in (copies `game/` + `screenshots/`, writes the dossier) |
| `vendor/makefun-game.ts` | the kit's dossier library, unchanged |

MIT licensed. Screenshots in `screenshots/` are real renders of the game.
