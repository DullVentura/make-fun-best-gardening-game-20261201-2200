// Render — one clear job: draw the whole game on one canvas, every frame.
// It never mutates state; it returns the ui registry (buttons) for input.
import { CROP_BY_ID, CROPS, GOAL_COINS, GROWTH_NEEDS_WATER, SEASONS, TOOLS, WEATHER_LABEL, YEAR_DAYS } from './config.js';
import { bedRect, plotRect, growthStage, GARDEN } from './garden.js';
import { CALENDAR, calendarCells, seasonName, cropInSeason } from './calendar.js';
import { seasonOf, dayInSeason, totalHarvest } from './state.js';

const W = 1280;
const H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'left', baseline = 'alphabetic') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,253,240,0.94)') {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(90,60,20,0.25)';
  ctx.stroke();
}

// ---- crop drawing: recognisable at every stage ----
function drawCrop(ctx, crop, cx, baseY, s, stage, t) {
  const sway = Math.sin(t * 1.4 + cx * 0.05) * 1.5;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.lineWidth = Math.max(2, s * 0.06);
  if (stage === 4) {
    // Withered: brown droop.
    ctx.strokeStyle = '#8a6d3b';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-s * 0.2, -s * 0.25, -s * 0.3, -s * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.2, -s * 0.2, s * 0.28, -s * 0.05); ctx.stroke();
    ctx.fillStyle = '#a0823f';
    ctx.beginPath(); ctx.ellipse(-s * 0.28, -s * 0.08, s * 0.1, s * 0.05, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.26, -s * 0.03, s * 0.1, s * 0.05, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    // Seeds: three dots on the soil.
    ctx.fillStyle = '#e8d8a8';
    for (const dx of [-s * 0.18, 0, s * 0.18]) {
      ctx.beginPath(); ctx.arc(dx, -s * 0.04, s * 0.07, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    // Sprout: stem + two leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.32); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.3, s * 0.16, s * 0.08, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.14, -s * 0.3, s * 0.16, s * 0.08, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Stages 2-3: a plant whose size and fruit show the crop.
  const tall = crop.shape === 'tall';
  const big = crop.shape === 'big';
  const hgt = stage === 3 ? (tall ? s * 0.95 : s * 0.72) : (tall ? s * 0.8 : s * 0.55);
  ctx.strokeStyle = crop.leaf;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -hgt); ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  for (const [dx, dy, rot, rx] of [[-s * 0.22, -hgt * 0.45, -0.7, s * 0.2], [s * 0.22, -hgt * 0.6, 0.7, s * 0.2], [0, -hgt * 0.85, 0, s * 0.18]]) {
    ctx.beginPath(); ctx.ellipse(dx, dy, rx, s * 0.09, rot, 0, Math.PI * 2); ctx.fill();
  }
  if (crop.shape === 'leafy') {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-s * 0.14, -s * 0.16, s * 0.2], [s * 0.14, -s * 0.16, s * 0.2], [0, -s * 0.3, s * 0.22]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'root') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.05); ctx.lineTo(s * 0.12, -s * 0.05); ctx.lineTo(0, s * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(0, -hgt - s * 0.05, s * 0.24, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'flower') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * 0.22, -hgt + Math.sin(a) * s * 0.22, s * 0.12, s * 0.07, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath(); ctx.arc(0, -hgt, s * 0.16, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'big') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(0, -s * 0.22, s * 0.36, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,50,0,0.5)';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.52); ctx.quadraticCurveTo(-s * 0.12, -s * 0.22, 0, -s * 0.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.52); ctx.quadraticCurveTo(s * 0.12, -s * 0.22, 0, -s * 0.02); ctx.stroke();
  } else {
    // round / berry / tall: fruit dots.
    const fruits = stage === 3 ? 3 : 1;
    ctx.fillStyle = crop.fruit;
    const spots = [[-s * 0.2, -hgt * 0.55], [s * 0.2, -hgt * 0.7], [0, -hgt * 0.9]];
    for (let i = 0; i < fruits; i++) {
      const [dx, dy] = spots[i];
      ctx.beginPath(); ctx.arc(dx, dy, s * (crop.shape === 'tall' ? 0.1 : 0.13), 0, Math.PI * 2); ctx.fill();
    }
    if (crop.shape === 'tall') {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.ellipse(s * 0.2, -hgt * 0.7, s * 0.07, s * 0.16, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (stage === 3) {
    // Ripe: gold halo so ripe crops read at a glance.
    ctx.strokeStyle = 'rgba(255,205,0,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -hgt * 0.5, s * 0.62, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// ---- watering can (cursor + gardener's hand) ----
function drawWateringCan(ctx, x, y, s, tilt, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#5b8dd9';
  rr(ctx, -s * 0.5, -s * 0.35, s, s * 0.7, s * 0.12);
  ctx.fill();
  ctx.fillStyle = '#4a7cc4';
  ctx.fillRect(-s * 0.5, -s * 0.35, s, s * 0.16);
  // Spout.
  ctx.strokeStyle = '#5b8dd9';
  ctx.lineWidth = s * 0.16;
  ctx.beginPath(); ctx.moveTo(s * 0.45, -s * 0.1); ctx.lineTo(s * 0.85, s * 0.25); ctx.stroke();
  ctx.fillStyle = '#7fb2e5';
  ctx.beginPath(); ctx.arc(s * 0.88, s * 0.28, s * 0.14, 0, Math.PI * 2); ctx.fill();
  // Handle.
  ctx.strokeStyle = '#4a7cc4';
  ctx.lineWidth = s * 0.12;
  ctx.beginPath(); ctx.arc(-s * 0.55, 0, s * 0.3, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = 'rgba(120,180,255,0.9)';
    for (let i = 0; i < 5; i++) {
      const dx = s * 0.85 + (i % 2) * s * 0.16;
      const dy = y + s * 0.5 + i * s * 0.22;
      ctx.beginPath(); ctx.arc(dx, dy, s * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---- gardener mascot (bottom-left, can in hand) ----
function drawGardener(ctx, x, y, s, t, tool) {
  ctx.save();
  ctx.translate(x, y);
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.78, s * 0.42, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -s * 0.82, s * 0.26, Math.PI, 0); ctx.fill();
  // Head + smile.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -s * 0.58, s * 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(-s * 0.08, -s * 0.6, s * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.08, -s * 0.6, s * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -s * 0.55, s * 0.1, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Body: green apron over shirt.
  ctx.fillStyle = '#4da34d';
  rr(ctx, -s * 0.3, -s * 0.34, s * 0.6, s * 0.36, s * 0.08);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(-s * 0.3, -s * 0.34, s * 0.6, s * 0.08);
  // Arm + watering can in hand.
  const bob = Math.sin(t * 2) * 1.5;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = s * 0.09;
  ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.28); ctx.lineTo(s * 0.52, -s * 0.08 + bob); ctx.stroke();
  drawWateringCan(ctx, s * 0.78, -s * 0.02 + bob, s * 0.42, tool === 'water' ? 0.35 : 0.1, tool === 'water');
  ctx.restore();
}

// ---- main render ----
export function render(state, ctx) {
  const ui = { buttons: [] };
  const btn = (id, x, y, w, h) => { ui.buttons.push({ id, x, y, w, h }); return { x, y, w, h }; };
  const season = SEASONS[seasonOf(state.day)];
  const t = state.time;

  // Sky + ground.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = season.color;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;

  // Decorative hills + flowers along the bottom edge behind panels.
  ctx.fillStyle = 'rgba(46,125,50,0.18)';
  ctx.beginPath(); ctx.moveTo(0, 700); ctx.quadraticCurveTo(320, 640, 640, 690); ctx.quadraticCurveTo(960, 730, 1280, 665); ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();

  // Rain streaks.
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(180,210,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 + t * 260) % 1300 - 10;
      const ry = (i * 173 + t * 420) % 720;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
    }
  }
  // Butterflies (spring/summer).
  if (season.id === 'spring' || season.id === 'summer') {
    for (let i = 0; i < 3; i++) {
      const bx = 200 + i * 330 + Math.sin(t * 0.7 + i * 2) * 40;
      const by = 100 + Math.cos(t * 0.9 + i) * 14;
      ctx.fillStyle = ['#ff8fb3', '#ffd60a', '#c77dff'][i];
      ctx.beginPath(); ctx.ellipse(bx - 5, by, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + 5, by, 6, 4, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawTopBar(state, ctx, btn);
  drawGarden(state, ctx, t);
  drawRightColumn(state, ctx, btn);
  drawBottomBar(state, ctx, btn, t);
  drawCursor(state, ctx);
  drawToast(state, ctx);
  if (state.dayFlash > 0) {
    ctx.fillStyle = `rgba(255,255,240,${state.dayFlash * 0.55})`;
    ctx.fillRect(0, 0, W, H);
    text(ctx, `Day ${Math.min(state.day, YEAR_DAYS)} — ${seasonName(state.day)}`, W / 2, 330, '700 44px system-ui, sans-serif', `rgba(60,40,10,${state.dayFlash})`, 'center');
  }
  if (state.over) drawGameOver(state, ctx, btn);
  return ui;
}

function drawTopBar(state, ctx, btn) {
  const season = SEASONS[seasonOf(state.day)];
  rr(ctx, 0, 0, W, 70, 0);
  ctx.fillStyle = 'rgba(30,50,25,0.92)';
  ctx.fill();
  // Leaf logo.
  ctx.fillStyle = '#7ed957';
  ctx.beginPath(); ctx.ellipse(34, 35, 16, 9, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a8e063';
  ctx.beginPath(); ctx.ellipse(30, 32, 8, 4, -0.6, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'KEBUN PELANGI', 58, 30, '800 26px system-ui, sans-serif', '#fff8e7');
  text(ctx, 'A Four-Season Garden', 58, 54, '400 13px system-ui, sans-serif', '#cfe8b0');
  // Day / season / weather.
  const mid = `Day ${Math.min(state.day, YEAR_DAYS)} / ${YEAR_DAYS}  •  ${season.name} (Day ${dayInSeason(state.day)} of 7)  •  ${WEATHER_LABEL[state.weather]}`;
  text(ctx, mid, 640, 30, '700 19px system-ui, sans-serif', '#ffffff', 'center');
  text(ctx, season.blurb, 640, 54, '400 13px system-ui, sans-serif', '#d8ecc8', 'center');
  // Coins.
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(1000, 35, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d00';
  text(ctx, 'C', 1000, 41, '800 16px system-ui, sans-serif', '#8a6d00', 'center');
  text(ctx, `${state.coins} coins`, 1022, 42, '800 22px system-ui, sans-serif', '#ffe9a8');
  text(ctx, `Goal ${GOAL_COINS}`, 1022, 60, '400 11px system-ui, sans-serif', '#cfe8b0');
  // End Day button.
  const ed = btn('endday', 1130, 14, 118, 42);
  const hover = state.mouse.x >= ed.x && state.mouse.x < ed.x + ed.w && state.mouse.y >= ed.y && state.mouse.y < ed.y + ed.h;
  rr(ctx, ed.x, ed.y, ed.w, ed.h, 10);
  ctx.fillStyle = hover ? '#ff9f1c' : '#ff7b00';
  ctx.fill();
  text(ctx, state.over ? 'Year over' : 'End Day  →', ed.x + ed.w / 2, ed.y + 27, '700 16px system-ui, sans-serif', '#fff', 'center');
  // Rainbow stripe under the bar + a mini rainbow arc: the garden is
  // KEBUN PELANGI (Rainbow Garden), so the rainbow shows on every screen.
  const stripe = ctx.createLinearGradient(0, 0, W, 0);
  ['#e63946', '#ff7b00', '#ffd60a', '#7ed957', '#5aa9e6', '#7b2fbe', '#ff8fb3'].forEach((c, i) => stripe.addColorStop(i / 6, c));
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 70, W, 6);
  const arcCx = 322;
  const arcCy = 68;
  const arcColors = ['#e63946', '#ff7b00', '#ffd60a', '#7ed957', '#5aa9e6'];
  arcColors.forEach((c, i) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(arcCx, arcCy, 30 - i * 3.5, Math.PI, 2 * Math.PI);
    ctx.stroke();
  });
}

function drawGarden(state, ctx, t) {
  // Garden bed frames.
  for (let b = 0; b < 4; b++) {
    const r = bedRect(b);
    rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
    ctx.fillStyle = 'rgba(90,55,20,0.55)';
    ctx.fill();
  }
  for (let i = 0; i < state.plots.length; i++) {
    const p = state.plots[i];
    const r = plotRect(i);
    // Soil.
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    const season = SEASONS[seasonOf(state.day)];
    if (!p.tilled) {
      ctx.fillStyle = '#6f9e4f';
      ctx.fill();
      // Grass tufts on untilled plots.
      ctx.strokeStyle = '#4da34d';
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const gx = r.x + 20 + k * 28 + ((i * 7 + k * 13) % 9);
        ctx.beginPath(); ctx.moveTo(gx, r.y + r.h - 14); ctx.lineTo(gx + 3, r.y + r.h - 26); ctx.stroke();
      }
    } else {
      const wet = p.water / 100;
      ctx.fillStyle = season.id === 'winter' ? '#6b5a44' : (wet > 0.5 ? '#5d3f22' : '#7a5230');
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let fy = r.y + 24; fy < r.y + r.h - 8; fy += 22) {
        ctx.beginPath(); ctx.moveTo(r.x + 8, fy); ctx.lineTo(r.x + r.w - 8, fy); ctx.stroke();
      }
      if (season.id === 'winter' && !p.crop) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, 10);
      }
    }
    // Crop — drawn big so the beds read as a garden at a glance.
    if (p.crop) {
      const crop = CROP_BY_ID[p.crop];
      const stage = growthStage(p);
      drawCrop(ctx, crop, r.x + r.w / 2, r.y + r.h - 26, Math.min(r.w, r.h) * 0.52, stage, t);
      if (p.fertilized && !p.withered) {
        // Fed plots sparkle gold so compost reads in the screenshots.
        ctx.fillStyle = '#ffd60a';
        for (const [sx, sy] of [[-0.34, -0.62], [0.3, -0.78], [0.05, -0.95]]) {
          const px = r.x + r.w / 2 + sx * r.w * 0.5;
          const py = r.y + r.h - 26 + sy * 40;
          ctx.beginPath();
          ctx.moveTo(px, py - 5); ctx.lineTo(px + 1.6, py - 1.6); ctx.lineTo(px + 5, py);
          ctx.lineTo(px + 1.6, py + 1.6); ctx.lineTo(px, py + 5); ctx.lineTo(px - 1.6, py + 1.6);
          ctx.lineTo(px - 5, py); ctx.lineTo(px - 1.6, py - 1.6);
          ctx.closePath(); ctx.fill();
        }
      }
      // Growth + moisture bars.
      const bw = r.w - 24;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, r.x + 12, r.y + r.h - 14, bw, 6, 3); ctx.fill();
      ctx.fillStyle = p.withered ? '#8a6d3b' : (p.growth >= 1 ? '#ffd60a' : '#7ed957');
      rr(ctx, r.x + 12, r.y + r.h - 14, Math.max(4, bw * p.growth), 6, 3); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, r.x + 12, r.y + r.h - 6, bw, 4, 2); ctx.fill();
      ctx.fillStyle = '#5aa9e6';
      rr(ctx, r.x + 12, r.y + r.h - 6, Math.max(2, bw * (p.water / 100)), 4, 2); ctx.fill();
      if (p.water < GROWTH_NEEDS_WATER && !p.withered) {
        text(ctx, 'THIRSTY', r.x + r.w - 12, r.y + 18, '800 11px system-ui, sans-serif', '#ff5d3a', 'right');
      }
      if (p.withered) text(ctx, 'WITHERED', r.x + r.w / 2, r.y + 18, '800 11px system-ui, sans-serif', '#fff', 'center');
      if (p.growth >= 1) text(ctx, 'RIPE!', r.x + r.w / 2, r.y + 18, '800 12px system-ui, sans-serif', '#ffd60a', 'center');
    } else if (p.tilled) {
      text(ctx, 'empty — plant a seed', r.x + r.w / 2, r.y + r.h / 2, '400 12px system-ui, sans-serif', 'rgba(255,248,230,0.75)', 'center');
    }
    // Hover highlight.
    if (state.hoverPlot === i) {
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

function drawRightColumn(state, ctx, btn) {
  // ---- Season calendar ----
  panel(ctx, CALENDAR.x, CALENDAR.y, CALENDAR.w, CALENDAR.h);
  text(ctx, 'Season Calendar', CALENDAR.x + 16, CALENDAR.y + 26, '800 17px system-ui, sans-serif', '#3a2a12');
  text(ctx, `${seasonName(state.day)} — Day ${dayInSeason(state.day)} of 7`, CALENDAR.x + CALENDAR.w - 16, CALENDAR.y + 26, '700 14px system-ui, sans-serif', SEASONS[seasonOf(state.day)].accent, 'right');
  const cells = calendarCells();
  for (const c of cells) {
    const s = SEASONS[c.season];
    const isNow = c.day === Math.min(state.day, YEAR_DAYS);
    const isPast = c.day < state.day;
    rr(ctx, c.x, c.y, c.w, c.h, 6);
    ctx.fillStyle = isNow ? '#ffd60a' : (isPast ? '#e8e0cc' : s.color);
    ctx.fill();
    if (isNow) { ctx.lineWidth = 3; ctx.strokeStyle = '#8a6d00'; ctx.stroke(); }
    text(ctx, String(c.day), c.x + c.w / 2, c.y + 15, '700 12px system-ui, sans-serif', isPast ? '#9a8f78' : '#3a2a12', 'center');
    text(ctx, s.name.slice(0, 3), c.x + c.w / 2, c.y + 28, '400 9px system-ui, sans-serif', isPast ? '#b0a58c' : '#5a4a2a', 'center');
  }

  // ---- Seed bag ----
  const sy = 294;
  panel(ctx, CALENDAR.x, sy, CALENDAR.w, 148);
  text(ctx, 'Seed Bag — click to choose, + to buy', CALENDAR.x + 16, sy + 24, '800 15px system-ui, sans-serif', '#3a2a12');
  const cw = (CALENDAR.w - 24) / 2;
  CROPS.forEach((crop, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = CALENDAR.x + 12 + col * cw;
    const y = sy + 34 + row * 28;
    const sel = state.selectedSeed === crop.id;
    const fav = cropInSeason(crop, state.day);
    rr(ctx, x, y, cw - 8, 24, 7);
    ctx.fillStyle = sel ? '#ffe9a8' : '#f4eeda';
    ctx.fill();
    if (sel) { ctx.lineWidth = 2; ctx.strokeStyle = '#ff7b00'; ctx.stroke(); }
    if (fav) { // In-season crop: gold left edge (names are too long for a ★ here).
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(x + 1, y + 4, 4, 16);
    }
    drawCrop(ctx, crop, x + 16, y + 21, 13, 3, state.time);
    const nameFont = crop.name.length > 8 ? '700 10px system-ui, sans-serif' : '700 11px system-ui, sans-serif';
    text(ctx, crop.name, x + 30, y + 16, nameFont, '#3a2a12');
    text(ctx, `x${state.seeds[crop.id]}`, x + cw - 66, y + 16, '700 12px system-ui, sans-serif', '#5a4a2a', 'right');
    const b = btn(`buy:${crop.id}`, x + cw - 62, y + 3, 50, 18);
    rr(ctx, b.x, b.y, b.w, b.h, 5);
    ctx.fillStyle = '#7ed957';
    ctx.fill();
    text(ctx, `+ ${crop.cost}c`, b.x + b.w / 2, b.y + 13, '700 10px system-ui, sans-serif', '#1d3a1d', 'center');
    // Whole cell selects the seed.
    btn(`seed:${crop.id}`, x, y, cw - 66, 24);
  });

  // ---- Harvest basket ----
  const hy = 450;
  panel(ctx, CALENDAR.x, hy, CALENDAR.w, 92);
  text(ctx, 'Harvest Basket', CALENDAR.x + 16, hy + 24, '800 15px system-ui, sans-serif', '#3a2a12');
  text(ctx, `Total picked: ${totalHarvest(state)}`, CALENDAR.x + CALENDAR.w - 16, hy + 24, '400 12px system-ui, sans-serif', '#5a4a2a', 'right');
  const stocked = CROPS.filter((c) => state.harvest[c.id] > 0);
  if (stocked.length === 0) {
    text(ctx, 'Nothing harvested yet — ripe crops glow gold.', CALENDAR.x + 16, hy + 58, '400 13px system-ui, sans-serif', '#8a7a5a');
  } else {
    stocked.slice(0, 4).forEach((crop, idx) => {
      const x = CALENDAR.x + 16 + idx * 88;
      drawCrop(ctx, crop, x + 14, hy + 66, 13, 3, state.time);
      text(ctx, `x${state.harvest[crop.id]}`, x + 28, hy + 62, '700 13px system-ui, sans-serif', '#3a2a12');
      const b = btn(`sell:${crop.id}`, x, hy + 68, 76, 18);
      rr(ctx, b.x, b.y, b.w, b.h, 5);
      ctx.fillStyle = '#ffd60a';
      ctx.fill();
      text(ctx, `Sell ${crop.sell}c`, b.x + b.w / 2, b.y + 13, '700 10px system-ui, sans-serif', '#5a4a00', 'center');
    });
  }

  // ---- Market orders ----
  const oy = 550;
  panel(ctx, CALENDAR.x, oy, CALENDAR.w, 84);
  text(ctx, 'Market Orders', CALENDAR.x + 16, oy + 24, '800 15px system-ui, sans-serif', '#3a2a12');
  state.orders.forEach((o, idx) => {
    const crop = CROP_BY_ID[o.crop];
    const y = oy + 30 + idx * 18;
    const have = state.harvest[o.crop] >= o.qty;
    text(ctx, `${o.done ? '✓ ' : ''}${o.qty}x ${crop.name} — ${o.pay}c`, CALENDAR.x + 16, y + 12, '700 12px system-ui, sans-serif', o.done ? '#8a7a5a' : (have ? '#2f7d32' : '#3a2a12'));
    if (!o.done && have) {
      const b = btn(`order:${idx}`, CALENDAR.x + CALENDAR.w - 92, y - 2, 76, 16);
      rr(ctx, b.x, b.y, b.w, b.h, 5);
      ctx.fillStyle = '#2f7d32';
      ctx.fill();
      text(ctx, 'Deliver', b.x + b.w / 2, b.y + 12, '700 10px system-ui, sans-serif', '#fff', 'center');
    } else if (!o.done) {
      text(ctx, `have ${state.harvest[o.crop]}`, CALENDAR.x + CALENDAR.w - 16, y + 12, '400 11px system-ui, sans-serif', '#8a7a5a', 'right');
    }
  });
}

function drawBottomBar(state, ctx, btn, t) {
  rr(ctx, 0, 642, W, 78, 0);
  ctx.fillStyle = 'rgba(30,50,25,0.92)';
  ctx.fill();
  drawGardener(ctx, 52, 712, 46, t, state.tool);
  text(ctx, 'Mira the gardener', 104, 668, '700 12px system-ui, sans-serif', '#fff8e7');
  text(ctx, state.tool === 'water' ? 'can in hand — ready!' : (state.tool === 'feed' ? 'compost in hand — feed a crop!' : 'pick a tool below'), 104, 688, '400 11px system-ui, sans-serif', '#cfe8b0');
  // Tool belt — six tools now (Compost joined in v2); widths fit 204..878.
  const TOOL_W = { hoe: 100, plant: 100, water: 132, harvest: 100, shovel: 100, feed: 112 };
  let tx = 204;
  for (const tool of TOOLS) {
    const sel = state.tool === tool.id;
    const w = TOOL_W[tool.id] ?? 96;
    const b = btn(`tool:${tool.id}`, tx, 654, w, 52);
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = sel ? '#ffd60a' : 'rgba(255,253,240,0.16)';
    ctx.fill();
    if (sel) { ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    ctx.save();
    ctx.beginPath(); ctx.rect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); ctx.clip();
    if (tool.id === 'water') drawWateringCan(ctx, b.x + 26, b.y + 26, 26, 0.2, false);
    else if (tool.id === 'hoe') { ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + 38); ctx.lineTo(b.x + 30, b.y + 16); ctx.stroke(); ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.moveTo(b.x + 30, b.y + 16); ctx.lineTo(b.x + 40, b.y + 26); ctx.lineTo(b.x + 32, b.y + 30); ctx.closePath(); ctx.fill(); }
    else if (tool.id === 'plant') { ctx.fillStyle = '#7ed957'; ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 30, 10, 5, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 30, 10, 5, 0.6, 0, Math.PI * 2); ctx.fill(); }
    else if (tool.id === 'harvest') { ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(b.x + 26, b.y + 26, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#7ed957'; ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 14, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (tool.id === 'feed') {
      // Compost: brown mound + gold sparkles.
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 34, 13, 7, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffd60a';
      for (const [dx, dy] of [[-8, 12], [0, 6], [9, 12]]) {
        ctx.beginPath(); ctx.arc(b.x + 26 + dx, b.y + dy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#7ed957';
      ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 22, 7, 3.5, -0.5, 0, Math.PI * 2); ctx.fill();
    }
    else { ctx.fillStyle = '#b0bec5'; ctx.beginPath(); ctx.moveTo(b.x + 18, b.y + 20); ctx.lineTo(b.x + 34, b.y + 20); ctx.lineTo(b.x + 26, b.y + 40); ctx.closePath(); ctx.fill(); }
    text(ctx, tool.name, b.x + 44, b.y + 22, '700 13px system-ui, sans-serif', sel ? '#3a2a12' : '#fff8e7');
    text(ctx, `[${tool.key}] ${tool.hint}`, b.x + 44, b.y + 40, '400 10px system-ui, sans-serif', sel ? '#5a4a2a' : '#cfe8b0');
    ctx.restore();
    tx += w + 6;
  }
  // Selected seed + hints.
  const sel = CROP_BY_ID[state.selectedSeed];
  text(ctx, `Seed: ${sel.name} x${state.seeds[sel.id]}${cropInSeason(sel, state.day) ? ' ★ in season — grows 1.5x!' : ''}`, 880, 668, '700 13px system-ui, sans-serif', '#ffe9a8');
  text(ctx, 'Click a plot to use the tool  •  Space: End Day  •  R: restart  •  M: mute', 880, 690, '400 11px system-ui, sans-serif', '#cfe8b0');
}

function drawCursor(state, ctx) {
  const { x, y } = state.mouse;
  if (x < 0 || y < 0 || state.over) return;
  if (state.tool === 'water') {
    drawWateringCan(ctx, x, y - 6, 30, 0.45, state.hoverPlot >= 0);
  } else if (state.tool === 'plant') {
    const crop = CROP_BY_ID[state.selectedSeed];
    drawCrop(ctx, crop, x, y, 16, 1, state.time);
  }
  // Hover tooltip over a plot.
  if (state.hoverPlot >= 0) {
    const p = state.plots[state.hoverPlot];
    let line = 'Untilled grass — hoe it first.';
    if (p.tilled && !p.crop) line = 'Tilled — plant a seed here.';
    if (p.crop) {
      const crop = CROP_BY_ID[p.crop];
      const stage = growthStage(p);
      line = p.withered ? `${crop.name} — withered` : `${crop.name} — ${['seed', 'sprout', 'growing', 'RIPE'][stage]} ${Math.floor(p.growth * 100)}% • water ${Math.round(p.water)}%${p.fertilized ? ' • fed 2x' : ''}`;
    }
    const tw = ctx.measureText(line).width + 20;
    const tx = Math.min(Math.max(8, x - tw / 2), W - tw - 8);
    const ty = Math.max(76, y - 34);
    rr(ctx, tx, ty, tw, 24, 6);
    ctx.fillStyle = 'rgba(20,30,15,0.9)';
    ctx.fill();
    text(ctx, line, tx + 10, ty + 16, '700 12px system-ui, sans-serif', '#fff8e7');
  }
}

function drawToast(state, ctx) {
  if (!state.message || state.time > state.messageUntil) return;
  const w = ctx.measureText(state.message).width + 28;
  const x = (W - w) / 2;
  rr(ctx, x, 84, w, 30, 15);
  ctx.fillStyle = 'rgba(20,30,15,0.88)';
  ctx.fill();
  text(ctx, state.message, W / 2, 104, '700 14px system-ui, sans-serif', '#fff8e7', 'center');
}

function drawGameOver(state, ctx, btn) {
  ctx.fillStyle = 'rgba(15,25,12,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 390, 190, 500, 330, 'rgba(255,253,240,0.98)');
  text(ctx, state.win ? 'Harvest Festival!' : "Season's End", 640, 240, '800 34px system-ui, sans-serif', '#3a2a12', 'center');
  text(ctx, state.win ? 'You beat the year — the garden fed the whole village.' : `You ended with ${state.coins} of ${GOAL_COINS} coins.`, 640, 278, '400 16px system-ui, sans-serif', '#5a4a2a', 'center');
  const rows = [
    ['Coins earned', `${state.stats.earned}`],
    ['Crops planted', `${state.stats.planted}`],
    ['Crops harvested', `${state.stats.harvested}`],
    ['Times watered', `${state.stats.watered}`],
    ['Sold at market', `${state.stats.sold}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 450, 320 + i * 28, '400 16px system-ui, sans-serif', '#5a4a2a');
    text(ctx, v, 830, 320 + i * 28, '800 16px system-ui, sans-serif', '#3a2a12', 'right');
  });
  const b = btn('restart', 540, 470, 200, 44);
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = '#ff7b00';
  ctx.fill();
  text(ctx, 'Play again  (R)', b.x + b.w / 2, b.y + 28, '700 16px system-ui, sans-serif', '#fff', 'center');
}
