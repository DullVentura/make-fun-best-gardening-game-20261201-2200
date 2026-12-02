// KEBUN PELANGI — tuning: crops, seasons, economy.
// One clear job: every number the game balances lives here, nowhere else.

// A year is 28 days: 4 seasons of 7 days.
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = 28;
export const GOAL_COINS = 300;
export const START_COINS = 40;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fce6e', sky: ['#aee3f5', '#d8f3c0'], soil: '#7a5230', accent: '#ff8fb3', blurb: 'Soft rain, quick sprouts.' },
  { id: 'summer', name: 'Summer', color: '#f2c14e', sky: ['#8fd0f2', '#ffe9a8'], soil: '#6e4a26', accent: '#ff5d3a', blurb: 'Long sun, thirsty soil.' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: ['#f2c98f', '#f7ddb0'], soil: '#5f3d20', accent: '#c96a1e', blurb: 'Cool nights, fat harvests.' },
  { id: 'winter', name: 'Winter', color: '#9fc4e8', sky: ['#c3d9ee', '#eef4fb'], soil: '#4e3a28', accent: '#7fb2e5', blurb: 'Snow sleeps on the beds.' },
];

// Crops: different schedules pay off differently, and each season rewards its own.
// days = days to mature at growth 1.0. yield = harvest count. season = favoured season.
export const CROPS = [
  { id: 'selada',    name: 'Lettuce',    days: 1, cost: 2, sell: 4,  yieldMin: 2, yieldMax: 3, season: 'spring', hardy: false, leaf: '#7ed957', fruit: '#a8e063', shape: 'leafy' },
  { id: 'wortel',    name: 'Carrot',     days: 2, cost: 2, sell: 5,  yieldMin: 2, yieldMax: 3, season: 'autumn', hardy: true,  leaf: '#4da34d', fruit: '#ff8c42', shape: 'root' },
  { id: 'tomat',     name: 'Tomato',     days: 3, cost: 3, sell: 8,  yieldMin: 2, yieldMax: 3, season: 'summer', hardy: false, leaf: '#3e8e41', fruit: '#e63946', shape: 'round' },
  { id: 'matahari',  name: 'Sunflower',  days: 3, cost: 3, sell: 7,  yieldMin: 1, yieldMax: 2, season: 'summer', hardy: false, leaf: '#4da34d', fruit: '#ffc300', shape: 'flower' },
  { id: 'stroberi',  name: 'Strawberry', days: 4, cost: 4, sell: 10, yieldMin: 2, yieldMax: 4, season: 'spring', hardy: false, leaf: '#2f7d32', fruit: '#ff4d6d', shape: 'berry' },
  { id: 'jagung',    name: 'Corn',       days: 4, cost: 4, sell: 9,  yieldMin: 2, yieldMax: 3, season: 'summer', hardy: false, leaf: '#5aa843', fruit: '#ffd60a', shape: 'tall' },
  { id: 'terong',    name: 'Eggplant',   days: 4, cost: 4, sell: 9,  yieldMin: 2, yieldMax: 3, season: 'autumn', hardy: false, leaf: '#3e6b34', fruit: '#7b2fbe', shape: 'round' },
  { id: 'labu',      name: 'Pumpkin',    days: 5, cost: 6, sell: 14, yieldMin: 1, yieldMax: 2, season: 'autumn', hardy: true,  leaf: '#2f6b2f', fruit: '#ff7b00', shape: 'big' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'hoe',     name: 'Hoe',      key: '1', hint: 'Till' },
  { id: 'plant',   name: 'Plant',    key: '2', hint: 'Plant' },
  { id: 'water',   name: 'Watering can', key: '3', hint: 'Water +40' },
  { id: 'harvest', name: 'Harvest',  key: '4', hint: 'Pick' },
  { id: 'shovel',  name: 'Shovel',   key: '5', hint: 'Clear' },
  { id: 'feed',    name: 'Compost',  key: '6', hint: 'Feed 2x' },
];

export const FEED_COST = 3; // coins per plot: compost doubles tomorrow's growth
export const FEED_GROWTH_MULT = 2; // fed plots grow this much faster overnight

export const WATER_PER_POUR = 40;
export const WATER_DRAIN_PER_DAY = 25;
export const RAIN_REFILL = 60;
export const GROWTH_NEEDS_WATER = 25; // moisture below this: no growth that day
export const WITHER_DRY_DAYS = 2;     // dry days in a row before a crop withers

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy' };
