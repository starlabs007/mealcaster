// Reading the sheet for the heads-up calendar (src/lib/headsUpSheet.js, #303): the same rules as sync.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { eventsFromSheet, problemText, readTab, unreadableVersion } from '../src/lib/headsUpSheet.js';
import { SCHEMA, SCHEMA_VERSION } from '../src/lib/schema.js';

const LONDON = 'Europe/London';
const now = new Date('2026-12-14T07:00:00Z');
const config = { timeZone: LONDON, appUrl: '' };
const soak = '[{"text":"Soak the chickpeas overnight.","daysBefore":1}]';

/** A tab's values: the header row, then rows given as column → value. */
const tab = (columns, rows) => [columns, ...rows.map((r) => columns.map((c) => r[c] ?? ''))];
const plan = (rows, columns = SCHEMA.weeklyPlan) => tab(columns, rows);
const recipes = (rows, columns = SCHEMA.recipes) => tab(columns, rows);
const settings = (version = SCHEMA_VERSION) => tab(SCHEMA.settings, [{ Section: 'Schema', Name: 'Version', Value: version }]);
const chana = { Recipe_ID: 'chana', Title: 'Chana Masala', Heads_Up_JSON: soak, Ingredients_JSON: '[]' };
const keys = (result) => (result.status === 'ok' ? result.events.map((e) => e.key) : result);

const run = (values, columns) => eventsFromSheet({ values, columns, config, now });

describe('eventsFromSheet', () => {
  it('turns the tabs into events', () => {
    const result = run({ weeklyPlan: plan([{ Date_ISO: '2026-12-18', Recipe_ID_Assigned: 'chana' }]), recipes: recipes([chana]), settings: settings() });
    assert.deepEqual(keys(result), ['2026-12-18|chana|0']);
  });

  it('reads SpreadsheetApp dates in the sheet’s time zone and dates typed as other text, like sync', () => {
    const rows = [
      { Date_ISO: new Date('2026-12-18T00:00:00Z'), Recipe_ID_Assigned: 'chana' },
      { Date_ISO: 'Dec 19, 2026', Recipe_ID_Assigned: 'chana' },
    ];
    assert.deepEqual(keys(run({ weeklyPlan: plan(rows), recipes: recipes([chana]), settings: settings() })), ['2026-12-18|chana|0', '2026-12-19|chana|0']);
  });

  it('takes the first row of a date, whatever form the date is in', () => {
    const rows = [
      { Date_ISO: new Date('2026-12-18T00:00:00Z'), Custom_Notes: 'Dining out' },
      { Date_ISO: '2026-12-18', Recipe_ID_Assigned: 'chana' },
    ];
    assert.deepEqual(keys(run({ weeklyPlan: plan(rows), recipes: recipes([chana]), settings: settings() })), []);
  });

  it('finds columns in any order, with loosely matching headers or the names in the config', () => {
    const planCols = ['recipe id assigned', 'Notes', 'date'];
    const recipeCols = ['Title', 'Prep ahead', 'Recipe_ID'];
    const values = {
      weeklyPlan: [planCols, ['chana', '', '2026-12-18']],
      recipes: [recipeCols, ['Chana Masala', soak, 'chana']],
      settings: settings(),
    };
    const columns = { weeklyPlan: { Date_ISO: 'date' }, recipes: { Heads_Up_JSON: 'Prep ahead' } };
    assert.deepEqual(keys(run(values, columns)), ['2026-12-18|chana|0']);
  });

  it('stops when a needed column is missing, and ignores columns it doesn’t read', () => {
    const values = { weeklyPlan: plan([]), recipes: recipes([chana], ['Recipe_ID', 'Title']), settings: settings() };
    assert.deepEqual(run(values), { status: 'columns', tab: 'recipes', columns: ['Heads_Up_JSON'] });
    const lean = { ...values, recipes: recipes([chana], ['Recipe_ID', 'Title', 'Heads_Up_JSON']) };
    assert.equal(run(lean).status, 'ok');
    assert.deepEqual(run({ ...values, weeklyPlan: [['When', 'What']] }), { status: 'columns', tab: 'weeklyPlan', columns: ['Date_ISO', 'Recipe_ID_Assigned'] });
  });

  it('stops without the plan or recipes tab, and goes on without a Settings tab (as sync does)', () => {
    assert.deepEqual(run({ weeklyPlan: null, recipes: recipes([chana]) }), { status: 'missingTab', tab: 'weeklyPlan' });
    assert.deepEqual(run({ weeklyPlan: plan([]), recipes: null }), { status: 'missingTab', tab: 'recipes' });
    assert.deepEqual(run({ weeklyPlan: plan([]), recipes: recipes([chana]), settings: null }), { status: 'ok', events: [] });
  });

  it('stops on a sheet version it doesn’t read', () => {
    const values = { weeklyPlan: plan([]), recipes: recipes([chana]), settings: settings(SCHEMA_VERSION + 1) };
    assert.deepEqual(run(values), { status: 'version', sheetVersion: SCHEMA_VERSION + 1 });
  });

  it('reads an empty sheet (headers only)', () => {
    assert.deepEqual(run({ weeklyPlan: plan([]), recipes: recipes([]), settings: tab(SCHEMA.settings, []) }), { status: 'ok', events: [] });
  });
});

