// MealCaster heads-up calendar: your settings. Setup steps are in apps-script/README.md.
//
// This file is yours: updating Code.js never changes it. After a change here, save, then run `setup` if you changed
// calendarName; anything else is picked up by the next run (within 15 minutes) or by `runNow`.

var CONFIG = {
  // Tab names as in the app (Tab names (advanced), on the step where you choose the spreadsheet). Only these three
  // tabs are read.
  tabs: {
    weeklyPlan: 'WeeklyPlan',
    recipes: 'Recipes',
    settings: 'Settings',
  },

  // Only if you renamed a column and matched it on the app's Column Conflicts screen: the app's column name → the
  // header in your sheet, for example  recipes: { Heads_Up_JSON: 'Prep ahead' }. Headers that differ only in case,
  // spaces or underscores ("recipe id") match without this.
  columns: {
    weeklyPlan: {},
    recipes: {},
    settings: {},
  },

  // The calendar the script owns. It creates it on `setup`; don't add your own events to it.
  calendarName: 'MealCaster',

  // When the alarm goes off (24-hour "HH:MM", in the time zone below):
  eveningTime: '19:00', // heads-ups due a day or more before the dinner (thaw or soak tonight)
  morningTime: '08:00', // heads-ups due on the dinner's day

  // Pop-up alarms, minutes before the event: [0] = when it starts; [0, 60] adds one an hour before.
  alarmMinutes: [0],

  // How long each event is, in minutes.
  durationMinutes: 15,

  // Heads-ups due from today up to this many days ahead get an event (the planner also looks 7 days ahead).
  lookaheadDays: 7,

  // The app's address. Each event links to its dinner's recipe there. '' = no link.
  appUrl: 'https://starlabs007.github.io/mealcaster/',

  // An IANA time zone like 'Europe/London'. '' = the spreadsheet's (File → Settings), which is almost always right.
  timeZone: '',
};
