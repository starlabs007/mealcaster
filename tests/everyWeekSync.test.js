// Reproduction: an every-week item ticked on next week's list on one device (desktop), then synced to another
// (phone). Both devices build their grocery rows with the real list code (buildWeekList, setStatus, applyGrocery),
// like grocery.svelte.js and sync.svelte.js do.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { emptyBase, runSync } from '../src/lib/sync/run.js';
import * as codec from '../src/lib/sync/codec.js';
import * as merge from '../src/lib/sync/deviceMerge.js';
import { groceryWeeks, provisionsSince } from '../src/lib/sync/schedule.js';
import { buildWeekList, emptyWeek } from '../src/lib/groceryList.js';
import { addByHand, setStatus } from '../src/lib/groceryOps.js';
import { addDays, fromISO, weekStartOf } from '../src/lib/dates.js';
import { INGREDIENTS_TAB, SETTINGS_TAB, TABS, fakeSheet, ingredient, recipe } from './fakes.js';

const NOW = new Date(2026, 11, 17, 12); // Thursday 17 Dec 2026; weeks start on Saturday
const THIS_WEEK = '2026-12-12';
const NEXT_WEEK = '2026-12-19';

/** A device with the app's grocery state, building its sheet rows the way sync.svelte.js does. */
function device({ ingredients = [], recipes = [], plan = {}, every = [] } = {}) {
  const d = {
    ingredients,
    recipes,
    plan,
    favorites: new Set(),
    settings: { tagColors: {}, returnToPlanner: true, weekStartDay: 6 },
    grocery: { weeks: {}, every },
    base: emptyBase('S1'),
  };
  const recipeOf = (id) => d.recipes.find((r) => r.id === id);
  const ingredientOf = (id) => d.ingredients.find((i) => i.id === id);
  d.week = (week) =>
    buildWeekList({
      week,
      thisWeek: THIS_WEEK,
      list: d.grocery.weeks[week] ?? emptyWeek(),
      dinners: Array.from({ length: 7 }, (_, i) => addDays(week, i))
        .filter((iso) => d.plan[iso]?.recipeId && recipeOf(d.plan[iso].recipeId))
        .map((iso) => ({ iso, recipe: recipeOf(d.plan[iso].recipeId) })),
      recipeOf,
      ingredientOf,
      every: d.grocery.every,
    });
  /** Names on a week's list, with their status. */
  d.list = (week) => d.week(week).lines.map((l) => `${l.ingredientId}:${l.status}`).sort();
  d.adapter = {
    localRows(tab) {
      if (tab === 'ingredients') return merge.ingredientRows(d.ingredients);
      if (tab === 'recipes') return merge.recipeRows(d.recipes, d.favorites);
      if (tab === 'weeklyPlan') return merge.planRows(d.plan);
      if (tab === 'settings') return codec.settingsToRows(d.settings);
      return merge.provisionRows(groceryWeeks(Object.keys(d.grocery.weeks), NOW).map((week) => ({ week, ...d.week(week) })));
    },
    apply(tab, final, fromSheet, columns) {
      if (!fromSheet.size) return; // like sync.svelte.js
      if (tab === 'ingredients') d.ingredients = merge.applyIngredients({ final, fromSheet, existing: d.ingredients, columns });
      else if (tab === 'recipes') d.recipes = merge.applyRecipes({ final, fromSheet, existing: d.recipes, favorites: [], columns, today: '2026-12-17' }).recipes;
      else if (tab === 'weeklyPlan') d.plan = merge.applyPlan({ final, fromSheet, entries: d.plan, columns });
      else if (tab === 'settings') d.settings = codec.settingsFromRows([...final.values()]);
      else {
        const idForName = () => '';
        d.grocery = merge.applyGrocery({ final, since: provisionsSince(NOW), thisWeek: THIS_WEEK, idForName, ...structuredClone(d.grocery) });
      }
    },
  };
  return d;
}

const sync = async (sheet, d) => {
  const result = await runSync({
    api: sheet.api,
    spreadsheetId: 'S1',
    tabs: [INGREDIENTS_TAB, ...TABS, SETTINGS_TAB],
    schemaCheck: {},
    autoAppendOptional: true,
    direction: 'bidirectional',
    base: d.base,
    local: d.adapter,
    provisionsSince: provisionsSince(NOW),
  });
  assert.equal(result.status, 'done');
  d.base = result.base;
  return result;
};

const carrotDish = recipe('stew', 'Stew', { ingredients: [{ title: 'Main', items: [{ id: 'carrot', qty: 2 }] }] });

describe('an every-week item ticked on next week’s list on another device', () => {
  it('is checked against the real date helpers', () => {
    assert.equal(weekStartOf(NOW), THIS_WEEK);
    assert.equal(weekStartOf(fromISO(NEXT_WEEK)), NEXT_WEEK);
  });

  for (const { name, desktopWeeks } of [
    { name: 'neither device had saved next week’s list', desktopWeeks: false },
    { name: 'both devices had saved next week’s list', desktopWeeks: true },
  ]) {
    it(`reaches the phone after syncing (${name})`, async () => {
      const sheet = fakeSheet();
      const desktop = device({
        ingredients: [ingredient('carrot', { aisle: 'Produce' }), ingredient('nuoc-mam')],
        recipes: [carrotDish],
        plan: { '2026-12-20': { recipeId: 'stew' } }, // next week's dinner uses carrots
      });
      // The phone starts empty and takes everything from the sheet.
      const phone = device();

      // Added on the desktop as every-week items, this week.
      addByHand(desktop.grocery, THIS_WEEK, 'carrot', '', true);
      addByHand(desktop.grocery, THIS_WEEK, 'nuoc-mam', '', true);
      if (desktopWeeks) desktop.grocery.weeks[NEXT_WEEK] = emptyWeek();
      await sync(sheet, desktop);
      await sync(sheet, phone);
      if (desktopWeeks) phone.grocery.weeks[NEXT_WEEK] ??= emptyWeek();
      await sync(sheet, phone);
      await sync(sheet, desktop);

      assert.deepEqual(phone.list(THIS_WEEK), ['carrot:need', 'nuoc-mam:need']);
      assert.deepEqual(desktop.list(THIS_WEEK), ['carrot:need', 'nuoc-mam:need']);

      // Tick Carrots on next week's list on the desktop.
      setStatus(desktop.grocery, NEXT_WEEK, THIS_WEEK, 'carrot', 'bought');
      assert.deepEqual(desktop.list(THIS_WEEK), ['nuoc-mam:need']);

      await sync(sheet, desktop);
      for (let i = 0; i < 3; i++) {
        await sync(sheet, phone);
        await sync(sheet, desktop);
      }

      const row = (week) => sheet.column('Provisions', 'Line_Key').map((k, i) => [sheet.column('Provisions', 'Week_Of')[i], k, sheet.column('Provisions', 'Status')[i]]).find(([w, k]) => w === week && k === 'ing:carrot');
      assert.equal(row(NEXT_WEEK)?.[2], 'Bought', 'the sheet has next week’s Carrots as bought');
      assert.deepEqual(phone.grocery.every.find((i) => i.ingredientId === 'carrot'), { ingredientId: 'carrot', note: '', status: 'bought', doneWeek: NEXT_WEEK });
      assert.deepEqual(phone.list(THIS_WEEK), desktop.list(THIS_WEEK), 'both devices show the same list this week');
      assert.deepEqual(phone.list(NEXT_WEEK), desktop.list(NEXT_WEEK), 'both devices show the same list next week');
    });
  }
});
