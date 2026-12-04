# EMBER REACH

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/zaidanainunn/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/zaidanainunn/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A deep-space survey expedition in pure HTML5 + JavaScript — no assets, no network, no build step. Fly the survey skiff SSV KESTREL across the Ashen Reach and chart all nine named sites before the fuel runs out.

- **9 named sites, 1 route decision per leg**: every burn costs fuel and days — the chart prices each leg before you fly it (distance, fuel cost, days, fuel after, yield, hazard).
- **Scan answers**: spend 2 fuel mid-flight to learn a site's yield and hazard before you arrive.
- **Salvage changes the ship**: discoveries fit modules that rewrite the rules — ION SCOOP (-25% fuel burn), SURVEY ARRAY (+50% scan range), SHIELD WEAVE (hazard damage halved).
- **The map rewards going far**: the Ancient Beacon stays locked until 2 relics are recovered, and Vesta Gate refuels +30 on every return — the hub the whole route plan turns on.
- **Drift is real**: thrust accelerates, nothing brakes but thrust — brake early or overshoot the site.
- **Expedition receipt**: sites charted, relics, alloy, data, fuel left, days out, scans, discoveries, modules fitted, legs flown — graded S to D.
- **One look**: deep-space indigo with a single ember-orange accent; cyan is reserved for scans.

## Play

```sh
node serve.ts
# open http://127.0.0.1:8080
```

Click a site or press ← → to select, Enter to burn for it. WASD / arrows thrust in flight, F scans the target (2 fuel), R returns to base from the chart.

## Build

`main.ts` (Node 22) copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entry for the [make.fun "Make the best space exploration game" bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
