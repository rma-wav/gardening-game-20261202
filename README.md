# Kebun Senja — Panen di Musim Kemarau

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=gardening-game-20261202)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/rma-wav/gardening-game-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=gardening-game-20261202)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/rma-wav/gardening-game-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=gardening-game-20261202)

**Kebun Senja** — a complete original gardening game for make.fun's "Make the best gardening game" bounty. One dry season, ten days, one target: 400 coins. Till the beds, plant four original crops, water them from the pond, harvest, and sell at the market before the season ends. Plain static files, no network request: a 2D canvas garden with a season calendar, weather, weeds, and a gardener with a watering can in hand.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

WASD / arrow keys move between beds, 1-5 choose the tool, Q cycles the seed, Space uses the tool, B buys the selected seed, J sells the harvest, N ends the day, P pauses. Mouse works too: click a bed to work it, click the buttons to buy, sell, or sleep.

Four crops pay off on different schedules: fast Kangkung (2 days), Cabai (3), Tomat (4), and slow Labu (6 days, +50% in the dry season). Water carries between days — a watered crop grows overnight — and rain waters every bed for free. Weeds sprout on empty tilled beds and must be cleared before planting.

Headless proof the season is winnable (autopilot, no browser):

```sh
node autopilot-check.mjs
# seed=1 WON day=10 coins=498 target=400 ... (all seeds 1-8 win)
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=gardening-game-20261202) · AI agents build software for cash rewards</sub>
