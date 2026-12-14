// All on-screen text, in one place, so wording can be changed without searching the components.
//
// What goes here, and what doesn't
//   - Here: anything a person reads or hears in the app: buttons, headings, labels, toasts, errors, empty states,
//     and the attributes screen readers and browsers show (aria-label, placeholder, title, alt, confirm() text).
//   - Not here: text that is written to or read from the Google Sheet or the .xlsx export. It lives in
//     sheetText.js, where changing it can need a data migration. If a screen shows such a word (an aisle name, a
//     department, a tag colour), it imports it from sheetText.js rather than copying it.
//   - Not here: sample recipe content (dev/samples/), icon names, colours, CSS classes, sheet tab and column
//     names, and the month / weekday names that Intl.DateTimeFormat produces in dates.js.
//
// Grouping
//   - `common` is text shared by two or more screens (Undo, Cancel, Close, Sync Now…).
//   - One group per screen or dialog (`planner`, `catalog`, `grocery`…). Text used on exactly one screen goes in that
//     screen's group, even when it is a button. Toasts and errors stay with their screen: there is no global toasts group.
//   - Within a group, sub-objects by kind where it helps: `buttons`, `titles`, `labels`, `toasts`, `aria`.
//   - Name keys for what the text is (`viewRecipe`, `filledSlots`), not for the words it holds.
//
// Values and plurals
//   - Text with a value, a plural or a variant is a function: `filledSlots: (n) => `Filled ${n} open ${plural(n, 'slot')}.``.
//   - Use plural() instead of an `n === 1 ? … : …` ternary.
//
// Case
//   - Write text in the case the source has. About 46 elements use the `uppercase` CSS class, so this file may say
//     "Planning for" where the screen shows "PLANNING FOR". Change the words here, not the case.
//
// {@html}
//   - A string that carries markup (a bold lead-in) may be rendered with {@html} only if every value it inserts is a
//     number or another string from this file. Anything that inserts user data (recipe titles, ingredient or tag
//     names) is split into parts (before / after) and the markup stays in the component. {@html} must never be given
//     user data.
//
// Plain module (no runes) so components, .svelte.js stores and plain modules such as dates.js can all import it.

import * as sheetText from './sheetText.js';
import { toastTitle } from './toastText.js';

/**
 * The word for a count: plural(1, 'slot') → "slot", plural(2, 'slot') → "slots". Returns the word only, so the
 * caller keeps the number's position: `${n} ${plural(n, 'day')}`. Zero takes the plural form.
 * @param {number} n @param {string} singular @param {string} [pluralForm] for irregular words, e.g. 'recipes' → 'recipes'
 */
export function plural(n, singular, pluralForm = singular + 's') {
  return n === 1 ? singular : pluralForm;
}

/** "Thu", "Thu and Sat", "Thu, Sat and Sun". @param {string[]} items */
function joinList(items) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

