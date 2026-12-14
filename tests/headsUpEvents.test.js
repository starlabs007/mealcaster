// Heads-up calendar events (src/lib/headsUpEvents.js, #303): the events the Apps Script keeps in the MealCaster
// Google Calendar, and how it reconciles them with what the calendar holds.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calendarConfig, cellDate, DEFAULT_CONFIG, isoInZone, parseTime, recipeLink, reconcile, wallTime, wantedEvents, zonedInstant } from '../src/lib/headsUpEvents.js';
import { hrefFor } from '../src/lib/routes.js';

const LONDON = 'Europe/London';
const LA = 'America/Los_Angeles';
const soak = { text: 'Soak the chickpeas overnight.', daysBefore: 1 };
const duck = { text: 'Order the duck.', daysBefore: 2 };
const butter = { text: 'Take the butter out.', daysBefore: 0 };

const recipeRow = (id, title, headsUps) => ({ Recipe_ID: id, Title: title, Heads_Up_JSON: headsUps == null ? '' : JSON.stringify(headsUps) });
const recipes = [
  recipeRow('chana', 'Chana Masala', [soak]),
  recipeRow('duck', 'Roast Duck', [duck, butter]),
  recipeRow('salad', 'Green Salad'),
];
const planRow = (iso, id = '', notes = '') => ({ Date_ISO: iso, Day_Of_Week: '', Recipe_ID_Assigned: id, Completed_Flag: false, Custom_Notes: notes });

// Monday 14 December 2026, 07:00 in London (GMT, so UTC too).
const now = new Date('2026-12-14T07:00:00Z');
const config = { timeZone: LONDON, appUrl: 'https://example.test/app/' };
const run = (plan, extra = {}) => wantedEvents({ plan, recipes, config: { ...config, ...extra }, now: extra.now ?? now });
const summary = (events) => events.map((e) => [e.key, e.start.toISOString()]);

