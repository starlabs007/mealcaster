// The heads-up calendar's Apps Script (apps-script/, #303): Code.js is what the sources build, and run with Config.js
// against fake Google services it keeps the calendar in step with the sheet.

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildCode, escapeHidden, OUTPUT } from '../apps-script/build.js';
import { SCHEMA, SCHEMA_VERSION } from '../src/lib/schema.js';

const code = readFileSync(OUTPUT, 'utf8');
const configCode = readFileSync(new URL('../apps-script/Config.js', import.meta.url), 'utf8');

describe('Code.js', () => {
  it('is what the sources build (run npm run build:apps-script)', async () => {
    assert.equal(code, await buildCode());
  });

  it('writes invisible characters from the sources as escapes', () => {
    assert.equal(escapeHidden('a\u2068b\u2069 c\t\u{F0000}'), 'a\\u2068b\\u2069 c\t\\udb80\\udc00');
    assert.match(code, /const START = "\\u2068";/);
  });

  it('keeps to syntax Apps Script runs and lists the functions to run', () => {
    assert.doesNotMatch(code, /\?\?|\?\.[a-zA-Z_$[(]|\bimport\s*[({]|\bexport\s|import\.meta/);
    for (const fn of ['setup', 'runNow', 'onTimer', 'pause', 'uninstall']) assert.match(code, new RegExp(`^function ${fn}\\(\\)`, 'm'));
    assert.match(code, /^ \* @OnlyCurrentDoc$/m);
  });
});

// ---- Fake Google services ---------------------------------------------------------------------------------------

const SHEET_TZ = 'Europe/London';
const NOW = Date.parse('2026-12-14T07:00:00Z');

function makeWorld() {
  const context = vm.createContext({ console: { log() {}, warn() {}, error() {} } });
  // The script's `new Date()` is NOW; dates are made in the context so `instanceof Date` holds there.
  vm.runInContext(
    `const RealDate = Date;
     globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(${NOW}); } static now() { return ${NOW}; } };`,
    context,
  );
  const date = (iso) => vm.runInContext(`new Date(${JSON.stringify(iso)})`, context);

  const logs = [];
  const say = (kind) => (format, ...args) => logs.push([kind, args.reduce((s, a) => s.replace('%s', String(a)), String(format))]);
  context.console = { log: say('log'), warn: say('warn'), error: say('error') };

  const tabs = new Map();
  context.SpreadsheetApp = {
    getActiveSpreadsheet: () => ({
      getSpreadsheetTimeZone: () => SHEET_TZ,
      getSheetByName: (name) => (tabs.has(name) ? { getDataRange: () => ({ getValues: () => tabs.get(name).map((r) => [...r]) }) } : null),
    }),
  };

  const calendars = [];
  let nextId = 1;
  const makeEvent = (calendar, title, start, end, description) => {
    const event = {
      title, start, end, description, tags: {}, popups: [], deleted: false,
      getTag: (k) => event.tags[k] ?? null,
      setTag: (k, v) => { event.tags[k] = v; },
      getStartTime: () => event.start,
      getEndTime: () => event.end,
      getTitle: () => event.title,
      getDescription: () => event.description,
      getPopupReminders: () => [...event.popups],
      setTime: (s, e) => { event.start = s; event.end = e; },
      setTitle: (t) => { event.title = t; },
      setDescription: (d) => { event.description = d; },
      removeAllReminders: () => { event.popups = []; },
      addPopupReminder: (m) => { event.popups.push(m); },
      deleteEvent: () => { calendar.events.splice(calendar.events.indexOf(event), 1); },
    };
    calendar.events.push(event);
    return event;
  };
  context.CalendarApp = {
    getCalendarById: (id) => calendars.find((c) => c.id === id) ?? null,
    getOwnedCalendarsByName: (name) => calendars.filter((c) => c.name === name),
    createCalendar: (name, options) => {
      const calendar = {
        id: `cal${nextId++}`, name, options, events: [],
        getId: () => calendar.id,
        getName: () => calendar.name,
        setName: (n) => { calendar.name = n; },
        deleteCalendar: () => { calendars.splice(calendars.indexOf(calendar), 1); },
        getEvents: (from, to) => calendar.events.filter((e) => e.end > from && e.start < to),
        createEvent: (title, start, end, opts) => makeEvent(calendar, title, start, end, opts?.description ?? ''),
      };
      calendars.push(calendar);
      return calendar;
    },
  };

  const triggers = [];
  context.ScriptApp = {
    newTrigger: (fn) => ({ timeBased: () => ({ everyMinutes: (n) => ({ create: () => triggers.push({ fn, n, getHandlerFunction: () => fn }) }) }) }),
    getProjectTriggers: () => [...triggers],
    deleteTrigger: (t) => triggers.splice(triggers.indexOf(t), 1),
  };
  const properties = {};
  context.PropertiesService = {
    getScriptProperties: () => ({
      getProperty: (k) => properties[k] ?? null,
      setProperty: (k, v) => { properties[k] = v; },
      deleteProperty: (k) => { delete properties[k]; },
    }),
  };
  context.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) };
  // Google's own formatting, written apart from the module's.
  context.Utilities = {
    formatDate: (d, tz) => {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(d).map((x) => [x.type, x.value]));
      return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
    },
  };

  vm.runInContext(configCode, context, { filename: 'Config.js' });
  vm.runInContext(code, context, { filename: 'Code.js' });
  return { context, date, tabs, calendars, triggers, logs, events: () => calendars[0]?.events ?? [] };
}

const row = (columns, values) => columns.map((c) => values[c] ?? '');
const soak = '[{"text":"Soak the chickpeas overnight.","daysBefore":1}]';

describe('the script against fake Google services', () => {
  /** @type {ReturnType<typeof makeWorld>} */
  let world;
  const setPlan = (...rows) => world.tabs.set('WeeklyPlan', [SCHEMA.weeklyPlan, ...rows.map((r) => row(SCHEMA.weeklyPlan, r))]);
  const setRecipes = (...rows) => world.tabs.set('Recipes', [SCHEMA.recipes, ...rows.map((r) => row(SCHEMA.recipes, r))]);
  const setVersion = (v) => world.tabs.set('Settings', [SCHEMA.settings, ['Schema', 'Version', v]]);
  const summary = () => world.events().map((e) => [e.tags.mealcasterKey ?? null, e.start.toISOString(), e.title, e.popups]);

  beforeEach(() => {
    world = makeWorld();
    setRecipes({ Recipe_ID: 'chana', Title: 'Chana Masala', Heads_Up_JSON: soak });
    setPlan({ Date_ISO: world.date('2026-12-18T00:00:00Z'), Recipe_ID_Assigned: 'chana' });
    setVersion(SCHEMA_VERSION);
  });

  it('setup creates the calendar, the 15-minute timer and the events', () => {
    world.context.setup();
    assert.equal(world.calendars.length, 1);
    assert.equal(world.calendars[0].name, 'MealCaster');
    assert.equal(world.calendars[0].options.timeZone, SHEET_TZ);
    assert.deepEqual(world.triggers.map((t) => [t.fn, t.n]), [['onTimer', 15]]);
    assert.deepEqual(summary(), [['2026-12-18|chana|0', '2026-12-17T19:00:00.000Z', 'Heads-up: Soak the chickpeas overnight — for Friday’s Chana Masala', [0]]]);
    assert.equal(world.events()[0].description, 'https://starlabs007.github.io/mealcaster/#/recipe/chana?day=2026-12-18');
    assert.deepEqual(world.logs.at(-1), ['log', '1 heads-up event in the next 7 days. Added 1, changed 0, removed 0.']);
  });

  it('setup again keeps one calendar and one timer', () => {
    world.context.setup();
    world.context.setup();
    assert.equal(world.calendars.length, 1);
    assert.equal(world.triggers.length, 1);
    assert.equal(world.events().length, 1);
  });

  it('a timer run with nothing new changes nothing and logs nothing', () => {
    world.context.setup();
    const before = world.events()[0];
    const logged = world.logs.length;
    world.context.onTimer();
    assert.equal(world.events()[0], before);
    assert.equal(world.logs.length, logged);
  });

  it('follows a moved dinner, a changed heads-up and a removed dinner, and leaves your own events alone', () => {
    world.context.setup();
    const mine = world.calendars[0].createEvent('Mine', world.date('2026-12-16T12:00:00Z'), world.date('2026-12-16T13:00:00Z'));

    setPlan({ Date_ISO: '2026-12-19', Recipe_ID_Assigned: 'chana' });
    world.context.onTimer();
    assert.deepEqual(summary().map((s) => s[0]), [null, '2026-12-19|chana|0']);

    setRecipes({ Recipe_ID: 'chana', Title: 'Chana Masala', Heads_Up_JSON: '[{"text":"Soak the beans.","daysBefore":1}]' });
    const event = world.events()[1];
    world.context.onTimer();
    assert.equal(world.events()[1], event, 'updated in place');
    assert.equal(event.title, 'Heads-up: Soak the beans — for Saturday’s Chana Masala');

    setPlan();
    world.context.runNow();
    assert.deepEqual(world.events(), [mine]);
    assert.deepEqual(world.logs.at(-1), ['log', '0 heads-up events in the next 7 days. Added 0, changed 0, removed 1.']);
  });

  it('stops on a sheet version it can’t read and changes nothing', () => {
    world.context.setup();
    setVersion(SCHEMA_VERSION + 1);
    setPlan();
    assert.throws(() => world.context.onTimer(), new RegExp(`The sheet is on version ${SCHEMA_VERSION + 1}`));
    assert.equal(world.events().length, 1);
  });

  it('stops before setup with a clear message', () => {
    assert.throws(() => world.context.runNow(), /There is no "MealCaster" calendar yet\. Run setup first\./);
  });

  it('warns about a wrong setting and uses the default', () => {
    world.context.CONFIG.eveningTime = '7pm';
    world.context.setup();
    assert.ok(world.logs.some(([kind, text]) => kind === 'warn' && text.startsWith('Config.js: eveningTime')));
    assert.equal(world.events()[0].start.toISOString(), '2026-12-17T19:00:00.000Z');
  });

  it('finds the calendar again by its id after a rename', () => {
    world.context.setup();
    world.calendars[0].name = 'Dinner prep';
    world.context.runNow();
    assert.equal(world.calendars.length, 1);
  });

  it('pause stops the timer; uninstall also deletes the calendar', () => {
    world.context.setup();
    world.context.pause();
    assert.equal(world.triggers.length, 0);
    assert.equal(world.calendars.length, 1);
    world.context.setup();
    world.context.uninstall();
    assert.equal(world.triggers.length, 0);
    assert.equal(world.calendars.length, 0);
  });
});
