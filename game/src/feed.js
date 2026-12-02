// Feed rules — one clear job: compost, the sixth tool.
// v1 left every plot's `fertilized` flag dead (set nowhere, read only as a
// 1.25x multiplier in the overnight step). v2 wires it up: the Compost tool
// spends coins to feed one planted plot, and that plot grows twice as fast
// overnight. The choice is real: feed now for a faster harvest, or save the
// coins for seeds and let the season do the work.
import { FEED_COST, FEED_GROWTH_MULT } from './config.js';

export function feedCost() {
  return FEED_COST;
}

export function feedMultiplier() {
  return FEED_GROWTH_MULT;
}

// Feed one plot. Returns a message string ('' = no-op, never charged).
export function feedPlot(state, i) {
  const p = state.plots[i];
  if (!p.tilled) return 'Till the plot first (Hoe, key 1).';
  if (!p.crop) return 'Nothing planted here yet.';
  if (p.withered) return 'Withered — clear it with the Shovel.';
  if (p.fertilized) return 'Already fed — it grows 2x tonight.';
  if (p.growth >= 1) return 'Already ripe — pick it instead.';
  if (state.coins < FEED_COST) return `Need ${FEED_COST} coins for compost.`;
  state.coins -= FEED_COST;
  p.fertilized = true;
  return 'Compost fed — grows 2x tonight!';
}
