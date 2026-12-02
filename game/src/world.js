// Kebun Senja's rules and state, with no drawing and no browser in it: the
// garden beds, the crops and their growth, water and soil that carry between
// days, the seed and harvest inventory, the market, the season calendar and
// the weather. Every action costs 1 energy; a day ends when the gardener
// sleeps, and the night grows every watered crop by one stage.
//
// Win: reach the season's coin target before the last day ends.
// Lose: the season ends below the target.
//
// The world is deterministic per seed: reset() re-seeds the generator, so the
// same seed always builds the same world — in the browser, in the headless
// check, on a restart after game over — and a staged screenshot is the world
// the check won.
import { CAN_CAPACITY, CROP_ORDER, CROPS, ENERGY_PER_DAY, GRID, SEASON } from './config.js';
import { createRandom } from './random.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_SLEEP = 16;
export const EVENT_WIN = 32;
export const EVENT_OVER = 64;
export const EVENT_TILL = 128;
export const EVENT_CLEAR = 256;
export const EVENT_BUY = 512;
export const EVENT_FAIL = 1024;

const WEED_CHANCE = 0.15;

function emptySeeds() {
  const seeds = {};
  for (const type of CROP_ORDER) seeds[type] = 0;
  return seeds;
}

export function createWorld(seed) {
  let random = createRandom(seed);
  const state = {
    day: 1,
    coins: 40,
    energy: ENERGY_PER_DAY,
    can: CAN_CAPACITY,
    weather: 'cerah',
    weatherLog: [],
    plots: [],
    seeds: emptySeeds(),
    produce: emptySeeds(),
    cursor: { col: 0, row: 0 },
    tool: 'water',
    seedType: 'kangkung',
    won: false,
    over: false,
    message: '',
    fx: null,
    animTick: 0,
    decor: [],
    stats: { planted: 0, harvested: 0, watered: 0, earned: 0, sold: 0, tilled: 0 },
  };

  function plotAt(col, row) {
    return state.plots[row * GRID.cols + col];
  }

  function rollWeather() {
    const r = random();
    if (r < 0.6) return 'cerah';
    if (r < 0.75) return 'berawan';
    return 'hujan';
  }

  function init() {
    random = createRandom(seed);
    state.day = 1;
    state.coins = 40;
    state.energy = ENERGY_PER_DAY;
    state.can = CAN_CAPACITY;
    state.weather = rollWeather();
    state.weatherLog = [state.weather];
    state.plots = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) {
        // The first two rows start tilled, ready to plant; the rest wait for the hoe.
        state.plots.push({ tilled: row < 2, crop: null, moisture: 0, weed: false });
      }
    }
    state.seeds = emptySeeds();
    state.seeds.kangkung = 6;
    state.seeds.cabai = 3;
    state.seeds.tomat = 2;
    state.seeds.labu = 1;
    state.produce = emptySeeds();
    state.cursor = { col: 0, row: 0 };
    state.tool = 'water';
    state.seedType = 'kangkung';
    state.won = false;
    state.over = false;
    state.message = 'Selamat pagi! Tanam benih, siram, dan panen sebelum musim berakhir.';
    state.fx = null;
    state.animTick = 0;
    state.decor = [];
    for (let i = 0; i < 26; i += 1) {
      state.decor.push({
        x: random() * 1280, y: 600 + random() * 180,
        kind: random() < 0.5 ? 'flower' : 'pebble', hue: random(),
      });
    }
    state.stats = { planted: 0, harvested: 0, watered: 0, earned: 0, sold: 0, tilled: 0 };
  }

  function spendEnergy() {
    if (state.energy <= 0) {
      state.message = 'Energi habis! Tidur untuk memulihkan energi (N).';
      return false;
    }
    state.energy -= 1;
    return true;
  }

  function checkWin() {
    if (!state.won && state.coins >= SEASON.targetCoins) {
      state.won = true;
      state.over = true;
      state.message = `Panen raya! ${state.coins} koin — target ${SEASON.targetCoins} tercapai!`;
      return EVENT_WIN;
    }
    return 0;
  }

  function tillAt(col, row) {
    const plot = plotAt(col, row);
    if (plot.tilled) { state.message = 'Bedengan ini sudah dicangkul.'; return EVENT_FAIL; }
    if (plot.weed) { state.message = 'Bersihkan gulma dulu.'; return EVENT_FAIL; }
    if (!spendEnergy()) return EVENT_FAIL;
    plot.tilled = true;
    state.stats.tilled += 1;
    state.fx = { kind: 'till', col, row, tick: state.animTick };
    state.message = 'Bedengan siap ditanami.';
    return EVENT_TILL;
  }

  function plantAt(col, row) {
    const plot = plotAt(col, row);
    const type = state.seedType;
    if (!plot.tilled) { state.message = 'Cangkul dulu bedengan ini (alat 1).'; return EVENT_FAIL; }
    if (plot.weed) { state.message = 'Bersihkan gulma dulu.'; return EVENT_FAIL; }
    if (plot.crop) { state.message = 'Sudah ada tanaman di sini.'; return EVENT_FAIL; }
    if (state.seeds[type] <= 0) { state.message = `Benih ${CROPS[type].name} habis — beli di toko (B).`; return EVENT_FAIL; }
    if (!spendEnergy()) return EVENT_FAIL;
    state.seeds[type] -= 1;
    plot.crop = { type, growth: 0 };
    plot.moisture = 0;
    state.stats.planted += 1;
    state.fx = { kind: 'plant', col, row, tick: state.animTick };
    state.message = `${CROPS[type].name} ditanam — panen dalam ${CROPS[type].days} hari bila disiram.`;
    return EVENT_PLANT;
  }

  function waterAt(col, row) {
    const plot = plotAt(col, row);
    if (!plot.crop) { state.message = 'Tidak ada tanaman untuk disiram.'; return EVENT_FAIL; }
    if (plot.moisture >= 2) { state.message = 'Tanah ini sudah basah.'; return EVENT_FAIL; }
    if (state.can <= 0) {
      // Refilling the can at the pond costs the energy; the watering itself
      // is free, so the can — not energy — limits how much gets watered.
      if (!spendEnergy()) return EVENT_FAIL;
      state.can = CAN_CAPACITY;
      state.message = 'Kaleng diisi ulang di kolam.';
      return EVENT_WATER;
    }
    state.can -= 1;
    plot.moisture = 2;
    state.stats.watered += 1;
    state.fx = { kind: 'water', col, row, tick: state.animTick };
    state.message = 'Disiram — tanaman akan tumbuh malam ini.';
    return EVENT_WATER;
  }

  function harvestAt(col, row) {
    const plot = plotAt(col, row);
    if (!plot.crop) { state.message = 'Tidak ada yang bisa dipanen.'; return EVENT_FAIL; }
    if (plot.crop.growth < CROPS[plot.crop.type].days) {
      state.message = `${CROPS[plot.crop.type].name} belum matang (${plot.crop.growth}/${CROPS[plot.crop.type].days}).`;
      return EVENT_FAIL;
    }
    if (!spendEnergy()) return EVENT_FAIL;
    const type = plot.crop.type;
    state.produce[type] += 1;
    plot.crop = null;
    plot.moisture = 0;
    state.stats.harvested += 1;
    state.fx = { kind: 'harvest', col, row, tick: state.animTick };
    state.message = `${CROPS[type].name} dipanen! Jual di pasar (J) untuk koin.`;
    return EVENT_HARVEST;
  }

  function clearAt(col, row) {
    const plot = plotAt(col, row);
    if (!plot.weed) { state.message = 'Tidak ada gulma di sini.'; return EVENT_FAIL; }
    if (!spendEnergy()) return EVENT_FAIL;
    plot.weed = false;
    state.fx = { kind: 'clear', col, row, tick: state.animTick };
    state.message = 'Gulma dibersihkan.';
    return EVENT_CLEAR;
  }

  /** Apply the selected tool at the cursor. Returns event flags. */
  function act() {
    if (state.over) return 0;
    const { col, row } = state.cursor;
    if (state.tool === 'till') return tillAt(col, row);
    if (state.tool === 'plant') return plantAt(col, row);
    if (state.tool === 'water') return waterAt(col, row);
    if (state.tool === 'harvest') return harvestAt(col, row);
    return clearAt(col, row);
  }

  function buySeed(type) {
    if (state.over) return 0;
    const price = CROPS[type].seedPrice;
    if (state.coins < price) {
      state.message = `Koin tidak cukup untuk benih ${CROPS[type].name} (${price}).`;
      return EVENT_FAIL;
    }
    state.coins -= price;
    state.seeds[type] += 1;
    state.message = `Beli 1 benih ${CROPS[type].name} (${price} koin).`;
    return EVENT_BUY;
  }

  /** Sell every harvested crop at market prices; returns { total, count }. */
  function sellProduce() {
    let total = 0;
    let count = 0;
    for (const type of CROP_ORDER) {
      const n = state.produce[type];
      if (n > 0) {
        total += Math.round(n * CROPS[type].sellPrice * (1 + CROPS[type].bonus));
        count += n;
        state.produce[type] = 0;
      }
    }
    if (count > 0) {
      state.coins += total;
      state.stats.earned += total;
      state.stats.sold += count;
    }
    return { total, count };
  }

  function sellAll() {
    if (state.over) return 0;
    const { total, count } = sellProduce();
    if (count === 0) {
      state.message = 'Belum ada panen untuk dijual.';
      return EVENT_FAIL;
    }
    state.message = `Terjual ${count} panen — +${total} koin!`;
    return EVENT_SELL | checkWin();
  }

  /** End the day: rain waters, watered crops grow, weeds sprout, next day rolls in. */
  function sleep() {
    if (state.over) return 0;
    const rain = state.weather === 'hujan';
    for (const plot of state.plots) {
      if (rain) plot.moisture = 2;
      if (plot.crop && plot.moisture > 0) {
        plot.crop.growth = Math.min(CROPS[plot.crop.type].days, plot.crop.growth + 1);
        plot.moisture -= 1;
      }
      if (!plot.crop && plot.tilled && !plot.weed && random() < WEED_CHANCE) plot.weed = true;
    }
    state.fx = null;
    if (state.day >= SEASON.days) {
      // The last market day: whatever is still in the basket sells, so the
      // final harvest counts toward the target.
      const last = sellProduce();
      state.over = true;
      const won = state.coins >= SEASON.targetCoins;
      state.won = won;
      state.message = won
        ? `Musim selesai — ${state.coins} koin, target tercapai!`
        : `Musim selesai — ${state.coins} koin dari target ${SEASON.targetCoins}. Coba lagi!`;
      return EVENT_SLEEP | (won ? EVENT_WIN : EVENT_OVER);
    }
    state.day += 1;
    state.weather = rollWeather();
    state.weatherLog.push(state.weather);
    state.energy = ENERGY_PER_DAY;
    state.can = CAN_CAPACITY;
    state.message = rain
      ? `Hari ${state.day} — hujan semalam menyiram semua bedengan.`
      : `Hari ${state.day} — pagi yang cerah di kebun.`;
    return EVENT_SLEEP;
  }

  function moveCursor(dCol, dRow) {
    state.cursor.col = Math.min(GRID.cols - 1, Math.max(0, state.cursor.col + dCol));
    state.cursor.row = Math.min(GRID.rows - 1, Math.max(0, state.cursor.row + dRow));
  }

  init();
  return {
    state,
    reset: init,
    plotAt,
    act,
    tillAt,
    plantAt,
    waterAt,
    harvestAt,
    clearAt,
    buySeed,
    sellAll,
    sleep,
    moveCursor,
    checkWin,
  };
}
