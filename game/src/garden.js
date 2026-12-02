// Garden rules — one clear job: beds, plots, and what a day does to them.
// Geometry, actions (till / plant / water / harvest / clear) and the overnight
// growth step all live here so render.js never mutates the garden.
import {
  CROP_BY_ID, CROPS, GOAL_COINS, GROWTH_NEEDS_WATER, RAIN_REFILL,
  WATER_DRAIN_PER_DAY, WATER_PER_POUR, WITHER_DRY_DAYS, YEAR_DAYS,
} from './config.js';
import { BED_COUNT, PLOTS_PER_BED, seasonOf, makeOrders } from './state.js';
import { feedPlot, feedMultiplier } from './feed.js';
import { intIn, pick } from './random.js';

// ---- layout (canvas 1280x720) ----
export const GARDEN = { x: 16, y: 78, w: 864, h: 556 };
export const BED_GAP = 14;

export function bedRect(bed) {
  const bw = (GARDEN.w - BED_GAP) / 2;
  const bh = (GARDEN.h - BED_GAP) / 2;
  const col = bed % 2;
  const row = Math.floor(bed / 2);
  return {
    x: GARDEN.x + col * (bw + BED_GAP),
    y: GARDEN.y + row * (bh + BED_GAP),
    w: bw,
    h: bh,
  };
}

export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const local = index % PLOTS_PER_BED;
  const b = bedRect(bed);
  const pad = 12;
  const cols = 3;
  const rows = 2;
  const pw = (b.w - pad * 2 - 10 * (cols - 1)) / cols;
  const ph = (b.h - pad * 2 - 10 * (rows - 1)) / rows;
  const col = local % cols;
  const row = Math.floor(local / cols);
  return {
    x: b.x + pad + col * (pw + 10),
    y: b.y + pad + row * (ph + 10),
    w: pw,
    h: ph,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < BED_COUNT * PLOTS_PER_BED; i++) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// ---- growth ----
export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.withered) return 4; // withered
  if (plot.growth >= 1) return 3; // ripe
  if (plot.growth >= 0.66) return 2; // growing
  if (plot.growth >= 0.3) return 1; // sprout
  return 0; // seed
}

export function seasonFactor(state, crop) {
  const seasonId = ['spring', 'summer', 'autumn', 'winter'][seasonOf(state.day)];
  if (seasonId === 'winter') return crop.hardy ? 0.8 : 0.45;
  if (crop.season === seasonId) return 1.5;
  return 1;
}

// ---- player actions; each returns a message string ('' = no-op) ----
export function tillPlot(state, i) {
  const p = state.plots[i];
  if (p.tilled) return '';
  p.tilled = true;
  return 'Plot tilled — ready for seed.';
}

export function plantSeed(state, i) {
  const p = state.plots[i];
  if (!p.tilled) return 'Till the plot first (Hoe, key 1).';
  if (p.crop) return 'Something already grows here.';
  const crop = CROP_BY_ID[state.selectedSeed];
  if (!crop) return '';
  if (state.seeds[crop.id] <= 0) return `No ${crop.name} seeds left — buy more in the Seed bag.`;
  state.seeds[crop.id] -= 1;
  p.crop = crop.id;
  p.growth = 0;
  p.water = Math.max(p.water, 20);
  p.dryDays = 0;
  p.withered = false;
  state.stats.planted += 1;
  return `${crop.name} planted. Water it!`;
}

export function waterPlot(state, i) {
  const p = state.plots[i];
  if (!p.tilled) return 'Till the plot first (Hoe, key 1).';
  if (!p.crop) return 'Nothing planted here yet.';
  if (p.withered) return 'Withered — clear it with the Shovel.';
  if (p.water >= 100) return 'Soil is soaked already.';
  p.water = Math.min(100, p.water + WATER_PER_POUR);
  p.dryDays = 0;
  state.stats.watered += 1;
  return 'Splish! Soil drinks it in.';
}

