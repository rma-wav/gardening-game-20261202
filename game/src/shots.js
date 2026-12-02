// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays
// the real rules forward with the same autopilot that the headless check uses,
// so the frame is what a real game looks like and the same seed always gives
// the same frame. The gardener is left mid-watering in the play scene, with
// the can tilted and droplets falling, and the harvest scene keeps ripe beds
// unpicked so every growth stage shows at once.
import { phaseClear, phaseHarvest, phasePlant, phaseSell, phaseTill, phaseWater, playDays } from './autopilot.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

function midMorning(world, plantLimit) {
  // One morning's work: sell, harvest, water, then plant, so the gardener is
  // still at work in the frame and the beds are full.
  phaseSell(world);
  phaseHarvest(world);
  phaseWater(world);
  phaseClear(world);
  phaseTill(world);
  phasePlant(world, plantLimit);
  phaseWater(world);
  world.state.animTick = 12;
}

function startMorning(world) {
  // The cover's morning: pick the ripe kangkung first, sell it at the market
  // (so coins and the seed top-up show), then water, plant and pose.
  phaseHarvest(world);
  phaseSell(world);
  phaseWater(world);
  phaseClear(world);
  phaseTill(world);
  phasePlant(world, 3);
  phaseWater(world);
  world.state.animTick = 12;
}

/** Park the gardener on a plot, can in hand, mid-watering. */
function poseGardener(world) {
  world.state.tool = 'water';
  const state = world.state;
  state.cursor.col = 5;
  state.cursor.row = 3;
  const plot = world.plotAt(5, 3);
  if (plot.crop && plot.moisture < 2) {
    world.waterAt(5, 3);
  } else {
    state.fx = { kind: 'water', col: 5, row: 3, tick: state.animTick };
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playDays(world, 4);
    midMorning(world, 10);
    poseGardener(world);
    return { screen: SCREEN_PLAY, best: world.state.coins };
  }
  if (name === 'harvest') {
    playDays(world, 7);
    // Day 8: work the garden but pick nothing — tonight's growth ripens
    // untouched. Day 9 morning: pick just two ripe beds, so the basket shows
    // produce and the rest of the ripe beds stay standing.
    phaseWater(world);
    phaseClear(world);
    phaseTill(world);
    phasePlant(world, 4);
    phaseWater(world);
    world.sleep();
    phaseHarvest(world, 2);
    phaseWater(world);
    world.state.tool = 'harvest';
    world.state.animTick = 12;
    return { screen: SCREEN_PLAY, best: world.state.coins };
  }
  if (name === 'end') {
    playDays(world, 10);
    const won = world.state.won;
    return { screen: won ? SCREEN_WIN : SCREEN_OVER, best: world.state.coins };
  }
  // start: three days in, title over a garden already growing.
  playDays(world, 3);
  startMorning(world);
  poseGardener(world);
  return { screen: SCREEN_TITLE, best: world.state.coins };
}