describe('wantedEvents', () => {
  it('puts a one-day heads-up at 19:00 the evening before, with the title, link and alarm', () => {
    const [event, ...rest] = run([planRow('2026-12-18', 'chana')]);
    assert.equal(rest.length, 0);
    assert.deepEqual(event, {
      key: '2026-12-18|chana|0',
      start: new Date('2026-12-17T19:00:00Z'),
      end: new Date('2026-12-17T19:15:00Z'),
      title: 'Heads-up: Soak the chickpeas overnight — for Friday’s Chana Masala',
      description: 'https://example.test/app/#/recipe/chana?day=2026-12-18',
      alarms: [0],
    });
  });

  it('puts a two-day heads-up two evenings before and an on-the-day one at 08:00, keyed by index', () => {
    assert.deepEqual(summary(run([planRow('2026-12-19', 'duck')])), [
      ['2026-12-19|duck|0', '2026-12-17T19:00:00.000Z'],
      ['2026-12-19|duck|1', '2026-12-19T08:00:00.000Z'],
    ]);
  });

  it('takes the times, length and alarms from the config', () => {
    const events = run([planRow('2026-12-19', 'duck')], { eveningTime: '20:30', morningTime: '7:15', durationMinutes: 30, alarmMinutes: [60, 0, 60] });
    assert.deepEqual(summary(events), [
      ['2026-12-19|duck|0', '2026-12-17T20:30:00.000Z'],
      ['2026-12-19|duck|1', '2026-12-19T07:15:00.000Z'],
    ]);
    assert.equal(events[0].end.toISOString(), '2026-12-17T21:00:00.000Z');
    assert.deepEqual(events[0].alarms, [0, 60]);
  });

  it('falls back to the default times when the config times are not times', () => {
    assert.deepEqual(summary(run([planRow('2026-12-18', 'chana')], { eveningTime: '7pm' })), [['2026-12-18|chana|0', '2026-12-17T19:00:00.000Z']]);
  });

  it('gives a night off, an empty evening, a recipe without heads-ups and an unknown recipe nothing', () => {
    const plan = [planRow('2026-12-16', '', 'Dining out'), planRow('2026-12-17'), planRow('2026-12-18', 'salad'), planRow('2026-12-19', 'gone')];
    assert.deepEqual(run(plan), []);
  });

  it('gives an empty plan nothing', () => {
    assert.deepEqual(run([]), []);
  });

  it('gives a recipe with a Heads_Up_JSON cell that does not parse nothing, and reads plain text as on the day', () => {
    const rows = [{ Recipe_ID: 'bad', Title: 'Bad', Heads_Up_JSON: '[{"text": "Soak' }, { Recipe_ID: 'plain', Title: 'Plain', Heads_Up_JSON: 'Buy bread.' }];
    const events = wantedEvents({ plan: [planRow('2026-12-16', 'bad'), planRow('2026-12-17', 'plain')], recipes: rows, config, now });
    assert.deepEqual(summary(events), [['2026-12-17|plain|0', '2026-12-17T08:00:00.000Z']]);
  });

  it('leaves out a heads-up whose time has passed, and keeps one still to come today', () => {
    // 07:00 Monday: Monday's 08:00 heads-up is still to come; the two-day one for Tuesday was due Sunday evening.
    assert.deepEqual(summary(run([planRow('2026-12-14', 'duck'), planRow('2026-12-15', 'duck')])), [
      ['2026-12-14|duck|1', '2026-12-14T08:00:00.000Z'],
      ['2026-12-15|duck|1', '2026-12-15T08:00:00.000Z'],
    ]);
    // At 08:00 sharp the first has started.
    assert.deepEqual(summary(run([planRow('2026-12-14', 'duck')], { now: new Date('2026-12-14T08:00:00Z') })), []);
  });

  it('leaves out past dinners', () => {
    assert.deepEqual(run([planRow('2026-12-13', 'duck')]), []);
  });

  it('looks ahead seven days by the day the heads-up is due', () => {
    // Due Monday 21st (evening before the 22nd): seven days ahead, in. Due the 22nd: out.
    assert.deepEqual(summary(run([planRow('2026-12-22', 'chana'), planRow('2026-12-23', 'chana')])), [['2026-12-22|chana|0', '2026-12-21T19:00:00.000Z']]);
    assert.deepEqual(summary(run([planRow('2026-12-23', 'chana')], { lookaheadDays: 8 })), [['2026-12-23|chana|0', '2026-12-22T19:00:00.000Z']]);
  });

  it('moves the event with a moved dinner (a new key)', () => {
    const before = run([planRow('2026-12-18', 'chana')]);
    const after = run([planRow('2026-12-17'), planRow('2026-12-19', 'chana')]);
    assert.deepEqual(summary(after), [['2026-12-19|chana|0', '2026-12-18T19:00:00.000Z']]);
    const changes = reconcile(after, before, now);
    assert.deepEqual(changes.remove.map((e) => e.key), ['2026-12-18|chana|0']);
    assert.deepEqual(changes.create.map((e) => e.key), ['2026-12-19|chana|0']);
  });

  it('takes the first row of an evening listed twice, like sync', () => {
    assert.deepEqual(summary(run([planRow('2026-12-18', 'chana'), planRow('2026-12-18', 'duck')])), [['2026-12-18|chana|0', '2026-12-17T19:00:00.000Z']]);
    // The app shows a night off (or an empty evening) when that row comes first, so the calendar does too.
    assert.deepEqual(run([planRow('2026-12-18', '', 'Dining out'), planRow('2026-12-18', 'chana')]), []);
    assert.deepEqual(run([planRow('2026-12-18'), planRow('2026-12-18', 'chana')]), []);
  });

  it('reads Date_ISO as Sheets dates and as text', () => {
    // SpreadsheetApp gives a date cell as midnight in the sheet's time zone.
    const plan = [planRow(new Date('2026-12-18T08:00:00Z'), 'chana')];
    const events = wantedEvents({ plan, recipes, config: { ...config, timeZone: LA }, now });
    assert.deepEqual(events.map((e) => e.key), ['2026-12-18|chana|0']);
    assert.deepEqual(run([planRow('2026-12-8', 'chana'), planRow('not a date', 'chana'), planRow('2026-12-18 ', 'chana')]).map((e) => e.key), ['2026-12-18|chana|0']);
  });

  it('works in the sheet’s time zone, not UTC', () => {
    // 18:00 Monday in Los Angeles is already Tuesday in UTC. Tuesday's dinner still gets Monday evening's heads-up.
    const evening = new Date('2026-12-15T02:00:00Z');
    const events = wantedEvents({ plan: [planRow('2026-12-15', 'chana')], recipes, config: { ...config, timeZone: LA }, now: evening });
    assert.deepEqual(summary(events), [['2026-12-15|chana|0', '2026-12-15T03:00:00.000Z']]);
  });

  it('keeps 19:00 local across a clock change', () => {
    // London goes to BST on Sunday 29 March 2026: Saturday 19:00 is GMT, Sunday 19:00 is BST.
    const march = new Date('2026-03-27T12:00:00Z');
    const plan = [planRow('2026-03-29', 'chana'), planRow('2026-03-30', 'chana')];
    assert.deepEqual(summary(wantedEvents({ plan, recipes, config, now: march })), [
      ['2026-03-29|chana|0', '2026-03-28T19:00:00.000Z'],
      ['2026-03-30|chana|0', '2026-03-29T18:00:00.000Z'],
    ]);
  });

  it('links the way the app does', () => {
    // Recipe ids are letters, digits, _ and - (routes.js recipeRouteId), so neither form escapes anything.
    for (const [id, day] of [['chana', '2026-12-18'], ['custom-pho-bo-x1z9', '2027-01-02']]) {
      assert.equal(recipeLink(id, day), hrefFor(`/recipe/${id}`, { day }));
    }
  });

  it('leaves out the link without an app URL', () => {
    assert.equal(run([planRow('2026-12-18', 'chana')], { appUrl: '' })[0].description, '');
  });
});

