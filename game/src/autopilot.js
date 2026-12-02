// The gardener's autopilot: the same code steers the screenshot scenes and
// the headless win check, so a staged screenshot is a game the autopilot
// really played. It plays one day at a time, in this order: sell, harvest,
// water, clear weeds, till, plant — buying the seeds the plan needs.
//
// Planting plan: labu early (slow, but the season bonus pays), then tomat,
// cabai, and kangkung for quick cash; in the last days only crops that can
// still mature before the season ends.
import { CROP_ORDER, CROPS, GRID, SEASON } from './config.js';

function setCursor(world, col, row) {
  world.state.cursor.col = col;
  world.state.cursor.row = row;
}

function eachPlot(fn) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) fn(col, row);
  }
}

function daysLeft(state) {
  return SEASON.days - state.day;
}

export function phaseSell(world) {
  world.sellAll();
}

export function phaseHarvest(world, limit = 24) {
  let harvested = 0;
  eachPlot((col, row) => {
    if (harvested >= limit) return;
    const plot = world.plotAt(col, row);
    if (plot.crop && plot.crop.growth >= CROPS[plot.crop.type].days) {
      setCursor(world, col, row);
      const before = world.state.stats.harvested;
      world.harvestAt(col, row);
      if (world.state.stats.harvested > before) harvested += 1;
    }
  });
}

export function phaseWater(world) {
  eachPlot((col, row) => {
    const plot = world.plotAt(col, row);
    if (plot.crop && plot.moisture < 2) {
      setCursor(world, col, row);
      world.waterAt(col, row);
    }
  });
}

export function phaseClear(world) {
  eachPlot((col, row) => {
    if (world.plotAt(col, row).weed) {
      setCursor(world, col, row);
      world.clearAt(col, row);
    }
  });
}

export function phaseTill(world) {
  eachPlot((col, row) => {
    const plot = world.plotAt(col, row);
    if (!plot.tilled && !plot.weed && world.state.energy > 6) {
      setCursor(world, col, row);
      world.tillAt(col, row);
    }
  });
}

/**
 * Plant the day's plan. `limit` caps how many plots this call plants, so a
 * screenshot can stop mid-morning with the gardener still at work.
 */
export function phasePlant(world, limit = 24) {
  const state = world.state;
  let planted = 0;
  // What to plant, in order: the slowest crop that still matures wins the
  // season bonus; fast crops fill the days that are left.
  const plan = [];
  const left = daysLeft(state);
  if (left >= 6) plan.push('labu', 'labu', 'labu', 'labu');
  if (left >= 4) plan.push('tomat', 'tomat', 'tomat', 'tomat');
  if (left >= 3) plan.push('cabai', 'cabai', 'cabai', 'cabai');
  plan.push('kangkung', 'kangkung', 'kangkung', 'kangkung', 'kangkung', 'kangkung');
  eachPlot((col, row) => {
    if (planted >= limit || state.energy <= 0 || state.over) return;
    const plot = world.plotAt(col, row);
    if (!plot.tilled || plot.weed || plot.crop) return;
    for (const type of plan) {
      if (state.seeds[type] <= 0) {
        if (state.coins >= CROPS[type].seedPrice && state.energy > 1) world.buySeed(type);
        if (state.seeds[type] <= 0) continue;
      }
      state.seedType = type;
      setCursor(world, col, row);
      const before = state.stats.planted;
      world.plantAt(col, row);
      if (state.stats.planted > before) planted += 1;
      break;
    }
  });
  // Top up seeds for tomorrow while coins allow: keep the fast crop in stock.
  for (const type of ['kangkung', 'cabai', 'tomat']) {
    while (state.seeds[type] < 2 && state.coins >= CROPS[type].seedPrice + 10) world.buySeed(type);
  }
}

/** Play one full day, then sleep. Returns true when the season is over. */
export function playDay(world) {
  phaseSell(world);
  phaseHarvest(world);
  phaseWater(world);
  phaseClear(world);
  phaseTill(world);
  phasePlant(world);
  phaseWater(world);
  world.sleep();
  return world.state.over;
}

/** Play whole days until the season ends (or `maxDays` pass). */
export function playDays(world, maxDays) {
  for (let i = 0; i < maxDays && !world.state.over; i += 1) playDay(world);
}
