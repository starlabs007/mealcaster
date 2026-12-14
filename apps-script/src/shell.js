// ---- MealCaster heads-up calendar: the Apps Script part --------------------------------------------------------
// Reads the sheet, talks to Google Calendar and runs on a timer. Every decision (which dinners, which events, what to
// change) is in `MealCasterCalendar` above, built from the app's own modules. Settings are in Config.js.
//
// Run from the editor (Run ▸ pick the function):
//   setup     once: asks for permission, creates the calendar and the 15-minute timer, then runs
//   runNow    update the calendar now and log what changed
//   pause     stop the timer (the calendar stays); `setup` starts it again
//   uninstall stop the timer and delete the calendar

/* global MealCasterCalendar, CONFIG, SpreadsheetApp, CalendarApp, ScriptApp, PropertiesService, LockService, Utilities */

/** Each event's tag holding its key (dinner date|recipe id|heads-up index). */
var EVENT_KEY_TAG = 'mealcasterKey';
/** Script property holding the calendar's id, so renaming the calendar doesn't lose it. */
var CALENDAR_ID_PROPERTY = 'calendarId';
var TIMER_FUNCTION = 'onTimer';
var TIMER_MINUTES = 15;
/** Events this far ahead are read back each run, so ones from a longer look-ahead are still found and removed. */
var READ_AHEAD_DAYS = 400;
var DAY_MS = 86400000;

function setup() {
  var timeZone = timeZone_();
  checkTimeZone_(timeZone);
  var calendar = calendar_({ create: true, timeZone: timeZone });
  removeTimers_();
  ScriptApp.newTrigger(TIMER_FUNCTION).timeBased().everyMinutes(TIMER_MINUTES).create();
  console.log('The "%s" calendar is ready. It updates every %s minutes.', calendar.getName(), TIMER_MINUTES);
  runNow();
}

function runNow() {
  update_(true);
}

/** The timer's function. A problem is thrown, so Google emails you about failed runs. */
function onTimer() {
  update_(false);
}

function pause() {
  var removed = removeTimers_();
  console.log(removed ? 'Paused: the timer is off. Run setup to start it again.' : 'There was no timer to stop.');
}

function uninstall() {
  removeTimers_();
  var calendar = calendar_({ create: false });
  if (calendar) {
    var name = calendar.getName();
    calendar.deleteCalendar();
    console.log('Deleted the "%s" calendar and stopped the timer.', name);
  } else {
    console.log('Stopped the timer. There was no calendar to delete.');
  }
  PropertiesService.getScriptProperties().deleteProperty(CALENDAR_ID_PROPERTY);
}

/** Brings the calendar in step with the sheet. @param {boolean} verbose log even when nothing changed */
function update_(verbose) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    console.warn('Another run is still working, so this one stopped.');
    return;
  }
  try {
    var timeZone = timeZone_();
    checkTimeZone_(timeZone);
    var checked = MealCasterCalendar.calendarConfig(Object.assign({}, CONFIG, { timeZone: timeZone }));
    checked.problems.forEach(function (problem) {
      console.warn('Config.js: ' + problem);
    });

    var now = new Date();
    var result = MealCasterCalendar.eventsFromSheet({
      values: tabValues_(),
      columns: CONFIG.columns || {},
      config: checked.config,
      now: now,
    });
    if (result.status !== 'ok') throw new Error(MealCasterCalendar.problemText(result, CONFIG.tabs || {}));

    var calendar = calendar_({ create: false });
    if (!calendar) throw new Error('There is no "' + CONFIG.calendarName + '" calendar yet. Run setup first.');
    var existing = calendar
      .getEvents(new Date(now.getTime() - DAY_MS), new Date(now.getTime() + READ_AHEAD_DAYS * DAY_MS))
      .map(readEvent_);
    var changes = MealCasterCalendar.reconcile(result.events, existing, now);

    changes.remove.forEach(function (event) {
      event.handle.deleteEvent();
    });
    changes.update.forEach(function (change) {
      writeEvent_(change.event.handle, change.to);
    });
    changes.create.forEach(function (event) {
      var created = calendar.createEvent(event.title, event.start, event.end, { description: event.description });
      created.setTag(EVENT_KEY_TAG, event.key);
      setAlarms_(created, event.alarms);
    });

    var changed = changes.create.length + changes.update.length + changes.remove.length;
    if (verbose || changed) {
      console.log(
        '%s heads-up %s in the next %s days. Added %s, changed %s, removed %s.',
        result.events.length,
        result.events.length === 1 ? 'event' : 'events',
        checked.config.lookaheadDays,
        changes.create.length,
        changes.update.length,
        changes.remove.length
      );
    }
  } finally {
    lock.releaseLock();
  }
}

