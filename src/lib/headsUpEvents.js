// Heads-up calendar events (#303): the rules the Apps Script in apps-script/ runs on a timer to keep a "MealCaster"
// Google Calendar in step with the sheet. Each heads-up of a planned dinner becomes one timed event with alarms, on the
// dinner date minus its lead time, so the calendar notifies every signed-in device without the app being open.
//
// Plain module (no runes, no Apps Script services): the script's shell reads the tabs and talks to CalendarApp; every
// decision is here, bundled into the script file at build time, and tested in tests/headsUpEvents.test.js.

import { addDays, formatWeekday } from './dates.js';
import { parseHeadsUps } from './headsUps.js';
import { text } from './text.js';

/** @typedef {Record<string, unknown>} Row a sheet row, column header → cell value */

/**
 * @typedef {object} CalendarConfig
 * @property {string} timeZone IANA name, e.g. "Europe/London" (the script passes the sheet's)
 * @property {string} [eveningTime] "HH:MM" for heads-ups due a day or more before the dinner (thaw or soak tonight)
 * @property {string} [morningTime] "HH:MM" for heads-ups due on the dinner's day
 * @property {number} [durationMinutes] event length
 * @property {number[]} [alarmMinutes] pop-up alarms, minutes before the start (0 = at the start)
 * @property {number} [lookaheadDays] heads-ups due from today up to this many days ahead get events
 * @property {string} [appUrl] the app's address; the description links to the dinner's recipe there
 */

/**
 * @typedef {object} CalendarEvent
 * @property {string} key `<dinner date>|<recipe id>|<heads-up index>`, kept on the event so the next run finds it
 * @property {Date} start
 * @property {Date} end
 * @property {string} title
 * @property {string} description
 * @property {number[]} alarms minutes before the start, sorted
 */

export const DEFAULT_CONFIG = Object.freeze({
  eveningTime: '19:00',
  morningTime: '08:00',
  durationMinutes: 15,
  alarmMinutes: Object.freeze([0]),
  // The planner's reminders look 7 days ahead too (headsUps.js).
  lookaheadDays: 7,
  appUrl: 'https://starlabs007.github.io/mealcaster/',
});

const str = (v) => (v == null ? '' : String(v).trim());

/** "HH:MM" → minutes after midnight; null when it isn't a time. @param {unknown} hhmm */
export function parseTime(hhmm) {
  const m = str(hhmm).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

/** Calendar date of `instant` in `timeZone`, as YYYY-MM-DD. @param {Date} instant @param {string} timeZone */
export function isoInZone(instant, timeZone) {
  const p = zoneParts(instant, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

const pad = (n) => String(n).padStart(2, '0');

/** @param {Date} instant @param {string} timeZone */
function zoneParts(instant, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  });
  /** @type {Record<string, number>} */
  const p = {};
  for (const { type, value } of fmt.formatToParts(instant)) if (type !== 'literal') p[type] = Number(value);
  return p;
}

/** Minutes `timeZone` is ahead of UTC at `instant`. */
function offsetMinutes(instant, timeZone) {
  const p = zoneParts(instant, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(instant.getTime() / 1000) * 1000) / 60_000);
}

/**
 * The instant a wall-clock time on `iso` happens in `timeZone`. A time the clocks skip (spring forward) lands that
 * much later; a time that happens twice (fall back) is the first one.
 * @param {string} iso YYYY-MM-DD @param {number} minutes after midnight @param {string} timeZone
 */
export function zonedInstant(iso, minutes, timeZone) {
  const [y, m, d] = iso.split('-').map(Number);
  const wall = Date.UTC(y, m - 1, d) + minutes * 60_000;
  // Try the offsets either side of the change, so both the gap and the overlap come out right.
  const before = offsetMinutes(new Date(wall - 86_400_000), timeZone);
  const after = offsetMinutes(new Date(wall + 86_400_000), timeZone);
  const fits = (offset) => {
    const t = new Date(wall - offset * 60_000);
    return offsetMinutes(t, timeZone) === offset ? t : null;
  };
  // Fall back: both fit, the earlier offset (before the change) is the first time it happens.
  return fits(before) ?? fits(after) ?? new Date(wall - before * 60_000);
}

