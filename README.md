# Kilnclash — Duel of the Twin Kilns

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/reyxnal/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/reyxnal/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the browser, built for the
make.fun "best two-player fighting game" bounty. Three kiln-yard duelists —
KIRA the Kiln Dancer, BORU the Iron Tortoise and SABLE the Night Heron —
fight best-of-3 rounds in a dusk courtyard between twin kilns.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network requests; everything is local.

- Mode select: TAB toggles VS CPU / 2 PLAYERS, or click the buttons.
- P1: A/D move, W jump, S block, F jab, G heavy, R rising anti-air,
  H ember bolt, double-tap A/D to dash.
- P2: arrow keys move/jump, Down block, `,` jab, `.` heavy, `/` rise,
  Right Shift bolt, double-tap arrows to dash.
- Every move has a distinct reach and recovery; the HUD shows each
  move's range bar, and active attacks flash their reach arc.
  Block heavy attacks to survive, then punish their long recovery.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR`
(or `/output`) and writes `dossier.json` via `buildDossier` from
`vendor/makefun-game.ts`.
