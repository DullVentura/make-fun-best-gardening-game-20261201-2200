// Screenshot presets — one clear job: put the game into a chosen,
// deterministic scene so every screenshot is a real render of the code.
// ?shot=1..4&seed=1 — the driver loads one URL per shot and waits for
// window.__shotReady.
import { newGame } from './state.js';

function setPlot(state, i, cropId, growth, water, fertilized = false) {
  const p = state.plots[i];
  p.tilled = true;
  p.crop = cropId;
  p.growth = growth;
  p.water = water;
  p.dryDays = 0;
  p.withered = false;
  p.fertilized = fertilized;
}

function tillRow(state, from, to) {
  for (let i = from; i <= to; i++) state.plots[i].tilled = true;
}

export function applyShot(shot) {
  // Fresh deterministic state, then stage it.
  const s = newGame(20261201 + shot);
  s.message = '';
  s.messageUntil = 0;
  if (shot === 1) {
    // COVER — Spring Day 3: every growth stage on show, can in hand.
    // v2: all 24 plots planted (v1 left one empty), 6 ripe (v1 had 2),
    // and the sunflower is compost-fed, gold sparkles on show.
    s.day = 3;
    s.weather = 'sunny';
    s.coins = 96;
    s.tool = 'water';
    s.mouse = { x: 668, y: 150, down: false }; // can pours over the ripe tomato
    tillRow(s, 0, 23);
    const plan = [
      ['selada', 1], ['wortel', 0.55], ['tomat', 0.9], ['stroberi', 0.85], ['matahari', 1], ['jagung', 0.45],
      ['selada', 0.7], ['tomat', 1], ['wortel', 0.2], ['terong', 0.6], ['selada', 0.35], ['labu', 1],
      ['stroberi', 0.9], ['labu', 0.85], ['tomat', 0.75], ['wortel', 0.9], ['jagung', 1], ['terong', 0.3],
      ['wortel', 0.65], ['selada', 1], ['matahari', 0.8], ['labu', 0.9], ['stroberi', 0.95], ['tomat', 0.5],
    ];
    plan.forEach((entry, i) => { if (!entry) return; const [crop, g] = entry; setPlot(s, i, crop, g, 50 + ((i * 7) % 35), i === 4); });
    s.seeds = { selada: 4, wortel: 5, tomat: 3, matahari: 2, stroberi: 2, jagung: 3, terong: 2, labu: 1 };
    s.harvest = { selada: 2, wortel: 0, tomat: 3, matahari: 1, stroberi: 1, jagung: 0, terong: 0, labu: 0 };
    s.orders = [
      { crop: 'tomat', qty: 3, pay: 38, done: false },
      { crop: 'selada', qty: 4, pay: 26, done: false },
      { crop: 'wortel', qty: 2, pay: 16, done: false },
    ];
  } else if (shot === 2) {
    // SUMMER — Day 10, rain: lush mature beds, can watering mid-pour.
    s.day = 10;
    s.weather = 'rainy';
    s.coins = 128;
    s.tool = 'water';
    s.mouse = { x: 700, y: 420, down: false };
    tillRow(s, 0, 23);
    const plan = [
      ['tomat', 1], ['tomat', 0.9], ['jagung', 1], ['jagung', 0.8], ['matahari', 1], ['matahari', 0.7],
      ['stroberi', 0.9], ['tomat', 1], ['jagung', 0.95], ['selada', 1], ['terong', 0.85], ['tomat', 0.6],
      ['jagung', 1], ['matahari', 1], ['tomat', 0.75], ['stroberi', 1], ['terong', 1], ['selada', 0.9],
      ['tomat', 0.8], ['jagung', 0.7], ['matahari', 0.9], ['labu', 0.5], ['terong', 0.65], ['stroberi', 0.8],
    ];
    plan.forEach(([crop, g], i) => setPlot(s, i, crop, g, 90, i === 0));
    s.seeds = { selada: 2, wortel: 4, tomat: 5, matahari: 3, stroberi: 1, jagung: 4, terong: 3, labu: 2 };
    s.harvest = { selada: 3, wortel: 2, tomat: 6, matahari: 1, stroberi: 4, jagung: 2, terong: 0, labu: 0 };
    s.orders = [
      { crop: 'jagung', qty: 4, pay: 58, done: false },
      { crop: 'stroberi', qty: 3, pay: 48, done: false },
      { crop: 'tomat', qty: 5, pay: 64, done: true },
    ];
  } else if (shot === 3) {
    // AUTUMN — Day 17: pumpkin patch ripe, baskets full, orders ready.
    s.day = 17;
    s.weather = 'sunny';
    s.coins = 214;
    s.tool = 'harvest';
    s.mouse = { x: 300, y: 480, down: false };
    tillRow(s, 0, 23);
    const plan = [
      ['labu', 1], ['labu', 1], ['labu', 0.8], ['wortel', 1], ['wortel', 1], ['terong', 1],
      ['labu', 0.9], ['terong', 1], ['wortel', 0.7], ['selada', 1], ['labu', 1], ['terong', 0.9],
      ['wortel', 1], ['labu', 0.85], ['terong', 1], ['selada', 0.8], ['wortel', 1], ['labu', 1],
      ['terong', 0.9], ['selada', 1], ['wortel', 0.8], ['labu', 0.7], ['terong', 1], ['selada', 0.9],
    ];
    plan.forEach(([crop, g], i) => setPlot(s, i, crop, g, 55, i === 0));
    s.seeds = { selada: 1, wortel: 6, tomat: 0, matahari: 0, stroberi: 0, jagung: 2, terong: 4, labu: 3 };
    s.harvest = { selada: 5, wortel: 8, tomat: 4, matahari: 2, stroberi: 3, jagung: 4, terong: 6, labu: 2 };
    s.orders = [
      { crop: 'labu', qty: 2, pay: 45, done: false },
      { crop: 'wortel', qty: 6, pay: 48, done: false },
      { crop: 'terong', qty: 4, pay: 58, done: false },
    ];
  } else {
    // WINTER — Day 24: snow on the beds, hardy crops holding on.
    s.day = 24;
    s.weather = 'cloudy';
    s.coins = 268;
    s.tool = 'water';
    s.mouse = { x: 620, y: 240, down: false };
    tillRow(s, 0, 23);
    const plan = [
      ['wortel', 1], ['wortel', 0.8], ['labu', 0.9], ['wortel', 0.6], ['selada', 0.4], ['labu', 0.7],
      ['wortel', 1], ['labu', 1], ['wortel', 0.9], ['terong', 0.5], ['wortel', 0.7], ['labu', 0.6],
      ['wortel', 0.8], ['labu', 0.9], ['wortel', 1], ['selada', 0.3], ['wortel', 0.6], ['labu', 0.8],
      ['wortel', 0.9], ['labu', 0.7], ['wortel', 1], ['terong', 0.4], ['wortel', 0.8], ['labu', 0.9],
    ];
    plan.forEach(([crop, g], i) => setPlot(s, i, crop, g, 45, i === 1));
    s.seeds = { selada: 0, wortel: 8, tomat: 0, matahari: 0, stroberi: 0, jagung: 1, terong: 2, labu: 4 };
    s.harvest = { selada: 4, wortel: 11, tomat: 2, matahari: 1, stroberi: 2, jagung: 3, terong: 5, labu: 4 };
    s.orders = [
      { crop: 'wortel', qty: 6, pay: 48, done: false },
      { crop: 'labu', qty: 3, pay: 67, done: false },
      { crop: 'terong', qty: 4, pay: 58, done: true },
    ];
  }
  return s;
}
