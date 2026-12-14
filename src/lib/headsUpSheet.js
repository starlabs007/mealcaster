// Reading the sheet for the heads-up calendar (#303): the Apps Script shell passes the raw tab values
// (`Range.getValues()`), and this module reads them with the same rules sync uses, so the calendar and the app always
// agree on which dinner is planned on an evening and whether the sheet is one this build can read.
//
// Plain module (no runes, no Apps Script services); bundled into apps-script/Code.js. Tests:
// tests/headsUpSheet.test.js.

import { SCHEMA_VERSION, UPGRADES_FROM } from './schema.js';
import { isoInZone, wantedEvents } from './headsUpEvents.js';
import { cellText, isOldIngredientsJSON, settingsFromRows } from './sync/codec.js';
import { readTable, resolveColumns } from './sync/engine.js';

/** @typedef {import('./headsUpEvents.js').CalendarConfig} CalendarConfig */
/** @typedef {'weeklyPlan' | 'recipes' | 'settings'} CalendarTab */

/** The columns the calendar reads; the others in these tabs don't matter to it. */
export const NEEDED_COLUMNS = Object.freeze({
  weeklyPlan: Object.freeze(['Date_ISO', 'Recipe_ID_Assigned']),
  recipes: Object.freeze(['Recipe_ID', 'Title', 'Heads_Up_JSON']),
  settings: Object.freeze(['Section', 'Name', 'Value']),
});

/**
 * A SpreadsheetApp date cell → YYYY-MM-DD in the sheet's time zone, like the Sheets API's date value the app reads.
 * Other cells are left as they are.
 * @param {unknown[][]} values @param {string} timeZone
 */
const withDates = (values, timeZone) =>
  values.map((cells) => cells.map((v) => (v instanceof Date && !Number.isNaN(v.getTime()) ? isoInZone(v, timeZone) : v)));

/**
 * One tab's rows keyed as sync keys them (the first row of a key wins), or the needed columns it lacks.
 * @param {CalendarTab} tab @param {unknown[][]} values @param {Record<string, string>} [columns] column → header in
 *   this sheet, for columns renamed on the app's Column Conflicts screen
 * @returns {{ rows: Record<string, unknown>[], missing: string[] }}
 */
export function readTab(tab, values, columns = {}) {
  const headers = /** @type {string[]} */ ((values[0] ?? []).map(cellText));
  const saved = { map: columns, ignore: [], append: [] };
  const plan = resolveColumns(tab, headers, { saved, autoAppendOptional: true, hasData: true });
  const missing = NEEDED_COLUMNS[tab].filter((col) => !(col in plan.index) || plan.index[col] >= headers.length);
  if (missing.length) return { rows: [], missing };
  const rows = [...readTable(tab, values, plan).rows].map(([key, { row }]) =>
    // A plan row's key is its date read the way sync reads it ("Dec 18, 2026" too): the rules use that.
    tab === 'weeklyPlan' ? { ...row, Date_ISO: key } : row,
  );
  return { rows, missing };
}

/**
 * Whether this build reads the sheet, by the same rule as sync (`runSync` in sync/run.js): its version is this
 * build's or one it upgrades from; a sheet without a version is read unless its recipes hold old-style ingredients.
 * @param {Record<string, unknown>[]} settingsRows @param {Record<string, unknown>[]} recipeRows
 * @returns {number | null} the sheet's version when it can't be read, else null
 */
export function unreadableVersion(settingsRows, recipeRows) {
  const version = settingsFromRows(settingsRows).schemaVersion;
  if (!version) return recipeRows.some((row) => isOldIngredientsJSON(row.Ingredients_JSON)) ? 0 : null;
  return version === SCHEMA_VERSION || UPGRADES_FROM.includes(version) ? null : version;
}

/**
 * @typedef {(
 *   | { status: 'ok', events: import('./headsUpEvents.js').CalendarEvent[] }
 *   | { status: 'missingTab', tab: CalendarTab }
 *   | { status: 'columns', tab: CalendarTab, columns: string[] }
 *   | { status: 'version', sheetVersion: number }
 * )} SheetResult
 */

/**
 * The sheet's tabs → the events the calendar should hold, or why it can't say.
 * @param {{
 *   values: { weeklyPlan?: unknown[][] | null, recipes?: unknown[][] | null, settings?: unknown[][] | null },
 *   columns?: Partial<Record<CalendarTab, Record<string, string>>>,
 *   config: CalendarConfig,
 *   now: Date,
 * }} input `values.settings` null: the sheet has no Settings tab, so there is no version to check (as in sync)
 * @returns {SheetResult}
 */
export function eventsFromSheet({ values, columns = {}, config, now }) {
  /** @type {Partial<Record<CalendarTab, Record<string, unknown>[]>>} */
  const rows = {};
  for (const tab of /** @type {CalendarTab[]} */ (['weeklyPlan', 'recipes', 'settings'])) {
    const tabValues = values[tab];
    if (!tabValues) {
      if (tab === 'settings') continue;
      return { status: 'missingTab', tab };
    }
    const read = readTab(tab, withDates(tabValues, config.timeZone), columns[tab]);
    if (read.missing.length) return { status: 'columns', tab, columns: read.missing };
    rows[tab] = read.rows;
  }
  const recipes = rows.recipes ?? [];
  if (rows.settings) {
    const sheetVersion = unreadableVersion(rows.settings, recipes);
    if (sheetVersion !== null) return { status: 'version', sheetVersion };
  }
  return { status: 'ok', events: wantedEvents({ plan: rows.weeklyPlan ?? [], recipes, config, now }) };
}

/**
 * What the script logs (and Google emails) when it can't read the sheet. Nothing in the calendar changes.
 * @param {Exclude<SheetResult, { status: 'ok' }>} result
 * @param {Partial<Record<CalendarTab, string>>} tabNames the tab names in Config.js
 */
export function problemText(result, tabNames) {
  const tab = `"${tabNames[result.tab] ?? result.tab}"`;
  if (result.status === 'missingTab') {
    return `The sheet has no ${tab} tab. Set tabs.${result.tab} in Config.js to the tab's name, as in the app.`;
  }
  if (result.status === 'columns') {
    const list = result.columns.join(', ');
    return `The ${tab} tab has no ${list} ${result.columns.length === 1 ? 'column' : 'columns'}. If you renamed ${
      result.columns.length === 1 ? 'it' : 'them'
    }, add the header to columns.${result.tab} in Config.js, for example { ${result.columns[0]}: 'Your header' }.`;
  }
  const known = [SCHEMA_VERSION, ...UPGRADES_FROM].join(' or ');
  const why = result.sheetVersion
    ? `The sheet is on version ${result.sheetVersion}, and this script reads version ${known}.`
    : `The sheet has no version and its recipes are in an old layout; this script reads version ${known}.`;
  return `${why} Update Code.js from the MealCaster repo (apps-script/README.md), or sync the sheet with the app first. Nothing in the calendar was changed.`;
}