/** The three tabs' cells; null for a tab the sheet doesn't have. */
function tabValues_() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var tabs = CONFIG.tabs || {};
  var read = function (name) {
    var sheet = name ? spreadsheet.getSheetByName(name) : null;
    return sheet ? sheet.getDataRange().getValues() : null;
  };
  return { weeklyPlan: read(tabs.weeklyPlan), recipes: read(tabs.recipes), settings: read(tabs.settings) };
}

function timeZone_() {
  return CONFIG.timeZone || SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
}

/** Stops with a clear message if this runtime can't work out times in `timeZone` the way Google does. */
function checkTimeZone_(timeZone) {
  var probe = new Date();
  var ours;
  try {
    ours = MealCasterCalendar.wallTime(probe, timeZone);
  } catch (e) {
    throw new Error('"' + timeZone + '" is not a time zone this script knows (' + e.message + '). Check timeZone in Config.js.');
  }
  var google = Utilities.formatDate(probe, timeZone, 'yyyy-MM-dd HH:mm');
  if (ours !== google) {
    throw new Error('Times in ' + timeZone + ' come out wrong here (' + ours + ' instead of ' + google + '). Nothing was changed.');
  }
}

/**
 * The script's calendar: by its saved id, else the first calendar you own with the configured name.
 * @param {{ create: boolean, timeZone?: string }} options create it if there is none
 */
function calendar_(options) {
  var properties = PropertiesService.getScriptProperties();
  var name = CONFIG.calendarName || 'MealCaster';
  var id = properties.getProperty(CALENDAR_ID_PROPERTY);
  var calendar = id ? CalendarApp.getCalendarById(id) : null;
  if (!calendar) calendar = CalendarApp.getOwnedCalendarsByName(name)[0] || null;
  if (!calendar && options.create) calendar = CalendarApp.createCalendar(name, { timeZone: options.timeZone });
  if (calendar) {
    if (options.create && calendar.getName() !== name) calendar.setName(name);
    properties.setProperty(CALENDAR_ID_PROPERTY, calendar.getId());
  }
  return calendar;
}

/** A calendar event as the rules compare it, with the event itself as `handle`. */
function readEvent_(event) {
  return {
    key: event.getTag(EVENT_KEY_TAG),
    start: event.getStartTime(),
    end: event.getEndTime(),
    title: event.getTitle(),
    description: event.getDescription(),
    alarms: event.getPopupReminders(),
    handle: event,
  };
}

function writeEvent_(event, to) {
  event.setTime(to.start, to.end);
  event.setTitle(to.title);
  event.setDescription(to.description);
  setAlarms_(event, to.alarms);
}

/** Only these pop-ups: no email reminders and not the calendar's defaults. */
function setAlarms_(event, minutes) {
  event.removeAllReminders();
  minutes.forEach(function (m) {
    event.addPopupReminder(m);
  });
}

/** @returns {number} how many timers were removed */
function removeTimers_() {
  var removed = 0;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === TIMER_FUNCTION) {
      ScriptApp.deleteTrigger(trigger);
      removed++;
    }
  });
  return removed;
}