describe('calendarConfig', () => {
  it('fills in missing settings with the defaults', () => {
    const { config: cfg, problems } = calendarConfig({ timeZone: LONDON, eveningTime: undefined, appUrl: null });
    assert.deepEqual(cfg, { ...DEFAULT_CONFIG, alarmMinutes: [0], timeZone: LONDON });
    assert.deepEqual(problems, []);
  });

  it('keeps good settings, sorting the alarms and dropping repeats', () => {
    const good = { timeZone: LA, eveningTime: '18:30', morningTime: '6:00', durationMinutes: 5, alarmMinutes: [30, 0, 30], lookaheadDays: 0, appUrl: '' };
    assert.deepEqual(calendarConfig(good), { config: { ...good, alarmMinutes: [0, 30] }, problems: [] });
  });

  it('uses the default for a wrong setting and names it', () => {
    const { config: cfg, problems } = calendarConfig({ timeZone: LONDON, eveningTime: '7pm', durationMinutes: 0, alarmMinutes: [0, -5], lookaheadDays: '7' });
    assert.equal(cfg.eveningTime, '19:00');
    assert.equal(cfg.durationMinutes, 15);
    assert.deepEqual(cfg.alarmMinutes, [0]);
    assert.equal(cfg.lookaheadDays, 7);
    assert.deepEqual(problems, [
      'eveningTime: "7pm" isn\'t valid, so "19:00" is used.',
      'alarmMinutes: [0,-5] isn\'t valid, so [0] is used.',
      'durationMinutes: 0 isn\'t valid, so 15 is used.',
      'lookaheadDays: "7" isn\'t valid, so 7 is used.',
    ]);
  });

  it('gives no alarms for an empty list', () => {
    assert.deepEqual(run([planRow('2026-12-18', 'chana')], { alarmMinutes: [] })[0].alarms, []);
  });
});

