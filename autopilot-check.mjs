// Headless proof that Kebun Senja can be won: the same autopilot that steers
// the screenshot scenes plays the real rules in Node, seed by seed, and prints
// the win numbers. Run: `node autopilot-check.mjs [seeds...]` (default: seeds
// 1-5). Exits non-zero when any seed fails to win, so a failing game cannot
// ship. Determinism is checked by running each seed twice and comparing the
// per-seed digest.
import { createHash } from 'node:crypto';
import { createWorld } from './game/src/world.js';
import { playDays } from './game/src/autopilot.js';
import { SEASON } from './game/src/config.js';

const seeds = process.argv.slice(2).map(Number).filter(Number.isInteger);
if (seeds.length === 0) seeds.push(1, 2, 3, 4, 5);

let failed = false;

for (const seed of seeds) {
  const digests = [];
  let final = null;
  for (let run = 0; run < 2; run += 1) {
    const world = createWorld(seed);
    const digest = createHash('sha256');
    playDays(world, SEASON.days);
    const s = world.state;
    digest.update(JSON.stringify([
      s.day, s.coins, s.energy, s.can, s.weather,
      s.plots.map((p) => [p.tilled, p.crop ? p.crop.type : '', p.crop ? p.crop.growth : 0, p.moisture, p.weed]),
      s.seeds, s.produce, s.stats,
    ]));
    digests.push(digest.digest('hex').slice(0, 16));
    final = s;
  }
  const deterministic = digests[0] === digests[1];
  const won = final.won;
  console.log([
    `seed=${seed}`,
    won ? 'WON' : 'LOST',
    `day=${final.day}`,
    `coins=${final.coins}`,
    `target=${SEASON.targetCoins}`,
    `planted=${final.stats.planted}`,
    `harvested=${final.stats.harvested}`,
    `sold=${final.stats.sold}`,
    `earned=${final.stats.earned}`,
    `watered=${final.stats.watered}`,
    `digest=${digests[0]}`,
    deterministic ? 'deterministic' : 'NON-DETERMINISTIC',
  ].join(' '));
  if (!won || !deterministic) failed = true;
}

if (failed) {
  console.error('autopilot-check: at least one seed did not win or was not deterministic');
  process.exitCode = 1;
} else {
  console.log(`autopilot-check: all ${seeds.length} seeds won, deterministic`);
}