describe('readTab', () => {
  it('skips blank rows and gives recipes typed without an id one', () => {
    const { rows } = readTab('recipes', recipes([{}, chana, { Title: 'New Dish' }]));
    assert.equal(rows.length, 2);
    assert.equal(rows[0].Recipe_ID, 'chana');
    assert.ok(rows[1].Recipe_ID);
  });
});

describe('unreadableVersion', () => {
  const row = (Value) => [{ Section: 'Schema', Name: 'Version', Value }];
  it('reads this version and the ones it upgrades from', () => {
    assert.equal(unreadableVersion(row(SCHEMA_VERSION), []), null);
    assert.equal(unreadableVersion(row(2), []), null);
  });
  it('names a version it can’t read', () => {
    assert.equal(unreadableVersion(row(1), []), 1);
    assert.equal(unreadableVersion(row(SCHEMA_VERSION + 1), []), SCHEMA_VERSION + 1);
  });
  it('reads a sheet without a version unless its recipes are in the old layout', () => {
    assert.equal(unreadableVersion([], [chana]), null);
    assert.equal(unreadableVersion([], [{ Ingredients_JSON: '[{"name":"Salt","qty":"1"}]' }]), 0);
  });
});

describe('problemText', () => {
  const tabs = { weeklyPlan: 'Plan', recipes: 'Recipes' };
  it('explains each problem', () => {
    assert.equal(problemText({ status: 'missingTab', tab: 'weeklyPlan' }, tabs), 'The sheet has no "Plan" tab. Set tabs.weeklyPlan in Config.js to the tab\'s name, as in the app.');
    assert.equal(
      problemText({ status: 'columns', tab: 'recipes', columns: ['Heads_Up_JSON'] }, tabs),
      'The "Recipes" tab has no Heads_Up_JSON column. If you renamed it, add the header to columns.recipes in Config.js, for example { Heads_Up_JSON: \'Your header\' }.',
    );
    assert.match(problemText({ status: 'columns', tab: 'weeklyPlan', columns: ['Date_ISO', 'Recipe_ID_Assigned'] }, tabs), /no Date_ISO, Recipe_ID_Assigned columns\. If you renamed them/);
    assert.equal(
      problemText({ status: 'version', sheetVersion: 9 }, tabs),
      `The sheet is on version 9, and this script reads version ${SCHEMA_VERSION} or 2. Update Code.js from the MealCaster repo (apps-script/README.md), or sync the sheet with the app first. Nothing in the calendar was changed.`,
    );
    assert.match(problemText({ status: 'version', sheetVersion: 0 }, tabs), /^The sheet has no version and its recipes are in an old layout/);
  });
});
