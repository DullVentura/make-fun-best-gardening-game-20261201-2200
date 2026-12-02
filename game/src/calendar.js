// Season calendar — one clear job: turn a day number into a calendar cell.
// The year is 28 days: 4 seasons x 7 days. The panel draws itself from this.
import { DAYS_PER_SEASON, SEASONS } from './config.js';
import { seasonOf, dayInSeason } from './state.js';

// Panel geometry (right column, canvas 1280x720).
export const CALENDAR = { x: 896, y: 78, w: 368, h: 208 };

export function calendarCells() {
  const cells = [];
  const cols = DAYS_PER_SEASON;
  const cw = (CALENDAR.w - 24) / cols;
  const ch = 34;
  for (let s = 0; s < 4; s++) {
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const day = s * DAYS_PER_SEASON + d + 1;
      cells.push({
        day,
        season: s,
        x: CALENDAR.x + 12 + d * cw,
        y: CALENDAR.y + 52 + s * (ch + 4),
        w: cw - 4,
        h: ch,
      });
    }
  }
  return cells;
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

export function seasonBlurb(day) {
  return SEASONS[seasonOf(day)].blurb;
}

// Is this crop in its favoured season right now?
export function cropInSeason(crop, day) {
  return crop.season === SEASONS[seasonOf(day)].id;
}

export { dayInSeason };