describe('time helpers', () => {
  it('formats the wall-clock time in a time zone', () => {
    assert.equal(wallTime(new Date('2026-12-15T03:05:00Z'), LA), '2026-12-14 19:05');
    assert.equal(wallTime(new Date('2026-12-14T23:00:00Z'), LONDON), '2026-12-14 23:00');
  });

  it('parses HH:MM', () => {
    assert.equal(parseTime('19:00'), 1140);
    assert.equal(parseTime('7:05'), 425);
    assert.equal(parseTime('24:00'), null);
    assert.equal(parseTime('7pm'), null);
    assert.equal(parseTime(undefined), null);
  });

  it('turns a wall-clock time into an instant in a time zone', () => {
    assert.equal(zonedInstant('2026-07-01', 19 * 60, LONDON).toISOString(), '2026-07-01T18:00:00.000Z');
    assert.equal(zonedInstant('2026-12-14', 19 * 60, LA).toISOString(), '2026-12-15T03:00:00.000Z');
    assert.equal(zonedInstant('2026-12-14', 8 * 60, 'Asia/Ho_Chi_Minh').toISOString(), '2026-12-14T01:00:00.000Z');
  });

  it('moves a time the clocks skip to after the change, and takes the first of a time that happens twice', () => {
    // 01:30 on 29 March 2026 doesn't exist in London (01:00 GMT → 02:00 BST): it lands at 02:30 BST.
    assert.equal(zonedInstant('2026-03-29', 90, LONDON).toISOString(), '2026-03-29T01:30:00.000Z');
    // 01:30 on 25 October 2026 happens twice (BST, then GMT): the first, BST.
    assert.equal(zonedInstant('2026-10-25', 90, LONDON).toISOString(), '2026-10-25T00:30:00.000Z');
  });

  it('reads the calendar date of an instant in a time zone', () => {
    assert.equal(isoInZone(new Date('2026-12-15T02:00:00Z'), LA), '2026-12-14');
    assert.equal(isoInZone(new Date('2026-12-14T23:30:00Z'), 'Pacific/Auckland'), '2026-12-15');
  });

  it('reads date cells', () => {
    assert.equal(cellDate('2026-1-5', LONDON), '2026-01-05');
    assert.equal(cellDate(new Date('2026-01-05T00:00:00Z'), LONDON), '2026-01-05');
    assert.equal(cellDate(new Date('x'), LONDON), '');
    assert.equal(cellDate('', LONDON), '');
    assert.equal(cellDate(45000, LONDON), '');
  });
});

describe('reconcile', () => {
  const at = (iso) => new Date(iso);
  const event = (key, start, extra = {}) => ({
    key, start: at(start), end: new Date(at(start).getTime() + 15 * 60_000), title: `T ${key}`, description: '', alarms: [0], ...extra,
  });

  it('creates new events, updates changed ones and leaves matching ones alone', () => {
    const wanted = [event('a', '2026-12-15T19:00:00Z'), event('b', '2026-12-16T19:00:00Z', { title: 'New' }), event('c', '2026-12-17T19:00:00Z')];
    const existing = [event('b', '2026-12-16T19:00:00Z'), event('c', '2026-12-17T19:00:00Z', { alarms: [0] })];
    const { create, update, remove } = reconcile(wanted, existing, now);
    assert.deepEqual(create.map((e) => e.key), ['a']);
    assert.deepEqual(update.map((u) => [u.event.key, u.to.title]), [['b', 'New']]);
    assert.deepEqual(remove, []);
  });

  it('updates an event whose time or alarms changed', () => {
    const wanted = [event('a', '2026-12-15T20:00:00Z'), event('b', '2026-12-16T19:00:00Z', { alarms: [0, 60] })];
    const existing = [event('a', '2026-12-15T19:00:00Z'), event('b', '2026-12-16T19:00:00Z', { alarms: [60, 0] }), ];
    assert.deepEqual(reconcile(wanted, existing, now).update.map((u) => u.event.key), ['a']);
    assert.deepEqual(reconcile(wanted, [{ key: 'a', start: at('2026-12-15T20:00:00Z') }], now).update.map((u) => u.event.key), ['a']);
  });

  it('deletes future events nobody wants any more, and a second copy of a key', () => {
    const wanted = [event('a', '2026-12-15T19:00:00Z')];
    const existing = [event('a', '2026-12-15T19:00:00Z'), event('a', '2026-12-15T19:00:00Z'), event('gone', '2026-12-16T19:00:00Z')];
    const { create, update, remove } = reconcile(wanted, existing, now);
    assert.deepEqual([create, update], [[], []]);
    assert.deepEqual(remove.map((e) => e.key), ['a', 'gone']);
    assert.equal(remove[0], existing[1]);
  });

  it('leaves started events and events without a key alone', () => {
    const existing = [event('past', '2026-12-13T19:00:00Z'), event('now', '2026-12-14T07:00:00Z'), { start: at('2026-12-20T10:00:00Z'), title: 'Mine' }];
    assert.deepEqual(reconcile([], existing, now), { create: [], update: [], remove: [] });
  });

  it('does not create again an event that has started under the same key', () => {
    const existing = [event('a', '2026-12-14T06:00:00Z')];
    assert.deepEqual(reconcile([event('a', '2026-12-14T09:00:00Z')], existing, now), { create: [], update: [], remove: [] });
  });

  it('creates everything in an empty calendar', () => {
    const wanted = run([planRow('2026-12-19', 'duck')]);
    assert.deepEqual(reconcile(wanted, [], now).create, wanted);
  });
});