export function harvestPlot(state, i) {
  const p = state.plots[i];
  if (!p.crop) return '';
  if (p.withered) return 'Withered — clear it with the Shovel.';
  if (p.growth < 1) {
    const crop = CROP_BY_ID[p.crop];
    return `${crop.name} is not ripe yet (${Math.floor(p.growth * 100)}%).`;
  }
  const crop = CROP_BY_ID[p.crop];
  const n = intIn(state.rng, crop.yieldMin, crop.yieldMax) + (crop.season === ['spring', 'summer', 'autumn', 'winter'][seasonOf(state.day)] ? 1 : 0);
  state.harvest[crop.id] += n;
  state.stats.harvested += n;
  state.plots[i] = { tilled: true, crop: null, growth: 0, water: Math.max(0, p.water - 10), dryDays: 0, withered: false, fertilized: false };
  return `Harvested ${n} ${crop.name}! Sell them at the Market.`;
}

export function clearPlot(state, i) {
  const p = state.plots[i];
  if (!p.crop && !p.tilled) return '';
  state.plots[i] = { tilled: false, crop: null, growth: 0, water: 0, dryDays: 0, withered: false, fertilized: false };
  return 'Plot cleared.';
}

export function applyTool(state, i) {
  switch (state.tool) {
    case 'hoe': return tillPlot(state, i);
    case 'plant': return plantSeed(state, i);
    case 'water': return waterPlot(state, i);
    case 'harvest': return harvestPlot(state, i);
    case 'shovel': return clearPlot(state, i);
    case 'feed': return feedPlot(state, i);
    default: return '';
  }
}

// ---- market ----
export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return '';
  if (state.coins < crop.cost) return `Need ${crop.cost} coins for ${crop.name} seed.`;
  state.coins -= crop.cost;
  state.seeds[cropId] += 1;
  return `Bought 1 ${crop.name} seed.`;
}

export function sellCrop(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop || state.harvest[cropId] <= 0) return '';
  const n = state.harvest[cropId];
  const coins = n * crop.sell;
  state.harvest[cropId] = 0;
  state.coins += coins;
  state.stats.earned += coins;
  state.stats.sold += n;
  return `Sold ${n} ${crop.name} for ${coins} coins.`;
}

export function deliverOrder(state, oi) {
  const o = state.orders[oi];
  if (!o || o.done) return '';
  if (state.harvest[o.crop] < o.qty) return `Need ${o.qty} ${CROP_BY_ID[o.crop].name} — you have ${state.harvest[o.crop]}.`;
  state.harvest[o.crop] -= o.qty;
  state.coins += o.pay;
  state.stats.earned += o.pay;
  o.done = true;
  return `Order delivered! +${o.pay} coins.`;
}

// ---- the day turns over ----
export function endDay(state) {
  if (state.over) return 'The year is over — press R to play again.';
  const seasonId = ['spring', 'summer', 'autumn', 'winter'][seasonOf(state.day)];
  const rainy = state.weather === 'rainy';
  for (const p of state.plots) {
    if (!p.crop || p.withered) continue;
    const crop = CROP_BY_ID[p.crop];
    if (rainy) p.water = Math.min(100, p.water + RAIN_REFILL);
    if (p.water >= GROWTH_NEEDS_WATER) {
      p.growth = Math.min(1, p.growth + (1 / crop.days) * seasonFactor(state, crop) * (p.fertilized ? feedMultiplier() : 1));
      p.dryDays = 0;
    } else {
      p.dryDays += 1;
      if (p.dryDays >= WITHER_DRY_DAYS) p.withered = true;
    }
    p.water = Math.max(0, p.water - WATER_DRAIN_PER_DAY);
  }
  // New weather for the coming day.
  state.weather = pick(state.rng, ['sunny', 'sunny', 'cloudy', 'cloudy', 'rainy']);
  state.day += 1;
  state.dayFlash = 1;
  if (state.day % 3 === 0) state.orders = makeOrders(state);
  if (state.day > YEAR_DAYS) {
    state.over = true;
    state.win = state.coins >= GOAL_COINS;
    return state.win
      ? `Harvest Festival! ${state.coins} coins — the year is yours!`
      : `Season's end: ${state.coins} coins of ${GOAL_COINS} needed. Press R to try again.`;
  }
  const nextSeason = ['Spring', 'Summer', 'Autumn', 'Winter'][seasonOf(state.day)];
  return `Day ${state.day} — ${nextSeason}. ${rainy ? 'Rain watered every bed.' : 'The sun is up.'}`;
}