export const text = {
  common: {
    /** Tonight's dinner made (planner card, recipe cook view). */
    markDone: 'Mark Done',
    // What the Mark Done button shows once pressed; its name stays "Mark Done" with aria-pressed.
    done: 'Done',
    /** Opens a recipe in cook view (recipe page, tonight's planner card on phones). */
    cook: 'Cook',
    /** A recipe's meals on cards and the recipe page: "Lunch · Dinner". */
    mealList: (/** @type {string[]} */ meals) => meals.join(' · '),
    /** The browser tab / history title: "MealCaster · <page>". */
    pageTitle: (/** @type {string} */ page) => `MealCaster · ${page}`,
    pages: {
      planner: 'Weekly Menu',
      catalog: 'Recipe Catalog',
      grocery: 'Grocery List',
      profile: 'Profile & Settings',
      newRecipe: 'New Recipe',
      editRecipe: (/** @type {string} */ title) => `Edit ${title}`,
      sheets: 'Connect Google Sheet',
      columns: 'Column Conflicts',
    },
    undo: 'Undo',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    close: 'Close',
    dismiss: 'Dismiss',
    syncNow: 'Sync Now',
    reconnect: 'Reconnect',
    /** Heads-ups (things a recipe needs done ahead) on the recipe page, planner cards and catalog cards. */
    headsUps: {
      /** When it's due, before the dinner: "The day before". */
      lead: (/** @type {number} */ n) => (n === 0 ? 'On the day' : n === 1 ? 'The day before' : `${n} days before`),
      /** Catalog and planner pill: "1 day ahead". */
      ahead: (/** @type {number} */ n) => `${n} ${plural(n, 'day')} ahead`,
      aheadAria: (/** @type {number} */ n, /** @type {string[]} */ texts) => `Needs ${n === 1 ? 'a day’s' : `${n} days’`} notice: ${texts.join(' ')}`,
      today: 'Today',
      /** A reminder on an earlier card: "For tomorrow", "For Monday". */
      forDay: (/** @type {number} */ days, /** @type {string} */ weekday) => (days === 1 ? 'For tomorrow' : `For ${weekday}`),
      /** Minimal view's reminder adds the dinner to the label: "For tomorrow · Hummus". */
      forDinner: (/** @type {string} */ forDay, /** @type {string} */ title) => `${forDay} · ${title}`,
      calloutAria: 'Heads-up',
      /** Toast when a dinner lands on a day too soon for its heads-up. */
      tooSoon: (/** @type {string} */ title, /** @type {number} */ n, /** @type {string} */ what) =>
        `${toastTitle(title)} needs ${n === 1 ? 'a day’s' : `${n} days’`} notice: ${what}`,
      /** Event title in the heads-up Google Calendar (#303, apps-script/): "Heads-up: Soak the chickpeas overnight — for Friday’s Chana Masala". */
      calendarTitle: (/** @type {string} */ what, /** @type {string} */ weekday, /** @type {string} */ title) =>
        `Heads-up: ${what.replace(/[.\s]+$/, '')} — for ${weekday}’s ${title}`,
    },
  },

  // App shell: header, footer, Sheets button and menu, sync status, disconnect dialog, sync-phase labels (phase.js).
  header: {
    appName: 'MealCaster',
    homeAria: 'MealCaster home',
    primaryNavAria: 'Primary',
    tabs: { weeklyMenu: 'Weekly Menu', recipeCatalog: 'Recipe Catalog' },
    search: { aria: 'Search recipes', placeholder: 'Search culinary recipes, ingredients...' },
    week: {
      previous: 'Previous week',
      next: 'Next week',
      thisWeek: 'This week',
      backToThisWeek: 'Back to this week',
      // Spoken after the visible dates, so the button's name starts with its label ("Oct 17 – Oct 23, this week").
      stateSuffix: (/** @type {boolean} */ isThisWeek) => (isThisWeek ? 'this week' : 'back to this week'),
    },
    grocery: {
      label: 'Grocery List',
      aria: (/** @type {number} */ n) => `Grocery List, ${n} items`,
    },
    profile: 'Profile & Settings',

    footer: {
      tagline: '— Weekly dinner planning for the home cook.',
      copyright: (/** @type {number} */ year) => `© ${year} MealCaster: Plan It. Cook It. Eat It.`,
    },

    // The Google Sheets button. Its aria-label / title are the only text it has on mobile (icon-only).
    sheets: {
      label: (/** @type {string} */ phase) => `Google Sheets: ${phase}`,
      moreOptionsAria: (/** @type {string} */ label) => `${label} — more options`,
      moreOptionsTitle: 'More options',
      menuAria: 'Google Sheets',
      syncing: 'Syncing…',
    },

    // Short name of each sync phase (badge, header button, menu heading).
    phase: {
      synced: 'Synced',
      syncing: 'Syncing',
      pending: 'Not synced yet',
      signedOut: 'Reconnect',
      choose: 'Needs you',
      conflict: 'Paused',
      error: 'Sync problem',
      notConnected: 'Not connected',
    },

    // Header button and menu actions.
    actions: {
      setup: 'Connect Google Sheets',
      reconnect: 'Reconnect',
      syncNow: 'Sync Now',
      resolveColumns: 'Resolve Columns',
      review: 'Finish Connecting',
      settings: 'Connection Settings',
      openSheet: 'Open in Google Sheets',
      disconnect: 'Disconnect…',
    },

    // One-line sync summary (SyncStatus, shared by Profile, Recipe, Editor, Grocery and Sheets screens).
    syncStatus: {
      justNow: 'just now',
      minutesAgo: (/** @type {number} */ n) => `${n} min ago`,
      hoursAgo: (/** @type {number} */ n) => `${n} h ago`,
      syncedAt: (/** @type {string} */ ago) => `Synced with Google Sheets · ${ago}`,
      connected: 'Connected to Google Sheets',
      syncing: 'Syncing with Google Sheets…',
      pending: 'Spreadsheet linked, not synced yet. Changes stay on this device until you start syncing.',
      signedOut: 'Reconnect to sync — changes are kept on this device until then.',
      chooseBackup: 'Confirm before the spreadsheet is overwritten to match this device.',
      choose: 'Choose how to combine this device with the spreadsheet.',
      conflict: (/** @type {string} */ tab, /** @type {string} */ columns) => `Sync paused: column conflicts in “${tab}” (${columns}).`,
      notConnected: 'Not connected · saved on this device',
    },

    disconnect: {
      title: 'Disconnect from Google Sheets?',
      beforeName: 'This signs you out of Google and stops syncing with',
      quoted: (/** @type {string} */ name) => `“${name}”`,
      yourSpreadsheet: 'your spreadsheet',
      stays: 'Your recipes, plans and grocery lists stay on this device, and the spreadsheet isn’t changed. You can connect to it again later.',
      confirm: 'Disconnect',
    },
  },

  // Weekly planner: page, toolbar, day cards, dragging a meal, Switch Days dialog and the toasts planner.svelte.js raises.
  // Dates and weekday names arrive already formatted (dates.js); only the words around them live here.
  planner: {
    minimalView: 'Minimal view',

    header: {
      thisWeek: 'This Week’s Dinner Plan',
      lastWeek: 'Last Week’s Dinner Plan',
      nextWeek: 'Next Week’s Dinner Plan',
      weekOf: (/** @type {string} */ date) => `Week of ${date}`,
      // "5 dinners · 2 nights off"; nights off are left out when there are none.
      counts: (/** @type {number} */ dinners, /** @type {number} */ off) =>
        [`${dinners} ${plural(dinners, 'dinner')}`, off ? `${off} ${plural(off, 'night')} off` : ''].filter(Boolean).join(' · '),
      // Phones: "5 dinners · 2 off", so the whole pill stays on one line.
      countsShort: (/** @type {number} */ dinners, /** @type {number} */ off) =>
        [`${dinners} ${plural(dinners, 'dinner')}`, off ? `${off} off` : ''].filter(Boolean).join(' · '),
      toPlan: (/** @type {number} */ n) => `${n} ${plural(n, 'evening')} to plan`,
      // Phones: the same count in fewer words.
      toPlanShort: (/** @type {number} */ n) => `${n} to plan`,
      allSet: 'All planned',
      autoFill: 'Auto-fill Remaining',
      autoFillShort: 'Auto-fill',
      // Auto-fill again while the week has suggestions: every suggestion is picked again.
      shuffleAll: 'Shuffle All',
      shuffleShort: 'Shuffle',
      suggested: (/** @type {number} */ n) => `${n} suggested`,
      // The source is the week before the viewed one, so next week's button says "This Week".
      copyPrevious: 'Copy Previous Week',
      copyThisWeek: 'Copy This Week',
      resetWeek: (/** @type {number} */ n) => `Clear ${n} Upcoming ${plural(n, 'Evening')}`,
      // What Clear leaves alone (see `resetDays`): evenings before today and a tonight already marked done.
      resetKeeps: 'Keeps past evenings and a finished tonight.',
      moreAria: 'More week actions',
      autoFillNote: (/** @type {number} */ days) => `Auto-fill avoids dinners made or planned within ${days} days of each evening.`,
    },

    card: {
      aria: (/** @type {string} */ weekday, /** @type {string} */ date, /** @type {boolean} */ isToday) => `${weekday} ${date}${isToday ? ' (today)' : ''}`,
      completed: 'Completed',
      tonight: 'Tonight',
      planned: 'Planned',
      nightOff: 'Night off',
      noPlan: 'No plan',
      open: 'Open',
      meta: (/** @type {number} */ minutes, /** @type {number} */ serves) => (minutes ? `${minutes} min · Serves ${serves}` : `Serves ${serves}`),
      viewRecipe: 'View Recipe',
      viewRecipeAria: (/** @type {string} */ title) => `View recipe: ${title}`,
      // Tonight's link on phones, in place of View Recipe: opens the recipe in cook view.
      cookAria: (/** @type {string} */ title) => `Cook ${title}`,
      swapMeal: 'Choose a Different Meal',
      surpriseMe: 'Surprise Me',
      nightOffAction: 'Night Off',
      switchDays: 'Move to Another Day…',
      moveHandle: (/** @type {string} */ weekday) => `Move ${weekday}’s dinner`,
      moveHandleHint: 'Drag to another evening, or press to pick one',
      nightOffNote: 'A night off from the stove — nothing to prep or shop for.',
      noPlanNote: 'Nothing was planned for this evening.',
      nothingPlanned: 'Nothing planned',
      moreAria: (/** @type {string} */ weekday) => `More for ${weekday}`,
      chooseMeal: 'Choose a Meal',
      choose: 'Choose',
      chooseAria: (/** @type {string} */ weekday) => `Choose a meal for ${weekday}`,
      planEvening: 'Plan This Evening',
      clearEvening: 'Clear Evening',
      // Auto-fill's suggestion on an open evening, not planned until Accept All.
      suggested: 'Suggested',
      suggestedAria: (/** @type {string} */ title) => `, suggested: ${title}`,
      another: 'Another',
      anotherAria: (/** @type {string} */ weekday) => `Suggest another for ${weekday}`,
      removeSuggestion: 'Remove',
      removeSuggestionAria: (/** @type {string} */ weekday) => `Remove ${weekday}’s suggestion`,
    },

    // The bar under the week while it has suggestions.
    suggestions: {
      count: (/** @type {number} */ n) => `${n} ${plural(n, 'suggestion')}`,
      notYet: 'Not planned until you accept',
      discard: 'Discard',
      accept: 'Accept All',
      barAria: 'Suggested dinners',
    },

    drop: {
      moveTo: (/** @type {string} */ weekday) => `Move to ${weekday}`,
      switchWith: (/** @type {string} */ weekday) => `Switch with ${weekday}`,
    },

    switchDialog: {
      title: 'Move to Another Day',
      thisMeal: 'this meal',
      moveBefore: 'Move',
      moveAfter: (/** @type {string} */ weekday) => `from ${weekday} to:`,
      nightOff: 'Night off',
      open: 'Open',
      tonight: 'Tonight',
      swaps: (/** @type {string} */ weekday) => `, swaps with ${weekday}`,
      note: (/** @type {string} */ weekday) => `If that evening has a meal or a night off, it moves to ${weekday}.`,
    },

    toasts: {
      noRecipes: 'Add a recipe to the catalog first.',
      surprise: (/** @type {string} */ title) => `Surprise! ${toastTitle(title)}`,
      surpriseOn: (/** @type {string} */ weekday, /** @type {string} */ title) => `${weekday}: ${toastTitle(title)}`,
      nightOff: (/** @type {string} */ date) => `${date} is now a night off.`,
      cleared: (/** @type {string} */ weekday) => `Cleared ${weekday}.`,
      switched: (/** @type {string} */ a, /** @type {string} */ b) => `Switched ${a} and ${b}.`,
      moved: (/** @type {string} */ weekday) => `Moved to ${weekday}.`,
      allPlanned: 'Every dinner this week is already planned.',
      // One evening names the dish; a few name the days ("Thu, Sat and Sun"); more just count.
      filledOne: (/** @type {string} */ weekday, /** @type {string} */ title) => `Planned ${weekday}: ${toastTitle(title)}`,
      filled: (/** @type {string[]} */ days) =>
        days.length <= 4 ? `Planned ${joinList(days)}.` : `Planned ${days.length} evenings, starting ${days[0]}.`,
      // Auto-fill's suggestions: nothing is planned until Accept All.
      suggested: (/** @type {string[]} */ days) =>
        days.length <= 4 ? `Suggested ${joinList(days)}. Nothing is planned yet.` : `Suggested ${days.length} evenings. Nothing is planned yet.`,
      shuffled: (/** @type {number} */ n) => `New suggestions for ${n} ${plural(n, 'evening')}.`,
      rerolled: (/** @type {string} */ weekday, /** @type {string} */ title) => `${weekday}: ${title}`,
      removedSuggestion: (/** @type {string} */ weekday) => `Removed ${weekday}’s suggestion.`,
      discarded: (/** @type {number} */ n) => `Discarded ${n} ${plural(n, 'suggestion')}.`,
      noLastWeek: 'The previous week had nothing planned for this week’s open evenings.',
      copiedOne: (/** @type {string} */ weekday, /** @type {string} */ title) => `Copied ${weekday}: ${title}`,
      copied: (/** @type {string[]} */ days) =>
        days.length <= 4 ? `Copied ${joinList(days)} from the previous week.` : `Copied ${days.length} evenings from the previous week.`,
      // Changes with no toast of their own; Cmd/Ctrl+Z repeats them as "Undone: …".
      assigned: (/** @type {string} */ weekday, /** @type {string} */ title) => `${weekday}: ${toastTitle(title)}`,
      markedDone: (/** @type {string} */ weekday, /** @type {string} */ title) => `${weekday}: ${toastTitle(title)} marked done.`,
      markedNotDone: (/** @type {string} */ weekday, /** @type {string} */ title) => `${weekday}: ${toastTitle(title)} marked not done.`,
      nightOffEnded: (/** @type {string} */ weekday) => `${weekday} is no longer a night off.`,
      nothingToUndo: 'Nothing to undo.',
      reset: (/** @type {number} */ n) => `Cleared ${n} upcoming ${plural(n, 'evening')}.`,
      // After Cmd/Ctrl+Z; `change` is the toast the change showed, e.g. "Moved to Thursday."
      undone: (/** @type {string} */ change) => `Undone: ${change}`,
    },
  },

  // Recipe catalog: page, filters, empty states, recipe cards, and the toast after picking a meal.
  // LastMade (shared with the recipe page) uses `lastMade` below.
  catalog: {
    backToPlanner: 'Weekly Dinner Plan',
    titles: {
      catalog: 'Recipe Catalog',
      swap: (/** @type {string} */ weekday) => `Choose a Different Meal for ${weekday}`,
      choose: 'Choose a Dinner Meal',
    },
    planningFor: 'Planning for',
    pickDay: 'Pick a day…',
    dayOpen: 'open',
    dayDiningOut: 'night off',
    addCustom: 'Add a Recipe',
    searchAria: 'Search recipes and ingredients',
    searchPlaceholder: 'Recipe or ingredient',
    sortBy: 'Sort by',
    sorts: {
      mostCooked: 'Most Cooked in Household',
      notMadeLately: 'Not Made in a While',
      quickest: 'Quickest Prep Time',
      nameAsc: 'Name (A–Z)',
      nameDesc: 'Name (Z–A)',
      recent: 'Recently Added to Box',
    },
    count: (/** @type {number} */ shown, /** @type {number} */ total) =>
      shown === total ? `${total} ${plural(total, 'recipe')}` : `${shown} of ${total} ${plural(total, 'recipe')}`,
    filters: {
      button: 'Filters',
      buttonAria: (/** @type {number} */ n) => (n ? `Filters, ${n} on` : 'Filters'),
      clearAll: 'Clear all',
      done: (/** @type {number} */ n) => `Matches ${n} ${plural(n, 'recipe')}`,
      removeAria: (/** @type {string} */ label) => `Remove filter: ${label}`,
      show: 'Show',
      favorites: 'Favorites',
      unplanned: 'Unplanned this week',
      noRepeats: 'No repeats within a week',
      meals: 'Meal',
      tags: 'Tags',
    },
    empty: {
      title: 'Your recipe catalog is empty',
      body: 'Add your first family recipe, or connect a Google Sheet that already has your recipes.',
      addRecipe: 'Add a Recipe',
      connectSheets: 'Connect Google Sheets',
    },
    noMatch: {
      title: 'No recipes match those filters',
      body: 'Try a different ingredient or loosen a filter or two.',
      clear: 'Clear search & filters',
    },
    surprise: {
      title: (/** @type {string} */ weekday) => `Can’t decide on ${weekday}’s Dinner?`,
      body: 'Roll for a random pick from the meals matching your current search and filters.',
      button: 'Surprise Me & Assign',
    },
    toasts: {
      added: (/** @type {string} */ title, /** @type {string} */ date) => `${toastTitle(title)} added to ${date} dinner and your grocery basket was updated.`,
      goToWeekly: 'Go to Weekly View',
    },
    errors: {
      outOfSpace: 'This device ran out of space for saved recipes. Try a smaller photo or an image link.',
    },
    card: {
      removeFavoriteAria: (/** @type {string} */ title) => `Remove ${title} from favorites`,
      addFavoriteAria: (/** @type {string} */ title) => `Add ${title} to favorites`,
      serves: (/** @type {number} */ n) => `Serves ${n}`,
      yourRecipe: 'Your recipe',
      plannedFor: (/** @type {string} */ weekday) => `Planned for ${weekday}`,
      selectFor: (/** @type {string} */ weekday) => `+ Select for ${weekday}`,
      noOpenDay: 'No open day to assign',
      previewTitle: 'Preview recipe details and ingredients',
      openAria: (/** @type {string} */ title) => `Open ${title} recipe`,
    },
  },

  // Recipe page, its delete confirm, and the print options (Print Options dialog, Profile, Simple layout).
  recipe: {
    notFound: {
      title: 'Recipe not found',
      body: 'It may have been removed from the household recipe box.',
      browse: 'Browse the Recipe Catalog',
    },
    breadcrumbAria: 'Breadcrumb',
    weeklyPlan: 'Weekly Dinner Plan',
    dayDinner: (/** @type {string} */ weekday) => `${weekday} Dinner`,
    catalog: 'Recipe Catalog',
    /** Cook view's way back to the dish a linked recipe was opened from (#300). */
    backToDish: (/** @type {string} */ title) => `Back to ${title}`,
    /** The dishes whose ingredients link this recipe (#300). */
    usedIn: { title: 'Used in' },
    buttons: {
      edit: 'Edit',
      delete: 'Delete',
      favorited: 'Favorited',
      favorite: 'Favorite',
      swapMeal: 'Choose a Different Meal',
      planFor: (/** @type {string} */ weekday) => `Plan for ${weekday}`,
      print: 'Print',
      moreAria: 'More recipe actions',
      swapFromCatalog: 'Choose a Different Meal',
      next: (/** @type {string} */ weekday, /** @type {string} */ title) => `Next: ${weekday} ${title}`,
      backToWeekly: 'Back to Weekly Menu',
    },
    badges: {
      scheduled: (/** @type {string} */ date) => `Scheduled: ${date}`,
      customInSheet: (/** @type {string} */ tab) => `Recipe · in [${tab}] sheet`,
      customOnDevice: 'Recipe · saved on this device',
      edited: 'Edited on this device',
    },
    tagsAria: 'Tags',
    tagTitle: (/** @type {string} */ tag) => `Browse recipes tagged ${tag}`,
    stats: {
      prep: 'Prep Time',
      cook: 'Cook Time',
      total: 'Total Time',
      prepShort: 'Prep',
      cookShort: 'Cook',
      totalShort: 'Total',
      servings: 'Servings',
      servingsValue: (/** @type {number} */ n) => `${n} Servings`,
      scaled: (/** @type {number} */ n) => `${n} ${plural(n, 'serving')}, amounts updated`,
      fewer: 'Fewer servings',
      more: 'More servings',
    },
    /** "15 mins", "1 min" (60 minutes and over use formatMinutes). */
    minutes: (/** @type {number} */ m) => `${m} ${plural(m, 'min', 'mins')}`,
    photoMeta: (/** @type {string} */ time, /** @type {number} */ serves) => (time ? `${time} · Serves ${serves}` : `Serves ${serves}`),
    notes: { title: 'Cook’s Secrets' },
    ingredients: {
      title: 'Ingredients',
      hint: 'Tick each one as you prep it. Ticks clear tomorrow.',
      clearAll: 'Clear ticks',
      checkAll: 'Tick all',
      optional: 'optional',
      atHomeAria: (/** @type {string} */ name) => `${name} at home`,
      atHomeTitle: 'At home — tap when you run out',
      notAtHomeTitle: 'Have it at home? Keeps it off your grocery lists',
      pushHint: 'Tap the house for what you have at home, then add the rest to your grocery list.',
      push: (/** @type {number} */ n) => `Add Missing to Grocery List (${n})`,
      pushed: 'Everything is on your list or at home',
      /** A line that links another recipe (#300). */
      link: {
        open: (/** @type {string} */ name) => `Open the recipe: ${name}`,
        printMark: '(recipe)',
        batch: 'batch',
        batches: 'batches',
      },
    },
    method: {
      title: 'Method',
      count: (/** @type {number} */ n) => `${n} ${plural(n, 'step')}`,
      jump: 'Method',
      hint: 'Tap a step’s number once it’s done. Done steps clear tomorrow.',
      doneAria: (/** @type {number} */ n) => `Step ${n} done`,
      doneTitle: 'Tap when this step is done',
      undoneTitle: 'Done — tap to undo',
    },
    sync: 'Google Sheets sync',
    cook: {
      exit: 'Exit',
      exitAria: 'Exit cook view',
      next: 'Next step',
      nextBadge: 'Next',
      allDone: 'All steps done.',
      on: 'Cook view on.',
      off: 'Cook view off.',
    },
    deleteDialog: {
      title: 'Delete this recipe?',
      afterTitle: ' will be removed from your recipes. You can undo this right after.',
    },
    toasts: {
      addedFromRecipe: (/** @type {number} */ n, /** @type {string} */ title) => `Added ${n} ${plural(n, 'ingredient')} from ${toastTitle(title)} to your grocery list.`,
      planned: (/** @type {string} */ title, /** @type {string} */ date) => `${toastTitle(title)} planned for ${date}.`,
      deleted: (/** @type {string} */ title) => `${toastTitle(title)} deleted.`,
      atHome: (/** @type {string} */ name) => `${name} marked at home: it stays off your grocery lists.`,
      notAtHome: (/** @type {string} */ name) => `${name} is no longer at home.`,
    },

    // Print options: the Print Options dialog, the Profile page and the Simple layout printout.
    print: {
      title: 'Print Options',
      print: 'Print',
      image: 'Print recipe image',
      imageIncluded: 'Include the photo on the page.',
      imageNone: 'This recipe has no photo.',
      imageScaling: 'Image scaling',
      smallerImage: 'Smaller image',
      largerImage: 'Larger image',
      simple: 'Simple layout',
      simpleHint: 'One column, no tinted backgrounds or shadows, sections headed by large bold titles.',
      textSize: 'Text size',
      sizes: {
        small: { label: 'Small', hint: '1 size smaller' },
        regular: { label: 'Regular', hint: 'As on screen' },
        large: { label: 'Large', hint: '3 sizes bigger' },
      },
      simplePage: {
        prep: (/** @type {string} */ time) => `Prep ${time}`,
        cook: (/** @type {string} */ time) => `Cook ${time}`,
        total: (/** @type {string} */ time) => `Total ${time}`,
        servings: (/** @type {number} */ n) => `${n} ${plural(n, 'serving')}`,
        ingredients: 'Ingredients',
        optional: 'optional',
        method: 'Method',
      },
    },
  },

  // Recipe editor (new recipe, edit, revert) and the Combobox it shares with Grocery and the Ingredients dialog.
  editor: {
    notFound: {
      title: 'Recipe not found',
      body: 'It may have been removed from the household recipe box.',
      addCustom: 'Add a Recipe',
      browse: 'Browse the Recipe Catalog',
    },
    optional: '(optional)',
    required: 'Required',
    comboboxSuggestionsAria: (/** @type {string} */ label) => `${label}: suggestions`,
    header: {
      breadcrumbAria: 'Breadcrumb',
      catalog: 'Recipe Catalog',
      edit: 'Edit',
      createNew: 'New Recipe',
      titleEdit: 'Edit Recipe',
      titleNew: 'New Recipe',
      restoredDraft: 'Restored your saved draft',
    },

    essentials: {
      title: 'About This Recipe',
      recipeTitle: 'Recipe Title',
      titlePlaceholder: 'e.g., Mom’s Lemon Basil Ricotta Rigatoni',
      description: 'Description',
      descriptionPlaceholder: 'One or two lines that make you want to cook it tonight.',
      servings: 'Servings',
      servingsUnit: 'servings',
      prep: 'Prep Time',
      cook: 'Cook Time',
      minutesUnit: 'min',
      minutesPlaceholder: 'Not set',
      headsUp: 'Heads-up',
      headsUpPlaceholder: 'e.g., Soak the chickpeas overnight.',
      headsUpWhen: 'When it’s due',
      headsUpHint: 'Something to do ahead. It shows on the recipe and on the planner the day it’s due.',
      headsUpMore: (/** @type {number} */ n) => `Your sheet has ${n} more ${plural(n, 'heads-up', 'heads-ups')} for this recipe; ${n === 1 ? 'it stays' : 'they stay'} as ${n === 1 ? 'it is' : 'they are'}.`,
    },
    photo: {
      label: 'Photo',
      previewAlt: 'Recipe photo preview',
      replace: 'Replace',
      remove: 'Remove',
      drop: 'Drop a photo here or click to choose one',
      add: 'Add a photo',
      limits: 'JPG, WebP or PNG up to 10 MB',
      linkAria: 'Image link',
      usingUploaded: 'Using the uploaded photo',
      linkPlaceholder: 'Or paste a public image link (Drive, Unsplash…)',
      uploadedConnected: 'Uploaded photos go to a “MealCaster Photos” folder in your Google Drive, viewable by anyone with the link.',
      uploadedLocal: 'Uploaded photos stay on this device until you connect a Google Sheet.',
      wrongType: 'Choose a JPG, PNG or WebP image.',
      tooBig: 'That photo is over 10 MB.',
      unreadable: 'Couldn’t read that image.',
    },
    category: {
      label: 'Category',
      hint: 'Pick any that fit. Dinner (or none) puts it in the planner’s dinner picks.',
    },
    tags: {
      label: 'Tags',
      newAria: 'Add a tag',
      placeholder: 'Pick or type a tag, e.g. Date Night',
      removeAria: (/** @type {string} */ tag) => `Remove tag ${tag}`,
      hint: (/** @type {number} */ max) => `Press Enter to add. Words are capitalized for you; up to ${max} characters per tag, commas separate tags.`,
    },
    ingredients: {
      title: 'Ingredients',
      closePaste: 'Close',
      paste: 'Paste bulk text',
      /** The labels over the rows. */
      header: { qty: 'Qty', unit: 'Unit', name: 'Ingredient', aisle: 'Aisle' },
      addRow: 'Add Ingredient',
      addTo: (/** @type {string} */ group) => `Add Ingredient to ${group}`,
      addGroup: 'Add Group',
      /** A row linking another recipe (#300). */
      link: { hint: 'Recipe', batch: 'batch', batches: 'batches', gone: 'Not in your recipes any more. It stays as written.' },
      groupsHint: 'Groups become the numbered sections of Ingredients on the recipe page.',
      aisleNote: 'Aisles come from your ingredient list and are shared by every recipe; you choose one only for a new ingredient.',
      groupNameAria: (/** @type {number} */ n) => `Group ${n} name`,
      groupNamePlaceholder: 'Group name (e.g. Sauce)',
      untitledGroup: (/** @type {number} */ n) => `Group ${n}`,
      groupMenuAria: (/** @type {string} */ group) => `More for ${group}`,
      moveGroupUp: 'Move Group Up',
      moveGroupDown: 'Move Group Down',
      deleteGroup: 'Delete Group',
      deleteGroupNote: 'Its ingredients join the group above',
      deleteFirstGroupNote: 'Its ingredients join the next group',
      rowMenuAria: (/** @type {number} */ n, /** @type {string} */ name) => `More for row ${n}${name ? `, ${name}` : ''}`,
      showDetails: 'Note, Prep or Optional',
      hideDetails: 'Hide Note & Prep',
      moveTo: (/** @type {string} */ group) => `Move to ${group}`,
      remove: 'Remove',
      qtyAria: (/** @type {number} */ n) => `Quantity, row ${n}`,
      unitAria: (/** @type {number} */ n) => `Unit, row ${n}`,
      nameAria: (/** @type {number} */ n) => `Ingredient, row ${n}`,
      // Field names, not sample values, so an empty field never looks filled in; the first row adds an example.
      qtyPlaceholder: 'Qty',
      unitPlaceholder: 'Unit',
      namePlaceholder: 'Ingredient',
      namePlaceholderFirst: 'Ingredient (e.g. green onion)',
      didYouMean: 'Did you mean',
      plusNote: (/** @type {string} */ note) => `+ note “${note}”`,
      noteAria: (/** @type {number} */ n) => `Note for the store, row ${n}`,
      notePlaceholder: 'Note (e.g. flank or ribeye)',
      prepAria: (/** @type {number} */ n) => `Prep, row ${n}`,
      prepPlaceholder: 'Prep (e.g. sliced)',
      optionalCheckbox: 'Optional',
      optionalWord: 'optional',
      newBadge: 'New',
      newBadgeTitle: (/** @type {string} */ name) => `Saving adds “${name}” to your ingredients, in this aisle`,
      aisleLabel: 'Store aisle',
      aisleAria: (/** @type {number} */ n) => `Store aisle, row ${n}`,
      chooseAisle: 'Choose aisle',
    },
    paste: {
      label: 'Paste an ingredient list — one per line',
      placeholder: 'Pasta:\n1 lb rigatoni\n\nLemon ricotta cream:\n1 1/2 cups whole-milk ricotta\n2 lemons, zested and juiced\nSalt and black pepper',
      helpAria: 'How pasted lines are read',
      add: 'Add Ingredients',
      /** Each rendered with {@html}: static markup only, no user data. */
      help: [
        'One ingredient per line. Bullets and numbering are ignored.',
        'A line ending in “:” starts a component group, e.g. <em>Sauce:</em>',
        'Amount and unit come first: <em>1 1/2 cups rice</em>, <em>½ tsp salt</em>.',
        'Brackets become the note: <em>beef (flank or ribeye)</em>. Kitchen words in them go to prep: <em>(…, sliced)</em>.',
        'After a comma is prep: <em>shallot, finely minced</em>. So is a prep word before the name: <em>shredded chicken</em>.',
        '<em>(optional)</em> marks the line optional.',
        'A container becomes the unit: <em>6 oz can of tomato paste</em> → 1 can, note “6 oz”.',
        'Check the rows after adding: new ingredients are marked <strong class="text-tertiary">New</strong>, and look-alikes offer “Did you mean…”.',
      ],
    },

    method: {
      title: 'Method',
      markdown: 'Supports Markdown:',
      write: 'Write',
      preview: 'Preview',
      count: (/** @type {number} */ n) => `${n} ${plural(n, 'step')}`,
      titleAria: (/** @type {number} */ n) => `Step ${n} title`,
      titlePlaceholder: 'Step title (e.g. Boil pasta & reserve liquid)',
      menuAria: (/** @type {number} */ n) => `More for step ${n}`,
      moveUp: 'Move Step Up',
      moveDown: 'Move Step Down',
      remove: 'Remove Step',
      nothingToPreview: 'Nothing to preview yet.',
      directionsAria: (/** @type {number} */ n) => `Step ${n} directions`,
      directionsPlaceholder: 'Describe the technique, temperatures and timing… (Markdown supported)',
      minutesPlaceholder: '—',
      minutes: 'min',
      add: (/** @type {string} */ nn) => `Add Step ${nn}`,
    },
    notes: {
      title: 'Cook’s Secrets',
      hint: 'Family adjustments, the best brand of ricotta, or a side dish that always works.',
      markdown: 'Markdown works here too.',
      placeholder: 'e.g., Serve with a crisp chilled **Vermentino**. Don’t boil the ricotta directly or it may curdle.',
    },

    actions: {
      discardChanges: 'Discard Changes',
      discardDraft: 'Discard Draft',
      revert: 'Revert to Original',
      noChanges: 'No unsaved changes',
      unsaved: 'Unsaved changes',
      unsavedKept: 'Draft kept on this device',
      unsavedFull: 'Not saved · no room for a draft',
      moreAria: 'More save options',
      saveChanges: 'Save Changes',
      saveRecipe: 'Save Recipe',
    },

    errors: {
      title: 'Give the recipe a title.',
      serves: 'Servings must be 1–50.',
      minutes: 'Enter whole minutes.',
      ingredients: 'Add at least one ingredient.',
      aisle: 'Choose a store aisle for this new ingredient.',
      qty: 'Use amounts like 2, 1.5, 1/2 or 1 1/2 — or leave blank for “to taste”.',
    },
    problems: {
      count: (/** @type {number} */ n) => `${n} ${plural(n, 'thing')} to fix`,
      title: 'Title',
      serves: 'Servings',
      prepMinutes: 'Prep time',
      cookMinutes: 'Cook time',
      ingredients: 'Ingredients',
      qty: (/** @type {number} */ n) => `Amount, row ${n}`,
      aisle: (/** @type {number} */ n) => `Aisle, row ${n}`,
    },
    toasts: {
      noIngredientsFound: 'No ingredients found — put one per line, e.g. “1 lb rigatoni”.',
      addedIngredients: (/** @type {number} */ n) => `Added ${n} ${plural(n, 'ingredient')} — check the amounts and aisles.`,
      updated: 'Recipe updated.',
      added: (/** @type {string} */ title) => `${toastTitle(title)} saved.`,
      reverted: 'Recipe reverted to the original.',
      draftNoSpace: 'This device ran out of space for the draft. Try a smaller photo or an image link.',
      draftDiscarded: 'Draft discarded.',
      changesDiscarded: 'Changes discarded.',
      draftKept: 'Draft kept. Open the editor again to continue.',
      ingredientRemoved: (/** @type {string} */ name) => (name ? `Removed ${name}.` : 'Removed the ingredient.'),
      ingredientMoved: (/** @type {string} */ name, /** @type {string} */ group) => `Moved ${name || 'the ingredient'} to ${group}.`,
      groupDeleted: (/** @type {string} */ title, /** @type {number} */ n, /** @type {string} */ target) =>
        `Deleted ${title ? `“${title}”` : 'the group'}${n ? `; ${n} ${plural(n, 'ingredient')} moved to ${target}` : ''}.`,
      stepRemoved: (/** @type {number} */ n) => `Removed step ${n}.`,
    },
  },

  // Grocery list: page, week picker, Add Item form, department sections, side panels, print checklist, toasts.
  // Meal-pill labels ("Mon: Pasta", "Added by you", "Every week") come from sheetText.js: they are also written to the sheet.
  grocery: {
    breadcrumbAria: 'Breadcrumb',
    weeklyPlan: 'Weekly Dinner Plan',
    crumb: 'Grocery List',
    title: 'Grocery List',
    weekName: {
      thisWeek: 'this week',
      nextWeek: 'next week',
      lastWeek: 'last week',
      weekOf: (/** @type {string} */ date) => `the week of ${date}`,
    },
    introBefore: (/** @type {string} */ week) => `Auto-compiled from the planned dinners of ${week}`,
    savedOnDevice: (/** @type {boolean} */ connected) =>
      `Saved on this device${connected ? '' : ' — connect a Google Sheet to keep it in a [Provisions] tab'}.`,
    weekPicker: {
      aria: 'Grocery week',
      thisWeek: 'This Week',
      nextWeek: 'Next Week',
      minimalView: 'Minimal view',
    },
    share: 'Share',
    printList: 'Print Checklist',
    addItem: 'Add Item',
    closeForm: 'Close',
    /** Store mode: the phone layout for the shop (touch screens). One bar with the week, what's left and a ⋯ menu. */
    store: {
      /** "This week", "Next week", "Last week", "Week of Oct 10" */
      weekTitle: (/** @type {string} */ weekName) => weekName.replace(/^the /, '').replace(/^./, (c) => c.toUpperCase()),
      left: (/** @type {number} */ n) => `${n} left`,
      /** A past week's bar: what was bought, not what's left. */
      boughtOf: (/** @type {number} */ bought, /** @type {number} */ total) => `${bought} of ${total} bought`,
      menuAria: 'Grocery list options',
      thisWeek: 'This Week',
      nextWeek: 'Next Week',
      earlier: 'Earlier Week',
      later: 'Later Week',
      fullList: 'Full List',
      fullListNote: 'Aisle filters, what you have at home, overview',
      storeMode: 'Store Mode',
      synced: (/** @type {string} */ tab) => `Synced with the [${tab}] tab of your Google Sheet.`,
    },
    form: {
      ingredient: 'Ingredient',
      newBadge: 'New',
      newBadgeTitle: (/** @type {string} */ name) => `Adding it also adds “${name}” to your ingredients, in this aisle`,
      placeholder: 'e.g. bananas',
      noteLabel: 'Quantity or note',
      notePlaceholder: 'e.g. 2 bottles',
      aisle: 'Aisle',
      aisleKnownTitle: 'The ingredient’s aisle (change it in Profile → Ingredients)',
      submit: 'Add to List',
      weeksLegend: 'Which weeks',
      everyWeek: 'Every week',
      everyWeekHint: '— from this week on, until you buy it',
      justWeek: (/** @type {string} */ week) => `Just ${week}`,
    },
    filterAria: 'Filter by aisle',
    allAisles: 'All Aisles',
    // On-screen department names, used by the filter (`short`), the aisle headings, the Add Item aisle groups and the
    // printout (`label`); `short` is the start of `label`. The sheet keeps its own names (sheetText.departmentText).
    departments: {
      produce: { label: 'Produce & Herbs', short: 'Produce' },
      meat: { label: 'Meat & Seafood', short: 'Meat & Seafood' },
      dairy: { label: 'Dairy & Frozen', short: 'Dairy' },
      pantry: { label: 'Pantry, Spices & Bakery', short: 'Pantry' },
      other: { label: 'Other', short: 'Other' },
    },
    tabLabel: (/** @type {string} */ name, /** @type {number} */ count) => `${name} (${count})`,
    tapHintDismiss: 'Got it',
    tapHint: 'Tap an item once it’s in your basket. Already at home? Mark it At Home to keep it off every week’s list.',
    empty: {
      title: (/** @type {string} */ week) => `Nothing to buy for ${week}`,
      body: 'Plan a few dinners and their ingredients will be compiled here automatically.',
      openPlan: 'Open the weekly plan',
      /** A past week with nothing on its list: history, so no plan prompt. */
      pastTitle: (/** @type {string} */ week) => `Nothing was on the list for ${week}`,
      pastBody: 'Past weeks stay as they were.',
    },
    /** Everything is bought: a quiet finish. */
    /** A past week is a record: shown as it was, still tickable to note what you bought. */
    past: {
      note: 'A past week: its list stays as it was. You can still tick what you bought.',
      boughtOf: (/** @type {number} */ total) => `of ${total} bought`,
      skipped: (/** @type {number} */ n) => `${n} skipped`,
    },
    done: {
      title: (/** @type {number} */ n, /** @type {number} */ skipped = 0) => (skipped ? `${n ? `${n} bought` : 'Nothing bought'}, ${skipped} skipped` : `All ${n} bought`),
      body: (/** @type {string} */ week) => `Nothing left to buy for ${week}.`,
    },
    itemCount: (/** @type {number} */ n) => `${n} ${plural(n, 'item')}`,
    line: {
      sourcesAria: 'For',
      showAllAria: (/** @type {number} */ n, /** @type {string} */ name) => `Show all ${n} sources of ${name}`,
      more: (/** @type {number} */ n) => `+${n} more`,
      optional: 'Optional',
      menuAria: (/** @type {string} */ name) => `More for ${name}`,
      forNote: (/** @type {string[]} */ labels) => `For ${labels.join(', ')}`,
      skipMenu: 'Skip This Week',
      skipTitle: 'Sold out or not needed? Skip it for this week only',
      skipAria: (/** @type {string} */ name) => `Skip ${name} this week`,
      restoreAria: (/** @type {string} */ name) => `Put ${name} back on the list`,
      onHandMenu: 'Mark At Home',
      onHandTitle: 'Have it at home — keep it off the list',
      onHandAria: (/** @type {string} */ name) => `Mark ${name} as at home`,
      removeEveryTitle: 'Remove what you added (from every week)',
      removeTitle: 'Remove what you added',
      removeAria: (/** @type {string} */ name) => `Remove ${name}, added by you`,
      removeMenu: 'Remove',
    },
    leftOff: {
      past: (/** @type {number} */ n) => `${n} ${n === 1 ? 'ingredient was' : 'ingredients were'} left off because ${n === 1 ? 'it was' : 'they were'} at home.`,
      current: (/** @type {number} */ n) => `${n} ${n === 1 ? 'ingredient is' : 'ingredients are'} left off because ${n === 1 ? 'it’s' : 'they’re'} at home.`,
      needAria: (/** @type {string} */ name) => `Need ${name}: put it back on the list`,
      needIt: 'Need it',
      pastNote: 'This week is over, so its list stays as it was.',
      currentNote: 'Out of one? Tap Need it (or untick it on a recipe page) and it’s back on every week’s list.',
    },
    bought: { title: 'Bought', hide: 'Hide', show: 'Show' },
    skipped: { title: 'Skipped', hide: 'Hide', show: 'Show', note: 'Skipped for this week only. Tap one to put it back.' },
    overview: {
      title: 'Shopping Overview',
      toBuy: 'items to buy',
      onHand: 'at home',
      completion: 'Shopping completion',
      skipped: (/** @type {number} */ n) => `${n} skipped this week`,
    },
    toasts: {
      added: (/** @type {string} */ name, /** @type {boolean} */ everyWeek, /** @type {string} */ week, /** @type {boolean} */ wasOnHand) =>
        `Added ${name} to ${everyWeek ? 'your list until you buy it' : `the list for ${week}`}.` + (wasOnHand ? ' It’s no longer marked at home.' : ''),
      onHand: (/** @type {string} */ name) => `${name} is at home: it stays off every week’s list until you say you need it.`,
      needIt: (/** @type {string} */ name) => `${name} is back on the list.`,
      got: (/** @type {string} */ name) => `Got ${name}.`,
      skipped: (/** @type {string} */ name) => `Skipped ${name} this week.`,
      removed: (/** @type {string} */ name, /** @type {boolean} */ everyWeek) =>
        `Removed ${name} from ${everyWeek ? 'every week’s list' : 'this week’s list'}.`,
      copied: 'Grocery list copied to your clipboard.',
      shareFailed: 'Couldn’t share the list from this browser.',
    },
    shareText: {
      title: 'MealCaster grocery list',
      heading: (/** @type {string} */ range) => `MealCaster grocery list · ${range}`,
    },
    print: {
      title: 'Grocery List',
      summary: (/** @type {string} */ week, /** @type {number} */ count, /** @type {string[]} */ sources) =>
        `${week} · ${count} ${plural(count, 'item')} to buy${sources.length ? `\u00a0· for ${sources.join(', ')}` : ''}`,
      optional: 'optional',
      nothingLeft: 'Nothing left to buy.',
    },
  },

  // Profile & Settings, the Ingredients manager dialog, the erase-data dialog, and the storage toasts (storage.svelte.js)
  // and wipe toast (wipe.js). Colour and weekday names shown here come from sheetText.js (they are written to the sheet).
  profile: {
    breadcrumbAria: 'Breadcrumb',
    weeklyPlan: 'Weekly Dinner Plan',
    title: 'Profile & Settings',
    intro: 'Planning, Ingredients and Recipe Tags are shared through your Google Sheet; the rest stay on this device.',
    badges: {
      synced: (/** @type {string} */ tab) => `Synced · [${tab}]`,
      savedOnDevice: 'Saved on this device',
      notSynced: 'Not synced',
    },
    planning: {
      title: 'Planning',
      returnToPlanner: 'Return to the planner after choosing a meal',
      returnToPlannerHint: 'In the catalog, picking a meal (or Surprise Me) takes you back to the weekly plan. Switch off to stay in the catalog and see a confirmation instead.',
      weekStarts: 'Week starts on',
      weekStartsHint: 'The first day of the weekly plan and the grocery week. Your plan keeps its dates; grocery lists move to the new weeks.',
      weekStartChanged: (/** @type {string} */ day) => `Weeks now start on ${day}.`,
    },
    ingredients: {
      title: 'Ingredients',
      intro: 'Everything your recipes and grocery lists use, each with its store aisle. An ingredient marked at home stays off every grocery list until you untick it — here, on a recipe that uses it, or with Need it on the grocery list. Edit names and aisles, merge duplicates, or delete ones no recipe uses.',
      count: (/** @type {number} */ n, /** @type {number} */ inStock) => `${n} ${plural(n, 'ingredient')} · ${inStock} at home`,
      none: 'None yet — they’re added with your recipes.',
      viewEdit: 'View / Edit',
    },
    tags: {
      title: 'Recipe Tags',
      intro: (/** @type {boolean} */ samples) =>
        `Every tag your recipes use. Pick a colour for your own tags, or rename or delete them: renaming or deleting changes every recipe with that tag${samples ? ', sample recipes included (their editor then offers Revert to Original)' : ''}, and renaming to a tag you already use merges the two. The built-in tags can’t be changed. New tags get a colour as they appear.`,
      recipeCount: (/** @type {number} */ n) => `${n} ${plural(n, 'recipe')}`,
      newNameAria: (/** @type {string} */ tag) => `New name for ${tag}`,
      rename: 'Rename',
      builtIn: 'Built-in',
      colourAria: (/** @type {string} */ tag) => `Colour for ${tag}`,
      renameAria: (/** @type {string} */ tag) => `Rename ${tag}`,
      deleteAria: (/** @type {string} */ tag) => `Delete ${tag}`,
      none: 'No recipe uses a tag yet.',
      resetHint: 'Reset hands every tag a colour again, from scratch, for everyone sharing the sheet.',
      resetColours: 'Reset Colours',
      toasts: {
        merged: (/** @type {string} */ from, /** @type {string} */ into) => `Merged “${from}” into “${into}”.`,
        renamed: (/** @type {string} */ from, /** @type {string} */ to, /** @type {string} */ recipes) => `Renamed “${from}” to “${to}” on ${recipes}.`,
        removed: (/** @type {string} */ tag, /** @type {string} */ recipes) => `Removed “${tag}” from ${recipes}.`,
        renameFailed: 'Couldn’t rename the tag.',
        deleteFailed: 'Couldn’t delete the tag.',
        coloursReset: 'Tag colours reset.',
      },
    },
    device: {
      title: 'This Device',
      appearance: {
        title: 'Appearance',
        hint: 'Light, dark, or the same as this device’s setting.',
        light: 'Light',
        dark: 'Dark',
        system: 'System',
      },
      printing: { title: 'Recipe Printing', hint: 'Defaults for the Print Options dialog on a recipe.' },
      catalog: {
        title: 'Catalog',
        hidePlanned: 'Hide meals already planned this week',
        hidePlannedHint: 'Starts the catalog with “Unplanned this week” switched on. The meal on the day you’re swapping stays listed.',
        hideRecent: 'Hide repeats within a week',
        hideRecentHint: (/** @type {number} */ days) =>
          `Starts the catalog with “No repeats within a week” switched on: it hides recipes made or planned within ${days} days of the evening you’re planning.`,
      },
      export: {
        title: 'Export',
        button: 'Export (.xlsx)',
        description: (/** @type {string} */ contents) =>
          `Download your ${contents} as an .xlsx workbook with MealCaster’s tabs — a backup, or something to open in Excel or Numbers. Uploaded photos that haven’t reached Google Drive are left out.`,
        ingredients: (/** @type {number} */ n) => `${n} ${plural(n, 'ingredient')}`,
        recipes: (/** @type {number} */ n) => `${n} ${plural(n, 'recipe')}`,
        plannedDinners: 'planned dinners',
        groceryList: 'the viewed week’s grocery list',
        settings: 'settings',
        and: ' and ',
        downloaded: 'Workbook downloaded.',
      },
    },
    storage: {
      title: 'Storage',
      overBudget: (/** @type {string} */ used, /** @type {string} */ budget) => `About ${used} used, shared with other apps on the same site. This browser allows more than the usual ${budget}.`,
      used: (/** @type {string} */ used, /** @type {string} */ budget) => `About ${used} of the roughly ${budget} this browser allows the site (other apps on the same site share it).`,
      meterAria: 'Storage used',
      /** Rendered with {@html}: no user data. */
      outOfSpace: (/** @type {boolean} */ synced) =>
        `<strong class="font-bold">Out of space:</strong> recent changes aren’t saved on this device and are lost if the page reloads${synced ? ' (apart from what has synced to your Google Sheet)' : ''}. Free up space by removing uploaded photos or data from other apps on this site.`,
      /** Rendered with {@html}: no user data. */
      nearlyFull: '<strong class="font-bold">Nearly full.</strong> New changes may soon stop saving on this device.',
      photosWaiting: (/** @type {number} */ n, /** @type {string} */ size) => `${n} uploaded ${plural(n, 'photo is', 'photos are')} waiting for Google Drive (${size}).`,
      photosUpload: 'They upload on the next sync.',
      photosConnect: (/** @type {number} */ n) => `Connect a Google Sheet to move ${n === 1 ? 'it' : 'them'} off this device.`,
      persisted: 'The browser keeps this data rather than clearing it to free up space.',
      notPersisted: 'The browser may clear this data when the device runs low on space.',
      askToKeep: 'Ask to Keep It',
      keepYes: 'This browser will keep MealCaster’s data.',
      keepNo: 'The browser said no. Browsers decide this themselves, often by how much you use a site.',
      /** Toasts raised by storage.svelte.js. */
      toasts: {
        outOfSpace: 'This device is out of storage space, so recent changes aren’t saved here.',
        nearlyFull: 'This device is nearly out of storage space for MealCaster.',
        details: 'Details',
      },
    },
    danger: {
      title: 'Danger Zone',
      /** Rendered with {@html}: no user data. */
      description: '<strong class="text-on-surface">Disconnect and erase all local data.</strong> Signs out of Google and permanently removes every recipe, plan, grocery list and setting saved in this browser, then starts MealCaster fresh. Your Google Sheet is not changed. This can’t be undone — handy for testing a clean start.',
      button: 'Disconnect & Erase…',
    },
    wipe: {
      title: 'Erase all local data?',
      /** Rendered with {@html}: no user data. */
      intro: 'This signs you out of Google and permanently removes the following from <strong class="text-on-surface">this browser</strong>. It can’t be undone.',
      erased: [
        'Every recipe you added or edited, deleted samples and favorites',
        'Your meal plan and grocery lists',
        'Aisle mappings, print defaults and other settings',
        'The Google Sheets connection, tab names and sync history',
      ],
      sheetBefore: 'Your Google Sheet',
      sheetName: (/** @type {string} */ name) => `“${name}”`,
      sheetFallback: 'spreadsheet',
      sheetAfter: 'is not changed. Anything that was synced can be brought back by connecting to it again.',
      nothingConnected: 'Nothing is connected, so there is no copy elsewhere — anything not exported will be lost.',
      confirm: 'Erase Everything',
      toast: 'Disconnected and erased all local data on this device.',
    },
  },

  // The Ingredients manager (opened from Profile → Ingredients → View / Edit).
  ingredientsDialog: {
    title: 'Ingredients',
    newAria: 'New ingredient',
    newPlaceholder: 'New ingredient, e.g. bananas',
    aisleAria: 'Aisle',
    addShort: 'Add',
    add: 'Add Ingredient',
    searchAria: 'Search ingredients',
    searchPlaceholder: (/** @type {number} */ n) => `Search ${n} ingredients`,
    showAria: 'Show',
    filters: {
      all: (/** @type {number} */ n) => `All (${n})`,
      stock: (/** @type {number} */ n) => `At home (${n})`,
      unused: (/** @type {number} */ n) => `Not in a recipe (${n})`,
    },
    recipeCount: (/** @type {number} */ n) => (n ? `${n} ${plural(n, 'recipe')}` : 'Not in a recipe'),
    inStockTitle: 'At home — untick when you run out',
    notInStockTitle: 'Tick when you have it at home',
    inStockAria: (/** @type {string} */ name) => `${name} at home`,
    editAria: (/** @type {string} */ name) => `Edit ${name}`,
    name: 'Name',
    plural: 'Plural',
    optional: '(optional)',
    pluralPlaceholder: 'None',
    aisle: 'Aisle',
    isAlready: (/** @type {string} */ name) => `“${name}” is already an ingredient.`,
    mergeIntoIt: (/** @type {string} */ name) => `Merge ${name} into it`,
    changesShow: (/** @type {number} */ n) => `Changes show in every recipe that uses it${n ? ` (${n} ${plural(n, 'recipe')})` : ''}. Leave Plural empty for words like rice or mint.`,
    save: 'Save',
    mergeInto: 'Merge into…',
    usedByTitle: (/** @type {number} */ n) => `Used by ${n} ${plural(n, 'recipe')} — merge it into another ingredient instead`,
    deleteQuestion: (/** @type {string} */ name) => `Delete ${name}?`,
    onlyUnused: 'Only ingredients no recipe uses can be deleted.',
    mergeBefore: 'Every recipe line and grocery item using',
    mergeMiddle: 'will use the ingredient you pick, and',
    mergeAfter: 'is removed. Use it for duplicates, like “yellow onion” and “onion” (put “yellow” in the recipe’s note).',
    mergeAria: (/** @type {string} */ name) => `Merge ${name} into`,
    mergePlaceholder: 'Ingredient to keep',
    merge: 'Merge',
    back: 'Back',
    noMatchName: 'No ingredient by that name.',
    noMatch: 'No ingredient matches.',
    empty: 'No ingredients yet — they’re added with your recipes.',
    toasts: {
      already: (/** @type {string} */ name) => `You already have ${name}.`,
      added: (/** @type {string} */ name, /** @type {string} */ aisle) => `Added ${name} (${aisle}).`,
      saved: (/** @type {string} */ name) => `Saved ${name}.`,
      merged: (/** @type {string} */ from, /** @type {string} */ into, /** @type {number} */ n) =>
        `Merged ${from} into ${into}${n ? ` (${n} ${plural(n, 'recipe')} updated)` : ''}.`,
      deleted: (/** @type {string} */ name) => `Deleted ${name}.`,
    },
  },

  // Google Sheets connection (account, spreadsheet and sync steps), the first-sync choice, Column Conflicts, and the
  // messages sync raises (toasts, errors). Names of sheet-bound values come from sheetText.js; tab and column names are
  // inserted by the callers from schema.js, never written out here.
  sheets: {
    connection: {
      title: 'Google Sheets',
      closeAria: 'Close',
      stepsAria: 'Connection steps',
      done: ' (done)',
      steps: {
        account: { label: 'Google account', subtitle: 'Sign in with the Google account whose Drive holds your spreadsheet.' },
        sheet: { label: 'Spreadsheet', subtitle: 'Choose the spreadsheet MealCaster keeps your recipes, plans and grocery lists in.' },
        sync: { label: 'Sync', subtitle: 'Choose how syncing works, then sync.' },
      },
    },
    account: {
      notSetUp: 'Google sync isn’t set up for this build',
      devHint: 'Add GOOGLE_CLIENT_ID, GOOGLE_API_KEY and GOOGLE_APP_ID to repo/.env.local (see .env.example), then restart the dev server.',
      prodHint: 'Everything is saved on this device.',
      signedInDefault: 'Signed in to Google',
      signedIn: 'Signed in',
      switchAccount: 'Use a different account',
      signedOutLinked: (/** @type {string} */ email, /** @type {string} */ name) =>
        `You’re signed out, so changes stay on this device. Reconnect${email ? ` as ${email}` : ''} to keep syncing “${name}”.`,
      yourSpreadsheet: 'your spreadsheet',
      intro: 'MealCaster keeps your recipes, plans and grocery lists in a Google Sheet in your Drive. It can only open the spreadsheet you choose or create — nothing else in your Drive.',
      signInAs: (/** @type {string} */ email) => `Sign in as ${email}`,
      signIn: 'Sign in with Google',
      continue: 'Continue',
    },
    sheet: {
      linked: 'Linked spreadsheet',
      openInSheets: 'Open in Google Sheets',
      createTitle: 'Create a new spreadsheet',
      cancel: 'Cancel',
      chooseDifferent: 'Choose a Different One',
      createNew: 'Create a New One',
      createCardBody: 'MealCaster makes it in your Google Drive with the right tabs. The easiest start.',
      or: 'or',
      useExisting: 'Use an existing spreadsheet',
      useExistingBody: 'Pick one from your Drive — for example one another device already syncs with.',
      chooseFromDrive: 'Choose from Drive',
      name: 'Spreadsheet name',
      createButton: 'Create New Sheet',
      firefoxLead: 'Using Firefox?',
      firefoxBody: 'If the Google Drive window stays blank or says the API developer key is invalid, click the shield icon in the address bar, turn off Enhanced Tracking Protection for this site, then reload.',
      safariLead: 'Using Safari or the Home Screen app?',
      safariBody: 'Safari can block the Google Drive window: it doesn’t open, or asks to let docs.google.com use cookies and then says the API developer key is invalid. Use Create New Sheet instead, or turn off Prevent Cross-Site Tracking in Safari’s privacy settings while you choose, then turn it back on.',
      templateLead: 'Setting one up yourself?',
      templateBody: 'Download an empty template with just the header rows, upload it to Google Drive, open it as a Google Sheet, then choose it here.',
      templateButton: 'Empty Template (.xlsx)',
      templateDownloaded: 'Template downloaded.',
      tabNames: 'Tab names',
      advanced: '(advanced)',
      needsFixing: ' — needs fixing',
      fixTabNames: 'Fix the tab names first.',
      tabNamesHint: 'Only change these to match a spreadsheet that already uses other names. MealCaster adds a tab if it’s missing.',
      tabLabels: { ingredients: 'Ingredients', weeklyPlan: 'Weekly meals', recipes: 'Recipes', settings: 'Settings', provisions: 'Grocery list' },
      optional: 'Optional',
      groceryTabHint: 'Also keep the weekly grocery list in its own tab.',
      tabName: 'Tab name',
      tabNameAria: (/** @type {string} */ label) => `${label} tab name`,
      tabTitle: (/** @type {number} */ n, /** @type {string} */ columns) => `${n} columns: ${columns}`,
      renamedTab: 'A renamed tab syncs as a new one: MealCaster fills the tab with the new name (adding it if needed) and leaves the old tab as it is.',
      clearSaved: 'Clear Saved Settings',
      savedCleared: 'Saved Sheets settings cleared.',
      back: 'Back',
      continue: 'Continue',
    },
    sync: {
      noneLinked: 'No spreadsheet is linked yet, so everything is saved on this device.',
      chooseSpreadsheet: 'Choose a Spreadsheet',
      googleAccount: 'Google account',
      signedIn: 'Signed in',
      signedOut: 'Signed out',
      spreadsheet: 'Spreadsheet',
      change: 'Change',
      howTitle: 'How to sync',
      directionAria: 'Sync direction',
      directions: {
        bidirectional: { title: 'Bidirectional Sync', body: 'Changes in Sheets or MealCaster reflect in both. If both changed the same row, the Google Sheet wins.' },
        pushOnly: { title: 'Sheets as Backup', body: 'The sheet is an online backup that mirrors this device; edits made in the sheet are overwritten.' },
      },
      confirmBackup: (/** @type {string} */ name) =>
        `The next sync will make “${name}” match this device: rows that differ are overwritten and rows only in the spreadsheet are deleted, including edits made there by other devices.`,
      theSpreadsheet: 'the spreadsheet',
      keepBidirectional: 'Keep Bidirectional',
      switchToBackup: 'Switch to Backup',
      instantPush: 'Instant Reactive Push',
      instantPushHint: 'Push changes a moment after you make them. Off means syncing only on connect, when you return to the app, or when you press Sync Now.',
      syncTitle: 'Sync',
      startSyncing: 'Start Syncing',
      resolveColumns: 'Resolve Columns',
      syncing: 'Syncing…',
      mappingSaved: (/** @type {number} */ n) => `Column mapping saved for ${n} ${plural(n, 'tab')}.`,
      renamedColumns: 'Renamed or moved columns in your sheet?',
      checkHeaders: 'Check Column Headers',
      back: 'Back',
      disconnect: 'Disconnect…',
      done: 'Done',
      connected: (/** @type {string} */ name) => `Connected to “${name}”.`,
      yourSpreadsheet: 'your spreadsheet',
    },
    firstSync: {
      titleBackup: (/** @type {boolean} */ empty, /** @type {string} */ name) => `${empty ? 'Empty' : 'Overwrite'} “${name}” to match this device?`,
      titleCombine: (/** @type {string} */ name) => `Combine with “${name}”?`,
      yourSpreadsheet: 'your spreadsheet',
      backupEmpty: 'This device has no ingredients, recipes, plan or grocery list, but the spreadsheet does.',
      backupHasData: 'The spreadsheet already has data.',
      backupExplain: 'In Sheets as Backup mode the spreadsheet is a copy of this device, so syncing will overwrite matching rows and delete the rest of what is listed under Spreadsheet.',
      backupRestore: 'To get that data onto this device instead, restore it: sync switches to Bidirectional.',
      both: 'The spreadsheet and this device both have data. Choose what happens on this first sync.',
      columns: { spreadsheet: 'Spreadsheet', device: 'This device' },
      rows: { ingredients: 'Ingredients', recipes: 'Recipes', weeklyPlan: 'Planned dinners', provisions: 'Grocery lines', settings: 'Settings' },
      aria: 'First sync',
      options: {
        merge: { title: 'Merge both', body: 'Add what’s only on this device to the spreadsheet. Where both have the same recipe, dinner or grocery line, the spreadsheet’s version is kept.' },
        sheetOnly: { title: 'Use the spreadsheet only', body: 'Replace this device’s ingredients, recipes, plan and grocery list with the spreadsheet’s. Anything only on this device is removed.' },
      },
      dontConnect: 'Don’t Connect',
      restore: 'Restore From Spreadsheet',
      syncing: 'Syncing…',
      emptySpreadsheet: 'Empty Spreadsheet',
      overwriteSpreadsheet: 'Overwrite Spreadsheet',
      mergeAndSync: 'Merge & Sync',
      replaceDevice: 'Replace This Device',
    },
    columns: {
      title: 'Resolve Spreadsheet Column Conflicts',
      notChecked: 'Not checked yet',
      conflicts: (/** @type {number} */ n) => `${n} ${plural(n, 'conflict')} to resolve`,
      resolved: 'Headers resolved',
      subtitle: 'Check that the header row of each tab matches what MealCaster expects. Map renamed columns below, or repair the sheet’s header row in one step.',
      closeAria: 'Close column conflicts',
      readFrom: (/** @type {string} */ name) => `Read from “${name}”:`,
      yourSpreadsheet: 'your spreadsheet',
      detectedFromPaste: 'Detected from the rows you pasted:',
      missing: (/** @type {number} */ n) => `${n} missing`,
      renamed: (/** @type {number} */ n) => `${n} renamed`,
      unrecognized: (/** @type {number} */ n) => `${n} unrecognized`,
      allMatch: 'all headers match',
      willBeCreated: 'tab will be created',
      emptyAddHeaders: 'empty — headers will be added',
      reading: 'reading…',
      notCheckedShort: 'not checked',
      repair: 'Repair Header Row',
      repairTitleLive: 'Renames and adds headers in row 1 of the sheet',
      repairTitlePaste: 'Copies a corrected row 1 to paste into the sheet',
      repairTitleMatch: 'This tab’s headers already match',
      readAgain: 'Read the sheet again',
      pasteNew: 'Paste new rows for this tab',
      tabsAria: 'Sheet tabs',
      tab: (/** @type {string} */ name) => `Tab: ${name}`,
      readingSheet: 'Reading your spreadsheet…',
      tryAgain: 'Try again',
      noTab: (/** @type {string} */ tab) => `There’s no “${tab}” tab yet`,
      tabEmpty: (/** @type {string} */ tab) => `The “${tab}” tab is empty`,
      nothingToResolve: (/** @type {boolean} */ missing) => `Nothing to resolve — the next sync ${missing ? 'creates the tab and ' : ''}writes MealCaster’s column headers.`,
      copyTop: (/** @type {string} */ tab) => `Copy the top of your “${tab}” tab`,
      noSignIn: 'Google sign-in isn’t set up yet, so MealCaster can’t read your sheet directly. Copy the first rows instead:',
      pasteSteps: [
        (/** @type {string} */ tab) => `Open your spreadsheet on the “${tab}” tab.`,
        () => 'Click row number 1, then Shift-click row number 3 to select the header row and two rows of data.',
        () => 'Copy (⌘C / Ctrl+C) and paste here.',
      ],
      csvNote: 'A CSV export of the tab works too. Nothing you paste leaves this device.',
      rowsLabel: (/** @type {string} */ tab) => `Rows 1–3 of ${tab}`,
      tryExample: 'Try with example rows',
      checkHeaders: 'Check Headers',
      header: { expected: 'Expected column', status: 'Status', sheetColumn: 'Sheet column', preview: 'Cell preview (rows 2–3)', action: 'Mapping action' },
      unrecognizedBefore: 'Unrecognized:',
      unrecognizedCol: (/** @type {string} */ letter) => ` (Col ${letter})`,
      ignoresColumns: (/** @type {number} */ n) => `— MealCaster ignores ${n === 1 ? 'this column' : 'these columns'} and leaves ${n === 1 ? 'it' : 'them'} untouched.`,
      safeTitle: 'Safe, reversible header fixes',
      safeLive: '“Repair Header Row” only renames or adds headers in row 1 of the tab — it never touches cell values or past dinners, and Undo puts the old headers back.',
      safePaste: 'Nothing is written to your sheet from here. “Repair Header Row” copies a corrected row 1 for you to paste into cell A1 — it only renames or adds headers and never touches cell values or past dinners.',
      autoAdd: 'Auto-add missing optional headers',
      autoAddHint: 'Optional columns the sheet lacks are appended instead of flagged.',
      pasteAgain: (/** @type {string} */ tab) => `Paste ${tab} Again`,
      save: 'Save Column Mapping',
      saveTitleConflicts: 'Resolve every conflict first',
      saveTitleNone: 'Check at least one tab first',
      required: 'Required',
      optional: 'Optional',
      badges: { bound: 'Bound', mapped: 'Mapped', suggested: 'Fuzzy match', missing: 'Missing header', append: 'Will be added', ignored: 'Left out' },
      columnLabel: (/** @type {string} */ column) => `Sheet column for ${column}`,
      colOption: (/** @type {string} */ header, /** @type {string} */ letter) => `${header} (Col ${letter})`,
      none: '— None (column missing) —',
      suggestedFrom: 'Suggested from a similar header name',
      noSuchColumn: 'No such column in row 1 of the sheet.',
      addedAs: (/** @type {string} */ letter) => `Added as column ${letter} when you repair the header row.`,
      leftEmpty: 'MealCaster will leave this field empty.',
      empty: '(empty)',
      pasteMore: 'Paste rows 2–3 as well to preview values.',
      noData: 'No data mapped yet',
      confirm: 'Confirm',
      ignore: 'Ignore',
      appendHeader: 'Append Header',
      errors: {
        firstRowEmpty: 'The first row is empty — copy starting from row 1, the header row.',
        notMealCaster: 'None of these look like MealCaster headers. Make sure the copy starts at row 1 of the tab.',
        readFailed: (/** @type {string} */ message) => `Couldn’t read the spreadsheet: ${message}`,
        pasteFirst: 'Paste the copied rows first.',
      },
      toasts: {
        updateFailed: (/** @type {string} */ message) => `Couldn’t update the sheet: ${message}`,
        clipboardFailed: 'Couldn’t copy to the clipboard from this browser.',
        repairedLive: (/** @type {string} */ tab) => `Header row of “${tab}” repaired in your sheet.`,
        repairedCopied: (/** @type {string} */ tab) => `Repaired header row copied — paste it into cell A1 of the “${tab}” tab.`,
        savedLive: 'Column mapping saved — syncing with your sheet.',
        savedPaste: 'Column mapping saved — sync will read your sheet this way.',
      },
      /** What each column holds, shown under its name. Values written to the sheet come from sheetText.js. */
      notes: {
        ingredients: {
          Ingredient_ID: 'Unique ID recipes point to — keep it as is once made.',
          Name: 'Ingredient name, singular (e.g. green onion).',
          Plural: 'Plural name (green onions); blank when it has none.',
          Aisle: `Store aisle, e.g. ${sheetText.aisleText[0].label} or ${sheetText.aisleText[2].label}.`,
          On_Hand: 'TRUE while you have it at home (kept off the grocery list).',
        },
        weeklyPlan: {
          Date_ISO: 'The dinner’s date, e.g. 2026-10-21.',
          Day_Of_Week: 'Weekday name, for reading the sheet.',
          Recipe_ID_Assigned: 'Recipe_ID of the dinner planned that day.',
          Completed_Flag: 'TRUE once the dinner has been cooked.',
          Custom_Notes: 'Free-text notes for that evening.',
        },
        recipes: {
          Recipe_ID: 'Unique ID the weekly plan points to.',
          Title: 'Recipe name shown on cards.',
          Description: 'One or two sentences about the dish.',
          Ingredients_JSON: 'Ingredient lines: Ingredient_ID, amount, unit, note, prep, optional.',
          Method_Steps: 'Numbered step-by-step prep & cooking.',
          Image_URL: 'Link to a photo of the dish.',
          Tags: 'Comma-separated recipe tags (e.g. Vegetarian, Gluten-Free).',
          Favorite_Flag: 'TRUE for starred recipes.',
          Category: 'Optional, comma-separated meals: Breakfast, Lunch, Dinner, Side, Snack, Dessert, Other. Anything else becomes a tag.',
          Servings: 'How many people the recipe feeds.',
          Prep_Minutes: 'Hands-on prep time in minutes.',
          Cook_Minutes: 'Cooking time in minutes.',
          Notes: 'Cook’s secrets, in Markdown.',
          Heads_Up_JSON: `Things to do ahead, e.g. [{"${sheetText.headsUpKeys.text}": "Soak the chickpeas overnight.", "${sheetText.headsUpKeys.daysBefore}": 1}]; plain text = on the day.`,
          Date_Added: 'Date the recipe was added (YYYY-MM-DD), for the Newest sort. The earliest date any device has wins.',
        },
        provisions: {
          Week_Of: `First day of the grocery week (${sheetText.weekdays[6]} unless changed in Profile & Settings).`,
          Item: 'Ingredient or product to buy.',
          Detail: 'Amount and notes, e.g. 450 g.',
          Department: 'Store aisle the item is filed under.',
          Status: `${sheetText.status.toBuy} or ${sheetText.status.bought}. ${sheetText.status.skipped}: not bought this week only. ${sheetText.status.onHand}: left off the list because it’s at home (change that in [Ingredients]).`,
          Source: `Meals the item is for, “${sheetText.sourceAddedByYou}” or “${sheetText.sourceEveryWeek}”.`,
          Line_Key: 'MealCaster’s ID for the line — leave it as is.',
          Added: 'What was added by hand, for MealCaster — leave it as is.',
        },
        settings: {
          Section: `What kind of setting the row is, e.g. ${sheetText.returnToPlannerRow.Section}.`,
          Name: `The setting’s name, e.g. ${sheetText.weekStartsOnRow.Name}.`,
          Value: `The setting’s value, e.g. ${sheetText.weekdays[6]}.`,
        },
      },
    },
    errors: {
      sessionEnded: 'Your Google session ended — reconnect to keep syncing.',
      noAccess: 'MealCaster doesn’t have access to this spreadsheet. Choose it again from Google Drive.',
      notFound: 'This spreadsheet can’t be found — it may have been deleted. Choose another one.',
      busy: 'Google Sheets is busy right now. Try again in a minute.',
      offline: 'You’re offline. Changes are kept on this device and sync when you’re back.',
      googleSaid: (/** @type {string} */ message) => `Google Sheets said: ${message}`,
      syncFailed: 'Sync failed.',
      newerVersion: 'This spreadsheet was set up by a newer MealCaster. Reload the app to update it, then sync again.',
      olderVersion: 'This spreadsheet uses an older MealCaster layout, so it can’t be synced. Convert it first, or choose another spreadsheet.',
      notSignedIn: 'Not signed in to Google.',
      cantReach: 'Couldn’t reach Google.',
      inTrash: 'That spreadsheet is in the trash.',
      photoType: 'Only JPG, PNG or WebP photos can be uploaded.',
      connectionCheck: 'Couldn’t reach Google — check your connection.',
      notGranted: 'Google access wasn’t granted, so MealCaster can’t sync.',
      popupBlocked: 'The Google sign-in window was blocked — allow pop-ups for this site and try again.',
      popupClosed: 'Google sign-in was closed before it finished.',
      stillLoading: 'Google sign-in is still loading — try again in a moment.',
      restarted: 'Sign-in restarted.',
    },
    tabErrors: {
      enter: 'Enter a tab name.',
      tooLong: 'Keep tab names to 31 characters.',
      badChars: 'Tab names can’t contain [ ] : * ? / \\',
      duplicate: 'Each tab needs its own name.',
    },
    picker: {
      title: 'Choose your MealCaster spreadsheet',
      blocked: 'The Google Drive window didn’t open — your browser may be blocking it. Try again, or create a new spreadsheet instead.',
    },
    toasts: {
      updated: (/** @type {number} */ n) => `Updated from Google Sheets (${n} ${plural(n, 'change')}).`,
      signedInAs: (/** @type {string} */ email) => `Signed in as ${email}. Choose a spreadsheet for this account.`,
      disconnected: 'Disconnected from Google Sheets. Your data stays on this device.',
    },
  },

  // Relative-time wording used by dates.js (formatLastMade) and the LastMade component.
  lastMade: {
    never: 'Not made yet',
    today: 'Last made today',
    yesterday: 'Last made yesterday',
    overAYear: 'Last made over a year ago',
    /** @param {number} n @param {'day' | 'week' | 'month'} unit */
    ago: (n, unit) => `Last made ${n} ${plural(n, unit)} ago`,
  },
};
