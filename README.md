# Kilnclash — Duel of the Twin Kilns

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/reyxnal/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/reyxnal/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the browser, built for the
make.fun "best two-player fighting game" bounty. Three kiln-yard duelists —
KIRA the Kiln Dancer, BORU the Iron Tortoise and SABLE the Night Heron —
fight best-of-3 rounds across two arenas: the dusk Kiln Yard and the
moonlit Night Kilns. Play local P1-vs-P2 versus on one keyboard or solo
against the CPU. Each fighter has a unique special (KIRA's ember
dash-slash with twin ribbon fans, BORU's armoured kiln charge behind a
layered shield, SABLE's crane dive with a long heron staff), landed
specials and counters trigger named callouts, chained hits build a combo
counter, and hitting a foe during their startup scores a counter-hit bonus.
A super meter under each health bar fills as damage is dealt and taken;
at full meter the unique special becomes a SUPER for 40% more damage.
Blocking drains a guard gauge — empty it and the defender is guard-crushed
into a stun. Frame data (startup/active/recovery) is printed on the
fighter select cards and tracked live by a frame strip during attacks,
and the winner screen reports damage dealt, best combo and counter hits.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network requests; everything is local.

- Mode select: TAB toggles VS CPU / 2 PLAYERS, or click the buttons.
  Q (or the stage buttons) picks the arena; left on auto, the two
  stages alternate each round.
- P1: A/D move, W jump, S block, F jab, G heavy, R rising anti-air,
  H ember bolt, E unique special, double-tap A/D to dash.
- P2: arrow keys move/jump, Down block, `,` jab, `.` heavy, `/` rise,
  Right Shift bolt, `;` unique special, double-tap arrows to dash.
- Every move has a distinct reach and recovery; the HUD shows each
  move's range bar, a live startup/active/recovery frame strip, and
  active attacks flash their arc. The fighter select cards list all
  five moves with mini range bars and printed frame data, and preview
  both stages as thumbnails. Blocking still takes small chip damage, and a hit
  landed during the foe's startup is a counter-hit for bonus damage —
  block heavy attacks to survive, then punish their long recovery.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR`
(or `/output`) and writes `dossier.json` via `buildDossier` from
`vendor/makefun-game.ts`.
