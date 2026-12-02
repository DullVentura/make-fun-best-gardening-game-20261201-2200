// Game state — one clear job: create, reset and describe the state.
// Rules live in garden.js / calendar.js; this file only holds the shape.
import { CROPS, START_COINS } from './config.js';
import { makeRng } from './random.js';

export const BED_COUNT = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BED_COUNT * PLOTS_PER_BED;

export function newPlot() {
  return { tilled: false, crop: null, growth: 0, water: 0, dryDays: 0, withered: false, fertilized: false };
}

export function newGame(seed = (Date.now() % 2147483647)) {
  const rng = makeRng(seed);
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) { seeds[c.id] = 0; harvest[c.id] = 0; }
  seeds.selada = 3; seeds.wortel = 3; seeds.tomat = 2; seeds.matahari = 2;
  const state = {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    tool: 'water',
    selectedSeed: 'tomat',
    seeds,
    harvest,
    plots: Array.from({ length: PLOT_COUNT }, () => newPlot()),
    orders: [],
    weather: 'sunny',
    message: 'Welcome to Kebun Pelangi! Hoe a plot, plant a seed, water it.',
    messageUntil: 0,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    over: false,
    win: false,
    dayFlash: 0, // 0..1 overlay strength when a day turns over
    mouse: { x: -1, y: -1, down: false },
    hoverPlot: -1,
    time: 0, // seconds since load, drives idle animation
  };
  // A lively first screen: the first bed is already tilled with two sprouts,
  // so the garden reads as a garden from the first frame.
  for (let i = 0; i < PLOTS_PER_BED; i++) state.plots[i].tilled = true;
  state.plots[0].crop = 'selada'; state.plots[0].growth = 0.55; state.plots[0].water = 70;
  state.plots[1].crop = 'wortel'; state.plots[1].growth = 0.3; state.plots[1].water = 60;
  state.plots[2].crop = 'tomat'; state.plots[2].growth = 0.15; state.plots[2].water = 55;
  state.orders = makeOrders(state);
  return state;
}

export function makeOrders(state) {
  const rng = state.rng;
  const pool = [...CROPS].sort(() => rng() - 0.5).slice(0, 3);
  return pool.map((c) => {
    const qty = 2 + Math.floor(rng() * 3);
    return { crop: c.id, qty, pay: Math.round(qty * c.sell * 1.6), done: false };
  });
}

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / 7));
}

export function dayInSeason(day) {
  return ((day - 1) % 7) + 1;
}

export function totalHarvest(state) {
  return Object.values(state.harvest).reduce((a, b) => a + b, 0);
}
