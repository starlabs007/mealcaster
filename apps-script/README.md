# Heads-up alarms in Google Calendar

MealCaster shows a recipe's heads-up ("Soak the chickpeas overnight.") on the planner, but only while the app is
open. This Apps Script puts each heads-up into a **MealCaster** calendar in your Google Calendar as an event with an
alarm, so your phone reminds you even when the app is closed. Everyone you share the calendar with can get the
reminders too.

The script lives in your MealCaster spreadsheet. Every 15 minutes it reads the plan and the recipes and brings the
calendar up to date. The app itself doesn't change and needs no new permissions.

- [What it does](#what-it-does)
- [Set it up](#set-it-up) (about 10 minutes, once)
- [Get the reminders on your phone](#get-the-reminders-on-your-phone)
- [Share it with your household](#share-it-with-your-household)
- [Check that it works](#check-that-it-works)
- [Change, pause, update or remove it](#change-pause-update-or-remove-it)
- [Troubleshooting](#troubleshooting)
- [For developers](#for-developers)

## What it does

- **One event per heads-up** of each planned dinner, on the day the heads-up is due:
  - due a day or more before the dinner (thaw, soak, order): **19:00** that evening;
  - due on the dinner's day: **08:00** that morning.
- The event is called **"Heads-up: Soak the chickpeas overnight — for Friday’s Chana Masala"**, lasts 15 minutes and
  has one pop-up alarm when it starts. Its description links to the dinner's recipe in the app.
- It looks **7 days ahead**, like the planner.
- When you change the plan in the app (move a dinner, choose a different meal, make it a night off) or change a
  heads-up, the event moves, changes or disappears **within 15 minutes of the app syncing** to the sheet. The
  script reads the sheet, not your device: a change that hasn't synced yet isn't in the calendar yet.
- A heads-up whose time has already gone gets no event (the app tells you when you plan it).
- Events that have started are left as they are, as a record.
- **It only reads** the `WeeklyPlan`, `Recipes` and `Settings` tabs. It never writes to the sheet, and in the
  calendar it only touches the events it made. Don't add your own events to the MealCaster calendar: the script
  leaves them alone, but it's not their place.

All times and the number of days can be changed in `Config.gs` (see [Change the settings](#change-the-settings)).

## Set it up

Do this on a computer, signed in to the Google account that owns (or can edit) your MealCaster spreadsheet. The
calendar is made in that account.

### 1. Open the script editor

1. Open your MealCaster spreadsheet in Google Sheets.
2. Choose **Extensions → Apps Script**. A new tab opens with an "Untitled project" and a file called `Code.gs`.
3. Click **Untitled project** at the top and name it **MealCaster heads-up calendar**. Google shows this name on the
   permission screens.

### 2. Paste the two files

The script is two files: `Code.js` (the script; don't change it) and `Config.js` (your settings).

1. Open [`apps-script/Code.js`](Code.js) on GitHub and use the **Copy raw file** button (two squares, top right
   of the file).
2. In the editor, click `Code.gs`, select everything in it (Ctrl+A / Cmd+A) and paste over it.
3. Next to **Files**, click **+ → Script** and name the new file **Config** (the editor adds `.gs`).
4. Open [`apps-script/Config.js`](Config.js) on GitHub, copy it the same way, and paste it over everything in
   `Config.gs`.
5. Save with Ctrl+S / Cmd+S (or the disk icon).

### 3. Check the settings

Open `Config.gs`. Most people change nothing, but check:

- **`tabs`**: the names of your `WeeklyPlan`, `Recipes` and `Settings` tabs. If you renamed a tab when you connected
  the sheet in the app, use your name. In the app it's under **Tab names (advanced)** on the step where you
  choose the spreadsheet; in the sheet, it's the name on the tab at the bottom.
- **`columns`**: only if you renamed a column and matched it on the app's **Column Conflicts** screen. Headers that
  differ only in capitals, spaces or underscores ("recipe id assigned") already match.
- **`eveningTime`**, **`morningTime`**, **`alarmMinutes`**: when you want to be reminded.
- **`appUrl`**: leave it unless you run your own copy of the app.
- **`timeZone`**: leave it empty to use the spreadsheet's time zone (**File → Settings** in the sheet), which is
  almost always right.

Save again after a change.

### 4. Run `setup` and give permission

1. In the toolbar, choose **setup** in the function list (next to **Debug**) and click **Run**.
2. Google asks for permission: click **Review permissions** and choose your account.
3. You'll see **"Google hasn't verified this app"**. That's expected: it's your own script, not a published app.
   Click **Advanced**, then **Go to MealCaster heads-up calendar (unsafe)**.
4. Google lists what the script may do. If there are checkboxes, tick them all (**Select all**); the script needs
   all three:
   - **See, edit, share and permanently delete all the calendars you can access** — to make the MealCaster
     calendar and its events. It only changes that calendar.
   - **View and manage spreadsheets that this application has been installed in** — only this spreadsheet (the
     script is marked `@OnlyCurrentDoc`), and it only reads.
   - **Allow this application to run when you are not present** — for the 15-minute timer.
5. Click **Allow**.

The **Execution log** opens at the bottom and should end with something like:

```
The "MealCaster" calendar is ready. It updates every 15 minutes.
2 heads-up events in the next 7 days. Added 2, changed 0, removed 0.
```

`setup` has made the **MealCaster** calendar, a timer that runs every 15 minutes (see **Triggers**, the alarm-clock
icon on the left) and the first events. You can close the editor: the timer keeps running.

If the run stops with an error instead, see [Troubleshooting](#troubleshooting).

## Get the reminders on your phone

The alarms are pop-up notifications from Google Calendar. Each event carries its own alarm, so the calendar's
default notification settings don't matter for you (they do for the people you share with, see below).

**Google Calendar app (Android or iPhone)**

1. Install Google Calendar and sign in with the same Google account.
2. Open the menu (☰) and make sure **MealCaster** is ticked under your account.
3. Allow notifications for Google Calendar in the phone's settings (Android: **Settings → Apps → Calendar →
   Notifications**; iPhone: **Settings → Notifications → Google Calendar**).

**Apple Calendar on iPhone, iPad or Mac (without the Google app)**

1. Add the Google account: iPhone **Settings → Apps → Calendar → Calendar Accounts → Add Account → Google** (on
   older iOS: **Settings → Calendar → Accounts**), and turn **Calendars** on. On a Mac: **Calendar → Settings →
   Accounts → +**.
2. A calendar you made in Google isn't always synced to Apple devices. Open
   [calendar.google.com/calendar/syncselect](https://calendar.google.com/calendar/syncselect) on any browser, tick
   **MealCaster** and click **Save**.
3. In the Calendar app, tap **Calendars** and make sure **MealCaster** is ticked.
4. Allow notifications for Calendar (**Settings → Notifications → Calendar**).
5. **Check that an alarm comes through** (see [Check that it works](#check-that-it-works)): Apple Calendar reads
   Google's alarms over a different connection, and it's worth seeing one arrive.

## Share it with your household

Everyone who should be reminded needs a Google account.

1. On a computer, open [Google Calendar](https://calendar.google.com).
2. Under **My calendars**, point at **MealCaster**, click **⋮ → Settings and sharing**.
3. Under **Share with specific people or groups**, click **Add people and groups**, add their email and choose
   **See all event details**. Don't give anyone **Make changes to events**: the script would undo their changes.
4. They get an email; they open it and add the calendar.
5. **Each person sets their own alarm.** In Google Calendar, alarms belong to each person: the ones the script sets
   are yours. Each person opens **⋮ → Settings** for MealCaster in their own Google Calendar, goes to **Event
   notifications**, and adds **Notification, 0 minutes** (or whatever they like). Then they follow
   [Get the reminders on your phone](#get-the-reminders-on-your-phone).

## Check that it works

1. In the app, plan a dinner for **tomorrow** with a recipe whose heads-up is due **the day before** (the editor's
   **When it’s due**), and let the app sync (or tap **Sync Now**).
2. In the script editor, choose **runNow** and click **Run**. The log should say an event was added (or wait up to 15
   minutes for the timer).
3. In Google Calendar, tonight at 19:00 there should be **"Heads-up: … — for <tomorrow>’s <recipe>"** in the
   MealCaster colour. Open it: the description links to the recipe.
4. To see an alarm arrive without waiting, set `eveningTime` in `Config.gs` to a time a few minutes from now, save,
   run **runNow**, and wait for the notification on your phone. Then set it back, save and run **runNow** again.
5. Move the dinner to another day in the app, sync, run **runNow**: the event moves.

Past runs and their logs are under **Executions** (the list icon on the left of the editor).

## Change, pause, update or remove it

### Change the settings

Edit `Config.gs`, save, and run **runNow** (or wait for the timer). Upcoming events take the new times, alarms and
look-ahead; events that have started stay as they are. If you changed `calendarName`, run **setup** instead: it
renames the calendar.

### Pause

Run **pause**. The timer stops; the calendar and its events stay but no longer follow the plan. Run **setup** to
start again.

### Update the script

When MealCaster changes how the sheet is stored, the script needs the new `Code.js` (the run fails with a version
message until then; see [Troubleshooting](#troubleshooting)). Copy the new [`Code.js`](Code.js) from GitHub and
paste it over everything in `Code.gs`. **Leave `Config.gs` as it is**: settings that a newer `Config.js` adds take
their default until you add them. Save and run **runNow**.

### Remove it

1. Run **uninstall**. It stops the timer and **deletes the MealCaster calendar with all its events** (people you
   shared it with lose it too).
2. To remove the script as well: in the editor, delete `Code.gs` and `Config.gs` (⋮ next to each file → Delete), or
   leave the empty project.
3. To withdraw the permissions: [myaccount.google.com/permissions](https://myaccount.google.com/permissions) →
   **MealCaster heads-up calendar** → **Delete all connections**.

## Troubleshooting

A run that fails changes nothing in the calendar. Google emails you a summary of failed timer runs (daily by default;
**Triggers** → the pencil on the timer → **Failure notification settings** to change it). Run **runNow** to see the
message in the log.

| Message | What to do |
| --- | --- |
| **The sheet has no "…" tab.** | A tab name in `tabs` in `Config.gs` doesn't match the sheet. Use the name shown on the tab. |
| **The "…" tab has no … column.** | A column was renamed or removed. Add `{ Column_Name: 'Your header' }` under that tab in `columns` in `Config.gs`, using the app's column name on the left. The script needs `Date_ISO` and `Recipe_ID_Assigned` (WeeklyPlan), `Recipe_ID`, `Title` and `Heads_Up_JSON` (Recipes), `Section`, `Name` and `Value` (Settings). A sheet that has never synced with a recent app may not have `Heads_Up_JSON` yet: sync it with the app once, which adds the column. |
| **The sheet is on version N, and this script reads version …** | The app has moved to a newer sheet layout: [update the script](#update-the-script). If the number is *lower*, sync the sheet with the app first. |
| **There is no "MealCaster" calendar yet. Run setup first.** | Run **setup** (also after deleting the calendar by hand). |
| **"…" is not a time zone this script knows** | `timeZone` in `Config.gs` must be a name like `Europe/London` or `America/New_York`, or `''`. |
| **Times in … come out wrong here** | The script checks its time arithmetic against Google's on every run and stops rather than put events at the wrong time. Set `timeZone` in `Config.gs` to your time zone and try again; if it persists, open an issue in the MealCaster repo with the message. |
| **Config.gs: … isn't valid, so … is used.** (a warning) | A setting is the wrong shape, e.g. `'7pm'` instead of `'19:00'`. The default is used until you fix it. |
| **Another run is still working, so this one stopped.** (a warning) | Two runs overlapped (a slow Google moment); the next one catches up. |
| **You have been creating or deleting too many calendars or calendar events in a short time** | Google's limit on calendar changes. Wait an hour; the timer catches up. Running `setup` or `runNow` many times in a row can cause it. |
| **Service invoked too many times** / **exceeded maximum execution time** | A daily [Apps Script quota](https://developers.google.com/apps-script/guides/services/quotas). A normal week uses a small part of it (each run takes a few seconds); it resets after 24 hours. |
| **Authorization is required** / **missing permission** | Run **setup** again and tick every permission. |

**No notification arrived** but the event is in the calendar:

- Open the event: it should show a notification. If you're not the calendar's owner, set your own
  ([Share it with your household](#share-it-with-your-household), step 5).
- Check the phone's notification settings for the calendar app, and Focus / Do Not Disturb.
- Apple Calendar: check [syncselect](https://calendar.google.com/calendar/syncselect) and that MealCaster is ticked.

**An event is at the wrong time**: check the spreadsheet's time zone (**File → Settings** in the sheet) or set
`timeZone` in `Config.gs`, then run **runNow**: upcoming events move.

**An event is missing**: is the dinner planned in the sheet (has the app synced)? Is the heads-up due within the
next 7 days, and is its time still to come? Run **runNow** and read the count in the log.

## For developers

- `Code.js` is **built**: the rules come from the app's own plain modules — `src/lib/headsUpEvents.js` (which
  events, when, reconciling) and `src/lib/headsUpSheet.js` (reading the tabs with sync's column, row and version
  rules) — bundled by Vite into the global `MealCasterCalendar` (`apps-script/src/entry.js`), followed by the Apps
  Script functions in `apps-script/src/shell.js`. Change those, then run `npm run build:apps-script` and commit
  `Code.js` with them. `tests/appsScript.test.js` fails when `Code.js` is out of date, and runs it with `Config.js`
  against fake Google services in a bare `vm` (no browser APIs, as in Apps Script).
- The bundle targets ES2017 and must not use browser-only APIs (`URLSearchParams`, `structuredClone`, `fetch`…):
  Apps Script's V8 has plain JavaScript and `Intl` only.
- Each event's key (`<dinner date>|<recipe id>|<heads-up index>`) is stored in its `mealcasterKey` tag; the
  calendar's id is in the script properties (`calendarId`), so renaming the calendar doesn't lose it.
- No [clasp](https://github.com/google/clasp) setup on purpose: `clasp push` replaces every file in the project,
  so it would overwrite your `Config.gs` with the repo's. Pasting two files is the supported way.
