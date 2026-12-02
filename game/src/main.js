// Main — one clear job: wire input to rules, run the frame loop, and expose
// a small debug handle (window.__garden) the self-audit driver plays through.
import { CROP_BY_ID, TOOLS } from './config.js';
import { newGame } from './state.js';
import { applyTool, buySeed, deliverOrder, endDay, plotAt, sellCrop } from './garden.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { createInput } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotParam = Number(params.get('shot') || 0);
const seedParam = Number(params.get('seed') || 0);

let state = shotParam >= 1 && shotParam <= 4
  ? applyShot(shotParam)
  : newGame(seedParam || undefined);
state.ui = { buttons: [] };

let frames = 0;
let lastPlotDrag = -1;

function say(msg) {
  state.message = msg;
  state.messageUntil = state.time + 3.5;
}

function clickButton(id) {
  if (id === 'endday') { doEndDay(); return true; }
  if (id === 'restart') { restart(); return true; }
  if (id.startsWith('tool:')) {
    state.tool = id.slice(5);
    return true;
  }
  if (id.startsWith('seed:')) {
    state.selectedSeed = id.slice(5);
    state.tool = 'plant';
    return true;
  }
  if (id.startsWith('buy:')) {
    const msg = buySeed(state, id.slice(4));
    if (msg) { say(msg); msg.startsWith('Bought') ? sfx.coin() : sfx.error(); }
    return true;
  }
  if (id.startsWith('sell:')) {
    const msg = sellCrop(state, id.slice(5));
    if (msg) { say(msg); sfx.coin(); }
    return true;
  }
  if (id.startsWith('order:')) {
    const msg = deliverOrder(state, Number(id.slice(6)));
    if (msg) { say(msg); msg.includes('delivered') ? sfx.coin() : sfx.error(); }
    return true;
  }
  return false;
}

function useToolOnPlot(i) {
  const msg = applyTool(state, i);
  if (!msg) return;
  say(msg);
  if (msg.includes('planted')) sfx.plant();
  else if (msg.includes('Splish')) sfx.water();
  else if (msg.includes('Compost')) sfx.plant();
  else if (msg.includes('Harvested')) sfx.harvest();
  else if (msg.includes('tilled')) sfx.till();
  else if (msg.includes('cleared')) sfx.till();
  else sfx.error();
}

function doEndDay() {
  const msg = endDay(state);
  say(msg);
  if (state.over) { if (state.win) sfx.win(); }
  else sfx.day();
}

function restart() {
  const seed = (Date.now() % 2147483647);
  state = newGame(seed);
  state.ui = { buttons: [] };
  say('A new year begins — hoe, plant, water, harvest!');
}

function clickAt(x, y) {
  // Buttons first (topmost), then plots.
  const b = (state.ui.buttons || []).find(
    (bb) => x >= bb.x && x < bb.x + bb.w && y >= bb.y && y < bb.y + bb.h,
  );
  if (b) return clickButton(b.id);
  const i = plotAt(x, y);
  if (i >= 0) { useToolOnPlot(i); return true; }
  return false;
}

function pressKey(k) {
  const tool = TOOLS.find((t) => t.key === k);
  if (tool) { state.tool = tool.id; return; }
  if (k === ' ' || k === 'enter') { doEndDay(); return; }
  if (k === 'r') { restart(); return; }
  if (k === 'm') { setMuted(!isMuted()); say(isMuted() ? 'Sound off.' : 'Sound on.'); return; }
  if (k === 'escape') { state.tool = 'water'; }
}

createInput(canvas, {
  onMove(x, y) {
    state.mouse.x = x;
    state.mouse.y = y;
    state.hoverPlot = plotAt(x, y);
    if (state.mouse.down && state.hoverPlot >= 0 && state.hoverPlot !== lastPlotDrag) {
      lastPlotDrag = state.hoverPlot;
      useToolOnPlot(state.hoverPlot);
    }
  },
  onDown(x, y) {
    state.mouse.down = true;
    state.mouse.x = x;
    state.mouse.y = y;
    lastPlotDrag = -1;
    clickAt(x, y);
  },
  onUp() { state.mouse.down = false; },
  onKey(k) { pressKey(k); },
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (state.dayFlash > 0) state.dayFlash = Math.max(0, state.dayFlash - dt * 0.7);
  state.ui = render(state, ctx);
  frames += 1;
  if (shotParam >= 1 && frames >= 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for the headless self-audit: plays the real game.
window.__garden = {
  state: () => state,
  clickAt,
  pressKey,
  endDay: doEndDay,
  plot: (i) => state.plots[i],
  ready: () => frames > 0,
};
if (shotParam >= 1) window.__shotReady = false;