/** Date_ISO cell → YYYY-MM-DD, or '' when it isn't a date. A Date (what SpreadsheetApp returns) reads in `timeZone`. */
export function cellDate(v, timeZone) {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : isoInZone(v, timeZone);
  const m = str(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : '';
}

const isWhole = (n, min) => typeof n === 'number' && Number.isInteger(n) && n >= min;

/**
 * The config with every setting checked: one that is missing takes its default, and one that is wrong takes its
 * default too and is named in `problems` (the script logs them).
 * @param {Partial<CalendarConfig> & { timeZone: string }} config
 * @returns {{ config: Required<CalendarConfig> & { alarmMinutes: number[] }, problems: string[] }}
 */
export function calendarConfig(config) {
  /** @type {string[]} */
  const problems = [];
  /** @param {string} name @param {(v: any) => boolean} ok */
  const pick = (name, ok) => {
    const v = config[name];
    if (v === undefined || v === null) return DEFAULT_CONFIG[name];
    if (ok(v)) return v;
    problems.push(`${name}: ${JSON.stringify(v)} isn't valid, so ${JSON.stringify(DEFAULT_CONFIG[name])} is used.`);
    return DEFAULT_CONFIG[name];
  };
  // In Config.js order, so the problems are listed in that order too.
  const eveningTime = pick('eveningTime', (v) => parseTime(v) !== null);
  const morningTime = pick('morningTime', (v) => parseTime(v) !== null);
  // Google Calendar takes at most 5 reminders on an event, each at most 4 weeks (40,320 minutes) before it.
  const alarms = pick('alarmMinutes', (v) => Array.isArray(v) && new Set(v).size <= 5 && v.every((n) => isWhole(n, 0) && n <= 40_320));
  return {
    config: {
      timeZone: config.timeZone,
      eveningTime,
      morningTime,
      alarmMinutes: [...new Set(alarms)].sort((a, b) => a - b),
      durationMinutes: pick('durationMinutes', (v) => isWhole(v, 1)),
      lookaheadDays: pick('lookaheadDays', (v) => isWhole(v, 0)),
      appUrl: pick('appUrl', (v) => typeof v === 'string'),
    },
    problems,
  };
}

/** "YYYY-MM-DD HH:MM" of `instant` in `timeZone` (the script compares it with Google's own formatting). */
export function wallTime(instant, timeZone) {
  const p = zoneParts(instant, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}`;
}

/**
 * The app's link to a dinner's recipe: `hrefFor('/recipe/<id>', { day })` in routes.js, written out because Apps
 * Script has no URLSearchParams (a test keeps the two the same).
 * @param {string} id @param {string} day
 */
export const recipeLink = (id, day) => `#/recipe/${encodeURIComponent(id)}?day=${encodeURIComponent(day)}`;

/**
 * The events the calendar should hold: one per heads-up of a planned dinner, due from today up to `lookaheadDays`
 * ahead. A heads-up whose start has already passed gets none (the app tells you at planning time instead).
 * @param {{ plan: Row[], recipes: Row[], config: CalendarConfig, now: Date }} input
 * @returns {CalendarEvent[]} by start, then key
 */
export function wantedEvents({ plan, recipes, config, now }) {
  const { config: cfg } = calendarConfig(config);
  const evening = /** @type {number} */ (parseTime(cfg.eveningTime));
  const morning = /** @type {number} */ (parseTime(cfg.morningTime));
  const alarms = cfg.alarmMinutes;
  const today = isoInZone(now, cfg.timeZone);
  const lastDay = addDays(today, cfg.lookaheadDays);

  /** @type {Map<string, Row>} */
  const recipeById = new Map();
  for (const row of recipes) {
    const id = str(row.Recipe_ID);
    if (id && !recipeById.has(id)) recipeById.set(id, row);
  }

  /** @type {CalendarEvent[]} */
  const out = [];
  /** @type {Set<string>} */
  const seen = new Set();
  for (const row of plan) {
    const dinner = cellDate(row.Date_ISO, cfg.timeZone);
    const id = str(row.Recipe_ID_Assigned);
    // Like sync (`readTable` in sync/engine.js), the first row of a date is the evening and later rows with that date
    // are ignored, even when the first plans nothing. A night off has no recipe.
    if (!dinner || seen.has(dinner)) continue;
    seen.add(dinner);
    if (!id || dinner < today) continue;
    const recipe = recipeById.get(id);
    if (!recipe) continue;
    const title = str(recipe.Title) || id;
    parseHeadsUps(recipe.Heads_Up_JSON).headsUps.forEach((headsUp, index) => {
      const day = addDays(dinner, -headsUp.daysBefore);
      if (day < today || day > lastDay) return;
      const start = zonedInstant(day, headsUp.daysBefore > 0 ? evening : morning, cfg.timeZone);
      if (start.getTime() <= now.getTime()) return;
      out.push({
        key: `${dinner}|${id}|${index}`,
        start,
        end: new Date(start.getTime() + cfg.durationMinutes * 60_000),
        title: text.common.headsUps.calendarTitle(headsUp.text, formatWeekday(dinner), title),
        description: cfg.appUrl ? `${cfg.appUrl}${recipeLink(id, dinner)}` : '',
        alarms: [...alarms],
      });
    });
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime() || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/** Whether an existing event already looks like `b` (a field it lacks counts as different). @param {Partial<CalendarEvent>} a @param {CalendarEvent} b */
const sameEvent = (a, b) =>
  a.start?.getTime() === b.start.getTime() &&
  a.end?.getTime() === b.end.getTime() &&
  a.title === b.title &&
  a.description === b.description &&
  a.alarms?.length === b.alarms.length &&
  [...a.alarms].sort((x, y) => x - y).every((n, i) => n === b.alarms[i]);

/**
 * What to change so the calendar holds `wanted`. Events that have started are history and are left alone, and so are
 * events without a key (added by hand). A future keyed event that isn't wanted any more (the dinner was removed or
 * moved, a night off, the heads-up deleted) is deleted; a second event with the same key is deleted too.
 * @template {{ key?: string, start: Date }} E existing events, as the shell reads them (it may add its own handle)
 * @param {CalendarEvent[]} wanted
 * @param {(E & Partial<CalendarEvent>)[]} existing
 * @param {Date} now
 * @returns {{ create: CalendarEvent[], update: { event: E, to: CalendarEvent }[], remove: E[] }}
 */
export function reconcile(wanted, existing, now) {
  const want = new Map(wanted.map((e) => [e.key, e]));
  /** @type {Set<string>} */
  const kept = new Set();
  const update = [];
  const remove = [];
  for (const event of existing) {
    const key = event.key;
    if (!key) continue;
    // Started events are history, but they still hold their key: a wanted event never starts in the past anyway.
    if (event.start.getTime() <= now.getTime()) {
      kept.add(key);
      continue;
    }
    const to = want.get(key);
    if (!to || kept.has(key)) {
      remove.push(event);
      continue;
    }
    kept.add(key);
    if (!sameEvent(event, to)) update.push({ event, to });
  }
  return { create: wanted.filter((e) => !kept.has(e.key)), update, remove };
}
