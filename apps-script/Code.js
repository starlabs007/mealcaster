/**
 * @OnlyCurrentDoc
 */
// MealCaster heads-up calendar (apps-script/README.md). BUILT FILE: don't edit it, it is replaced on every update.
// Your settings are in Config.js. Source: apps-script/src/ and src/lib/ in the MealCaster repo
// (npm run build:apps-script).

var MealCasterCalendar = function(exports) {
  "use strict";var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));

  const status = {
    onHand: "On hand",
    bought: "Bought",
    toBuy: "To buy",
    skipped: "Skipped"
  };
  const returnToPlannerRow = { Section: "Preference", Name: "Return to planner after choosing a meal" };
  const schemaVersionRow = { Section: "Schema", Name: "Version" };
  const weekStartsOnRow = { Section: "Preference", Name: "Week starts on" };
  const tagColourSection = "Tag Colour";
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const aisleText = [
    { tag: "Produce", label: "Produce" },
    { tag: "Herbs", label: "Herbs" },
    { tag: "Fresh", label: "Meat & Seafood" },
    { tag: "Dairy", label: "Dairy & Eggs" },
    { tag: "Refrigerated", label: "Refrigerated" },
    { tag: "Pantry", label: "Pantry" },
    { tag: "Noodles", label: "Noodles & Rice" },
    { tag: "Sauces", label: "Sauces & Condiments" },
    { tag: "Spices", label: "Spices" },
    { tag: "Bakery", label: "Bakery" },
    { tag: "Frozen", label: "Frozen" },
    { tag: "Other", label: "Other" }
  ];
  const sourceAddedByYou = "Added by you";
  const sourceEveryWeek = "Every week";
  const headsUpKeys = { text: "text", daysBefore: "daysBefore" };
  const START = "\u2068";
  const END = "\u2069";
  const toastTitle = (title) => title.includes(START) ? title : `${START}${title}${END}`;
  function plural(n, singular, pluralForm = singular + "s") {
    return n === 1 ? singular : pluralForm;
  }
  const text = {
    common: {
      /** Heads-ups (things a recipe needs done ahead) on the recipe page, planner cards and catalog cards. */
      headsUps: {
        /** When it's due, before the dinner: "The day before". */
        lead: (n) => n === 0 ? "On the day" : n === 1 ? "The day before" : `${n} days before`,
        /** Catalog and planner pill: "1 day ahead". */
        ahead: (n) => `${n} ${plural(n, "day")} ahead`,
        aheadAria: (n, texts) => `Needs ${n === 1 ? "a day’s" : `${n} days’`} notice: ${texts.join(" ")}`,
        today: "Today",
        /** A reminder on an earlier card: "For tomorrow", "For Monday". */
        forDay: (days, weekday) => days === 1 ? "For tomorrow" : `For ${weekday}`,
        /** Minimal view's reminder adds the dinner to the label: "For tomorrow · Hummus". */
        forDinner: (forDay, title) => `${forDay} · ${title}`,
        calloutAria: "Heads-up",
        /** Toast when a dinner lands on a day too soon for its heads-up. */
        tooSoon: (title, n, what) => `${toastTitle(title)} needs ${n === 1 ? "a day’s" : `${n} days’`} notice: ${what}`,
        /** Event title in the heads-up Google Calendar (#303, apps-script/): "Heads-up: Soak the chickpeas overnight — for Friday’s Chana Masala". */
        calendarTitle: (what, weekday, title) => `Heads-up: ${what.replace(/[.\s]+$/, "")} — for ${weekday}’s ${title}`
      }
    },
    // Google Sheets connection (account, spreadsheet and sync steps), the first-sync choice, Column Conflicts, and the
    // messages sync raises (toasts, errors). Names of sheet-bound values come from sheetText.js; tab and column names are
    // inserted by the callers from schema.js, never written out here.
    sheets: {
      columns: {
        /** What each column holds, shown under its name. Values written to the sheet come from sheetText.js. */
        notes: {
          ingredients: {
            Ingredient_ID: "Unique ID recipes point to — keep it as is once made.",
            Name: "Ingredient name, singular (e.g. green onion).",
            Plural: "Plural name (green onions); blank when it has none.",
            Aisle: `Store aisle, e.g. ${aisleText[0].label} or ${aisleText[2].label}.`,
            On_Hand: "TRUE while you have it at home (kept off the grocery list)."
          },
          weeklyPlan: {
            Date_ISO: "The dinner’s date, e.g. 2026-10-21.",
            Day_Of_Week: "Weekday name, for reading the sheet.",
            Recipe_ID_Assigned: "Recipe_ID of the dinner planned that day.",
            Completed_Flag: "TRUE once the dinner has been cooked.",
            Custom_Notes: "Free-text notes for that evening."
          },
          recipes: {
            Recipe_ID: "Unique ID the weekly plan points to.",
            Title: "Recipe name shown on cards.",
            Description: "One or two sentences about the dish.",
            Ingredients_JSON: "Ingredient lines: Ingredient_ID, amount, unit, note, prep, optional.",
            Method_Steps: "Numbered step-by-step prep & cooking.",
            Image_URL: "Link to a photo of the dish.",
            Tags: "Comma-separated recipe tags (e.g. Vegetarian, Gluten-Free).",
            Favorite_Flag: "TRUE for starred recipes.",
            Category: "Optional, comma-separated meals: Breakfast, Lunch, Dinner, Side, Snack, Dessert, Other. Anything else becomes a tag.",
            Servings: "How many people the recipe feeds.",
            Prep_Minutes: "Hands-on prep time in minutes.",
            Cook_Minutes: "Cooking time in minutes.",
            Notes: "Cook’s secrets, in Markdown.",
            Heads_Up_JSON: `Things to do ahead, e.g. [{"${headsUpKeys.text}": "Soak the chickpeas overnight.", "${headsUpKeys.daysBefore}": 1}]; plain text = on the day.`,
            Date_Added: "Date the recipe was added (YYYY-MM-DD), for the Newest sort. The earliest date any device has wins."
          },
          provisions: {
            Week_Of: `First day of the grocery week (${weekdays[6]} unless changed in Profile & Settings).`,
            Item: "Ingredient or product to buy.",
            Detail: "Amount and notes, e.g. 450 g.",
            Department: "Store aisle the item is filed under.",
            Status: `${status.toBuy} or ${status.bought}. ${status.skipped}: not bought this week only. ${status.onHand}: left off the list because it’s at home (change that in [Ingredients]).`,
            Source: `Meals the item is for, “${sourceAddedByYou}” or “${sourceEveryWeek}”.`,
            Line_Key: "MealCaster’s ID for the line — leave it as is.",
            Added: "What was added by hand, for MealCaster — leave it as is."
          },
          settings: {
            Section: `What kind of setting the row is, e.g. ${returnToPlannerRow.Section}.`,
            Name: `The setting’s name, e.g. ${weekStartsOnRow.Name}.`,
            Value: `The setting’s value, e.g. ${weekdays[6]}.`
          }
        }
      }
    }
  };
  const pad$1 = (n) => String(n).padStart(2, "0");
  function toISO(d) {
    return `${d.getFullYear()}-${pad$1(d.getMonth() + 1)}-${pad$1(d.getDate())}`;
  }
  function fromISO(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(iso, days) {
    const d = fromISO(iso);
    d.setDate(d.getDate() + days);
    return toISO(d);
  }
  const DEFAULT_WEEK_START_DAY = 6;
  const fmt = (opts) => new Intl.DateTimeFormat("en-US", opts);
  const weekdayFmt = fmt({ weekday: "long" });
  const formatWeekday = (iso) => weekdayFmt.format(fromISO(iso));
  function toHeadsUp(item) {
    if (typeof item === "string") item = { [headsUpKeys.text]: item };
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const text2 = typeof item[headsUpKeys.text] === "string" ? item[headsUpKeys.text].trim() : "";
    if (!text2) return null;
    const days = Math.floor(Number(item[headsUpKeys.daysBefore]));
    return __spreadProps(__spreadValues({}, item), { text: text2, daysBefore: days > 0 ? days : 0 });
  }
  const normalizeHeadsUps = (list) => Array.isArray(list) ? list.map(toHeadsUp).filter((h) => h !== null) : [];
  function parseHeadsUps(value) {
    const text2 = String(value != null ? value : "").trim();
    if (!text2) return { headsUps: [] };
    if (!/^[[{]/.test(text2)) return { headsUps: normalizeHeadsUps([text2]) };
    try {
      const data = JSON.parse(text2);
      return { headsUps: normalizeHeadsUps(Array.isArray(data) ? data : [data]) };
    } catch (e) {
      return { headsUps: [], raw: text2 };
    }
  }
  const DEFAULT_CONFIG = Object.freeze({
    eveningTime: "19:00",
    morningTime: "08:00",
    durationMinutes: 15,
    alarmMinutes: Object.freeze([0]),
    // The planner's reminders look 7 days ahead too (headsUps.js).
    lookaheadDays: 7,
    appUrl: "https://starlabs007.github.io/mealcaster/"
  });
  const str$1 = (v) => v == null ? "" : String(v).trim();
  function parseTime(hhmm) {
    const m = str$1(hhmm).match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    return h < 24 && min < 60 ? h * 60 + min : null;
  }
  function isoInZone(instant, timeZone) {
    const p = zoneParts(instant, timeZone);
    return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
  }
  const pad = (n) => String(n).padStart(2, "0");
  function zoneParts(instant, timeZone) {
    const fmt2 = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric"
    });
    const p = {};
    for (const { type, value } of fmt2.formatToParts(instant)) if (type !== "literal") p[type] = Number(value);
    return p;
  }
  function offsetMinutes(instant, timeZone) {
    const p = zoneParts(instant, timeZone);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return Math.round((asUtc - Math.floor(instant.getTime() / 1e3) * 1e3) / 6e4);
  }
  function zonedInstant(iso, minutes, timeZone) {
    var _a, _b;
    const [y, m, d] = iso.split("-").map(Number);
    const wall = Date.UTC(y, m - 1, d) + minutes * 6e4;
    const before = offsetMinutes(new Date(wall - 864e5), timeZone);
    const after = offsetMinutes(new Date(wall + 864e5), timeZone);
    const fits = (offset) => {
      const t = new Date(wall - offset * 6e4);
      return offsetMinutes(t, timeZone) === offset ? t : null;
    };
    return (_b = (_a = fits(before)) != null ? _a : fits(after)) != null ? _b : new Date(wall - before * 6e4);
  }
  function cellDate(v, timeZone) {
    if (v instanceof Date) return Number.isNaN(v.getTime()) ? "" : isoInZone(v, timeZone);
    const m = str$1(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : "";
  }
  const isWhole = (n, min) => typeof n === "number" && Number.isInteger(n) && n >= min;
  function calendarConfig(config) {
    const problems = [];
    const pick = (name, ok) => {
      const v = config[name];
      if (v === void 0 || v === null) return DEFAULT_CONFIG[name];
      if (ok(v)) return v;
      problems.push(`${name}: ${JSON.stringify(v)} isn't valid, so ${JSON.stringify(DEFAULT_CONFIG[name])} is used.`);
      return DEFAULT_CONFIG[name];
    };
    const eveningTime = pick("eveningTime", (v) => parseTime(v) !== null);
    const morningTime = pick("morningTime", (v) => parseTime(v) !== null);
    const alarms = pick("alarmMinutes", (v) => Array.isArray(v) && new Set(v).size <= 5 && v.every((n) => isWhole(n, 0) && n <= 40320));
    return {
      config: {
        timeZone: config.timeZone,
        eveningTime,
        morningTime,
        alarmMinutes: [...new Set(alarms)].sort((a, b) => a - b),
        durationMinutes: pick("durationMinutes", (v) => isWhole(v, 1)),
        lookaheadDays: pick("lookaheadDays", (v) => isWhole(v, 0)),
        appUrl: pick("appUrl", (v) => typeof v === "string")
      },
      problems
    };
  }
  function wallTime(instant, timeZone) {
    const p = zoneParts(instant, timeZone);
    return `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}`;
  }
  const recipeLink = (id, day) => `#/recipe/${encodeURIComponent(id)}?day=${encodeURIComponent(day)}`;
  function wantedEvents({ plan, recipes, config, now }) {
    const { config: cfg } = calendarConfig(config);
    const evening = (
      /** @type {number} */
      parseTime(cfg.eveningTime)
    );
    const morning = (
      /** @type {number} */
      parseTime(cfg.morningTime)
    );
    const alarms = cfg.alarmMinutes;
    const today = isoInZone(now, cfg.timeZone);
    const lastDay = addDays(today, cfg.lookaheadDays);
    const recipeById = /* @__PURE__ */ new Map();
    for (const row of recipes) {
      const id = str$1(row.Recipe_ID);
      if (id && !recipeById.has(id)) recipeById.set(id, row);
    }
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    for (const row of plan) {
      const dinner = cellDate(row.Date_ISO, cfg.timeZone);
      const id = str$1(row.Recipe_ID_Assigned);
      if (!dinner || seen.has(dinner)) continue;
      seen.add(dinner);
      if (!id || dinner < today) continue;
      const recipe = recipeById.get(id);
      if (!recipe) continue;
      const title = str$1(recipe.Title) || id;
      parseHeadsUps(recipe.Heads_Up_JSON).headsUps.forEach((headsUp, index) => {
        const day = addDays(dinner, -headsUp.daysBefore);
        if (day < today || day > lastDay) return;
        const start = zonedInstant(day, headsUp.daysBefore > 0 ? evening : morning, cfg.timeZone);
        if (start.getTime() <= now.getTime()) return;
        out.push({
          key: `${dinner}|${id}|${index}`,
          start,
          end: new Date(start.getTime() + cfg.durationMinutes * 6e4),
          title: text.common.headsUps.calendarTitle(headsUp.text, formatWeekday(dinner), title),
          description: cfg.appUrl ? `${cfg.appUrl}${recipeLink(id, dinner)}` : "",
          alarms: [...alarms]
        });
      });
    }
    return out.sort((a, b) => a.start.getTime() - b.start.getTime() || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  }
  const sameEvent = (a, b) => {
    var _a, _b, _c;
    return ((_a = a.start) == null ? void 0 : _a.getTime()) === b.start.getTime() && ((_b = a.end) == null ? void 0 : _b.getTime()) === b.end.getTime() && a.title === b.title && a.description === b.description && ((_c = a.alarms) == null ? void 0 : _c.length) === b.alarms.length && [...a.alarms].sort((x, y) => x - y).every((n, i) => n === b.alarms[i]);
  };
  function reconcile(wanted, existing, now) {
    const want = new Map(wanted.map((e) => [e.key, e]));
    const kept = /* @__PURE__ */ new Set();
    const update = [];
    const remove = [];
    for (const event of existing) {
      const key = event.key;
      if (!key) continue;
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
  const SCHEMA = {
    // One row per ingredient; recipe lines point at Ingredient_ID. Aisle is written as its label.
    ingredients: ["Ingredient_ID", "Name", "Plural", "Aisle", "On_Hand"],
    weeklyPlan: ["Date_ISO", "Day_Of_Week", "Recipe_ID_Assigned", "Completed_Flag", "Custom_Notes"],
    // PRD columns first; Category → Notes were added so custom recipes round-trip; Heads_Up_JSON for heads-ups (#209);
    // Date_Added (YYYY-MM-DD) so every device sorts by the same "Newest" date (#270).
    recipes: [
      "Recipe_ID",
      "Title",
      "Description",
      "Ingredients_JSON",
      "Method_Steps",
      "Image_URL",
      "Tags",
      "Favorite_Flag",
      "Category",
      "Servings",
      "Prep_Minutes",
      "Cook_Minutes",
      "Notes",
      "Heads_Up_JSON",
      "Date_Added"
    ],
    // One row per ingredient per week. Line_Key ties a row back to its grocery line so edits round-trip; Added keeps
    // what was added by hand.
    provisions: ["Week_Of", "Item", "Detail", "Department", "Status", "Source", "Line_Key", "Added"],
    // One row per setting: Section groups them ("Preference", "Tag Colour"…), Name identifies the row within it.
    settings: ["Section", "Name", "Value"]
  };
  const SCHEMA_VERSION = 3;
  const UPGRADES_FROM = [2];
  const TAG_MAX = 100;
  const TONES = ["saffron", "sage", "paprika", "slate", "plum"];
  function normalizeTag(text2) {
    const clean = String(text2 != null ? text2 : "").replace(/,/g, " ").replace(/\s+/g, " ").trim();
    return [...clean].slice(0, TAG_MAX).join("").trim().toLowerCase().replace(new RegExp("(^|[\\s\\-/(&+])(\\p{L})", "gu"), (_, sep, ch) => sep + ch.toUpperCase());
  }
  const foldKey = (text2) => String(text2 != null ? text2 : "").toLowerCase().normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();
  const slugify = (text2) => foldKey(text2).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "");
  function recipeIdFor(title, taken) {
    const slug = slugify(title) || "recipe";
    let id;
    do
      id = `custom-${slug}-${Math.random().toString(36).slice(2, 6)}`;
    while (taken(id));
    return id;
  }
  function ingredientIdFor(name, taken) {
    const slug = slugify(name) || "ingredient";
    let id = slug;
    for (let n = 2; taken(id); n++) id = `${slug}-${n}`;
    return id;
  }
  const UNITS = [
    ["tsp"],
    ["tbsp"],
    ["cup", "cups"],
    ["oz"],
    ["lb"],
    ["g"],
    ["kg"],
    ["ml"],
    ["l"],
    ["clove", "cloves"],
    ["bunch", "bunches"],
    ["can", "cans"],
    ["jar", "jars"],
    ["bag", "bags"],
    ["package", "packages"],
    ["head", "heads"],
    ["stalk", "stalks"],
    ["slice", "slices"],
    ["piece", "pieces"],
    ["pinch", "pinches"],
    ["dash", "dashes"],
    ["sprig", "sprigs"],
    ["stick", "sticks"],
    ["fillet", "fillets"],
    ["handful", "handfuls"],
    ["bottle", "bottles"],
    ["ball", "balls"],
    ["leaf", "leaves"],
    ["roll", "rolls"],
    ["small"],
    ["medium"],
    ["large"]
  ];
  new Map(UNITS.map(([u, p]) => [u, p != null ? p : u]));
  const UNIT_ALIASES = new Map([
    ...UNITS.filter(([, p]) => p).map(([u, p]) => [p, u]),
    ...Object.entries({
      teaspoon: "tsp",
      teaspoons: "tsp",
      "tsp.": "tsp",
      tablespoon: "tbsp",
      tablespoons: "tbsp",
      "tbsp.": "tbsp",
      tbs: "tbsp",
      "c.": "cup",
      ounce: "oz",
      ounces: "oz",
      "oz.": "oz",
      lbs: "lb",
      "lb.": "lb",
      "lbs.": "lb",
      pound: "lb",
      pounds: "lb",
      gram: "g",
      grams: "g",
      kilogram: "kg",
      kilograms: "kg",
      milliliter: "ml",
      milliliters: "ml",
      millilitre: "ml",
      millilitres: "ml",
      liter: "l",
      liters: "l",
      litre: "l",
      litres: "l",
      tin: "can",
      tins: "can",
      pkg: "package",
      pkgs: "package",
      pack: "package",
      packs: "package",
      pc: "piece",
      pcs: "piece",
      filet: "fillet",
      filets: "fillet"
    })
  ]);
  const UNIT_HINT = {
    tsp: "teaspoon",
    tbsp: "tablespoon",
    oz: "ounce",
    lb: "pound",
    g: "gram",
    kg: "kilogram",
    ml: "millilitre",
    l: "litre",
    small: "size",
    medium: "size",
    large: "size"
  };
  UNITS.map(([unit]) => __spreadProps(__spreadValues({
    value: unit,
    label: unit
  }, UNIT_HINT[unit] && { hint: UNIT_HINT[unit] }), {
    keys: [...UNIT_ALIASES].filter(([, u]) => u === unit).map(([alias]) => alias)
  }));
  const cellText = (v) => v == null ? "" : typeof v === "boolean" ? v ? "TRUE" : "FALSE" : String(v);
  const str = (v) => cellText(v).trim();
  function isoDate(v) {
    if (typeof v === "number" && v > 0) {
      return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5).toISOString().slice(0, 10);
    }
    const text2 = str(v);
    const iso = text2.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
    const parsed = text2 ? new Date(text2) : null;
    if (!parsed || Number.isNaN(parsed.getTime())) return "";
    const pad2 = (n) => String(n).padStart(2, "0");
    return `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}-${pad2(parsed.getDate())}`;
  }
  const isBlankRow = (row) => Object.values(row).every((v) => str(v) === "");
  function isOldIngredientsJSON(value) {
    let data;
    try {
      data = JSON.parse(str(value) || "[]");
    } catch (e) {
      return false;
    }
    if (!Array.isArray(data)) return false;
    const lines = data.flatMap((g) => g && Array.isArray(g.items) ? g.items : [g]);
    return lines.some((i) => i && typeof i === "object" && !i.id && !i.recipe && (i.text || i.name || i.item));
  }
  const newRecipeIdFor = (title, taken) => recipeIdFor(str(title), (id) => taken.has(id));
  const newIngredientIdFor = (name, taken) => ingredientIdFor(str(name), (id) => taken.has(id));
  const provisionKey = (week, lineKey) => `${week}|${lineKey}`;
  const settingKey = (section, name) => `${str(section).toLowerCase()}|${str(name).toLowerCase().replace(/\s+/g, " ")}`;
  const RETURN_TO_PLANNER = returnToPlannerRow;
  const SCHEMA_VERSION_ROW = schemaVersionRow;
  const WEEK_STARTS_ON = weekStartsOnRow;
  const TAG_COLOUR_SECTION = tagColourSection;
  const WEEKDAYS = weekdays;
  const parseWeekday = (v) => {
    const t = str(v).toLowerCase();
    return t.length >= 3 ? WEEKDAYS.findIndex((d) => d.toLowerCase().startsWith(t)) : -1;
  };
  function settingsFromRows(rows) {
    const tagColors = {};
    let returnToPlanner = true;
    let weekStartDay = DEFAULT_WEEK_START_DAY;
    let schemaVersion = 0;
    const weekKey = settingKey(WEEK_STARTS_ON.Section, WEEK_STARTS_ON.Name);
    const returnKey = settingKey(RETURN_TO_PLANNER.Section, RETURN_TO_PLANNER.Name);
    for (const row of rows) {
      const section = str(row.Section).toLowerCase();
      if (section === weekStartsOnRow.Section.toLowerCase()) {
        const value = str(row.Value).toLowerCase();
        if (settingKey(row.Section, row.Name) === returnKey && /^(true|false|yes|no|y|n|1|0|on|off)$/.test(value)) {
          returnToPlanner = /^(true|yes|y|1|on)$/.test(value);
        }
        if (settingKey(row.Section, row.Name) === weekKey && parseWeekday(row.Value) >= 0) weekStartDay = parseWeekday(row.Value);
        continue;
      }
      if (section === schemaVersionRow.Section.toLowerCase()) {
        if (settingKey(row.Section, row.Name) === settingKey(SCHEMA_VERSION_ROW.Section, SCHEMA_VERSION_ROW.Name)) {
          const n = Number.parseInt(str(row.Value), 10);
          if (n > 0) schemaVersion = n;
        }
        continue;
      }
      if (section === TAG_COLOUR_SECTION.toLowerCase()) {
        const tag = normalizeTag(str(row.Name));
        const tone = str(row.Value).toLowerCase();
        if (tag && TONES.includes(tone) && !Object.hasOwn(tagColors, tag)) tagColors[tag] = tone;
      }
    }
    return { tagColors, returnToPlanner, weekStartDay, schemaVersion };
  }
  const COLUMN_INFO = {
    ingredients: {
      Ingredient_ID: { note: text.sheets.columns.notes.ingredients.Ingredient_ID, required: true, aliases: ["id", "ingredient id", "key", "slug"] },
      Name: { note: text.sheets.columns.notes.ingredients.Name, required: true, aliases: ["ingredient", "ingredient name", "item", "singular"] },
      Plural: { note: text.sheets.columns.notes.ingredients.Plural, aliases: ["plural name", "plural form", "plurals"] },
      Aisle: { note: text.sheets.columns.notes.ingredients.Aisle, aliases: ["department", "section", "dept", "store aisle"] },
      On_Hand: { note: text.sheets.columns.notes.ingredients.On_Hand, aliases: ["at home", "in stock", "stock", "have", "on hand", "have it"] }
    },
    weeklyPlan: {
      Date_ISO: { note: text.sheets.columns.notes.weeklyPlan.Date_ISO, required: true, aliases: ["date", "dinner date", "planned date", "day date"] },
      Day_Of_Week: { note: text.sheets.columns.notes.weeklyPlan.Day_Of_Week, aliases: ["day", "weekday", "day name"] },
      Recipe_ID_Assigned: { note: text.sheets.columns.notes.weeklyPlan.Recipe_ID_Assigned, required: true, aliases: ["recipe id", "recipe", "dinner", "meal", "meal id", "recipe assigned"] },
      Completed_Flag: { note: text.sheets.columns.notes.weeklyPlan.Completed_Flag, aliases: ["completed", "done", "cooked", "complete"] },
      Custom_Notes: { note: text.sheets.columns.notes.weeklyPlan.Custom_Notes, aliases: ["notes", "note", "comments"] }
    },
    recipes: {
      Recipe_ID: { note: text.sheets.columns.notes.recipes.Recipe_ID, required: true, aliases: ["id", "recipe id", "slug", "key"] },
      Title: { note: text.sheets.columns.notes.recipes.Title, required: true, aliases: ["name", "recipe name", "recipe title", "dish"] },
      Description: { note: text.sheets.columns.notes.recipes.Description, aliases: ["summary", "about", "blurb", "intro"] },
      Ingredients_JSON: { note: text.sheets.columns.notes.recipes.Ingredients_JSON, required: true, aliases: ["ingredients", "ingredient list", "ingredients list"] },
      Method_Steps: { note: text.sheets.columns.notes.recipes.Method_Steps, required: true, aliases: ["steps", "instructions", "method", "directions", "preparation", "preparation steps", "instructions arr"] },
      Image_URL: { note: text.sheets.columns.notes.recipes.Image_URL, aliases: ["image", "photo", "picture", "img", "photo url"] },
      Tags: { note: text.sheets.columns.notes.recipes.Tags, aliases: ["tags csv", "labels", "dietary labels", "flags", "diet"] },
      Favorite_Flag: { note: text.sheets.columns.notes.recipes.Favorite_Flag, aliases: ["favorite", "favourite", "starred", "fav", "favourite flag"] },
      Category: { note: text.sheets.columns.notes.recipes.Category, aliases: ["course", "type", "course type", "meal type"] },
      Servings: { note: text.sheets.columns.notes.recipes.Servings, aliases: ["serves", "yield", "portions"] },
      Prep_Minutes: { note: text.sheets.columns.notes.recipes.Prep_Minutes, aliases: ["prep", "prep time", "prep mins"] },
      Cook_Minutes: { note: text.sheets.columns.notes.recipes.Cook_Minutes, aliases: ["cook", "cook time", "cooking time", "cook mins"] },
      Notes: { note: text.sheets.columns.notes.recipes.Notes, aliases: ["recipe notes", "tips", "comments"] },
      Heads_Up_JSON: { note: text.sheets.columns.notes.recipes.Heads_Up_JSON, aliases: ["heads up", "heads-ups", "prep ahead", "make ahead", "reminder", "reminders"] },
      Date_Added: { note: text.sheets.columns.notes.recipes.Date_Added, aliases: ["added", "date added", "added on", "created", "date created", "created on"] }
    },
    provisions: {
      Week_Of: { note: text.sheets.columns.notes.provisions.Week_Of, required: true, aliases: ["week", "week start", "week starting"] },
      Item: { note: text.sheets.columns.notes.provisions.Item, required: true, aliases: ["ingredient", "name", "product", "item name"] },
      Detail: { note: text.sheets.columns.notes.provisions.Detail, aliases: ["qty", "quantity", "amount", "details"] },
      Department: { note: text.sheets.columns.notes.provisions.Department, aliases: ["aisle", "section", "dept"] },
      Status: { note: text.sheets.columns.notes.provisions.Status, aliases: ["state", "bought", "checked"] },
      Source: { note: text.sheets.columns.notes.provisions.Source, aliases: ["recipe", "for", "from"] },
      Line_Key: { note: text.sheets.columns.notes.provisions.Line_Key, required: true, aliases: ["key", "line id", "id"] },
      Added: { note: text.sheets.columns.notes.provisions.Added, aliases: ["added by hand"] }
    },
    settings: {
      Section: { note: text.sheets.columns.notes.settings.Section, required: true, aliases: ["group", "type", "category", "kind"] },
      Name: { note: text.sheets.columns.notes.settings.Name, required: true, aliases: ["key", "setting", "item"] },
      Value: { note: text.sheets.columns.notes.settings.Value, required: true, aliases: ["setting value", "val"] }
    }
  };
  const SUGGEST_AT = 0.6;
  const words = (s) => s.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const compact = (s) => words(s).join("");
  const sameHeader = (a, b) => compact(a) !== "" && compact(a) === compact(b);
  function levenshtein(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(prev[j] + 1, next[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = next;
    }
    return prev[b.length];
  }
  function likeness(a, b) {
    const ca = compact(a);
    const cb = compact(b);
    if (!ca || !cb) return 0;
    if (ca === cb) return 1;
    const edit = 1 - levenshtein(ca, cb) / Math.max(ca.length, cb.length);
    const [short, long] = ca.length < cb.length ? [ca, cb] : [cb, ca];
    const contains = short.length >= 4 && short.length / long.length >= 0.5 && long.includes(short) ? 0.85 : 0;
    const wa = new Set(words(a));
    const wb = words(b);
    const shared = wb.filter((w) => wa.has(w)).length;
    const overlap = shared ? 0.9 * shared / Math.max(wa.size, wb.length) : 0;
    return Math.max(edit, contains, overlap);
  }
  const score = (header, column, aliases) => Math.max(likeness(header, column), ...aliases.map((alias) => 0.97 * likeness(header, alias)));
  function suggestMapping(tab, headers, { autoAppendOptional }) {
    const info = COLUMN_INFO[tab];
    const pairs = [];
    for (const column of SCHEMA[tab]) {
      headers.forEach((header, index) => {
        if (!header) return;
        const s = sameHeader(header, column) ? 2 : score(header, column, info[column].aliases);
        if (s >= SUGGEST_AT) pairs.push({ column, index, s });
      });
    }
    pairs.sort((a, b) => b.s - a.s);
    const result = Object.fromEntries(
      SCHEMA[tab].map((column) => [
        column,
        { index: null, match: null, score: 0, action: null }
      ])
    );
    const used = /* @__PURE__ */ new Set();
    for (const { column, index, s } of pairs) {
      if (result[column].index !== null || used.has(index)) continue;
      used.add(index);
      result[column] = { index, match: s === 2 ? "exact" : "suggested", score: Math.min(s, 1), action: null };
    }
    return result;
  }
  function statusOf(r) {
    if (r.index !== null) return r.match === "exact" ? "bound" : r.match === "suggested" ? "suggested" : "mapped";
    return r.action === "append" ? "append" : r.action === "ignore" ? "ignored" : "missing";
  }
  function resolveColumns(tab, headers, { saved, autoAppendOptional, hasData }) {
    const names = headers.map((h) => cellText(h).trim());
    const index = {};
    const used = /* @__PURE__ */ new Set();
    const take = (col, i) => {
      index[col] = i;
      used.add(i);
    };
    for (const col of SCHEMA[tab]) {
      const savedName = saved == null ? void 0 : saved.map[col];
      const i = savedName ? names.indexOf(savedName) : -1;
      if (i >= 0 && !used.has(i)) take(col, i);
    }
    for (const col of SCHEMA[tab]) {
      if (col in index) continue;
      const i = names.findIndex((h, j) => !used.has(j) && sameHeader(h, col));
      if (i >= 0) take(col, i);
    }
    const unmapped = names.map((h, j) => used.has(j) ? "" : h);
    const suggestions = suggestMapping(tab, unmapped, { autoAppendOptional: false });
    const append = [];
    const conflicts = [];
    for (const col of SCHEMA[tab]) {
      if (col in index) continue;
      const required = Boolean(COLUMN_INFO[tab][col].required);
      if (!required && (saved == null ? void 0 : saved.ignore.includes(col))) continue;
      const decided = saved == null ? void 0 : saved.append.includes(col);
      const renamed = statusOf(suggestions[col]) === "suggested";
      if (decided || !renamed && !required && autoAppendOptional) append.push(col);
      else conflicts.push(col);
    }
    let next = names.length;
    for (const col of append) index[col] = next++;
    return { index, columns: SCHEMA[tab].filter((c) => c in index), append, conflicts };
  }
  function rowKey(tab, row) {
    if (tab === "ingredients") return cellText(row.Ingredient_ID).trim();
    if (tab === "recipes") return cellText(row.Recipe_ID).trim();
    if (tab === "weeklyPlan") return isoDate(row.Date_ISO);
    if (tab === "settings") return cellText(row.Section).trim() && cellText(row.Name).trim() ? settingKey(row.Section, row.Name) : "";
    const week = isoDate(row.Week_Of);
    const line = cellText(row.Line_Key).trim();
    return week && line ? provisionKey(week, line) : "";
  }
  const ID_COLUMN = { recipes: "Recipe_ID", ingredients: "Ingredient_ID" };
  function readTable(tab, values, plan) {
    const rows = /* @__PURE__ */ new Map();
    const keyFixes = [];
    const idColumn = ID_COLUMN[tab];
    const taken = new Set(
      idColumn ? values.slice(1).map((cells) => cellText(cells[plan.index[idColumn]]).trim()).filter(Boolean) : []
    );
    values.slice(1).forEach((cells, i) => {
      const row = Object.fromEntries(plan.columns.map((c) => {
        var _a;
        return [c, (_a = cells[plan.index[c]]) != null ? _a : ""];
      }));
      if (isBlankRow(row)) return;
      let key = rowKey(tab, row);
      if (!key && tab === "recipes" && cellText(row.Title).trim()) {
        row.Recipe_ID = newRecipeIdFor(row.Title, taken);
        taken.add(row.Recipe_ID);
        key = row.Recipe_ID;
        keyFixes.push({ index: i + 1, row, key: "Recipe_ID" });
      } else if (!key && tab === "ingredients" && cellText(row.Name).trim()) {
        row.Ingredient_ID = newIngredientIdFor(row.Name, taken);
        taken.add(row.Ingredient_ID);
        key = row.Ingredient_ID;
        keyFixes.push({ index: i + 1, row, key: "Ingredient_ID" });
      } else if (!key && tab === "provisions" && isoDate(row.Week_Of) && cellText(row.Item).trim()) {
        row.Line_Key = `custom:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        key = rowKey(tab, row);
        keyFixes.push({ index: i + 1, row, key: "Line_Key" });
      }
      if (key && !rows.has(key)) rows.set(key, { index: i + 1, row });
    });
    return { rows, keyFixes };
  }
  const NEEDED_COLUMNS = Object.freeze({
    weeklyPlan: Object.freeze(["Date_ISO", "Recipe_ID_Assigned"]),
    recipes: Object.freeze(["Recipe_ID", "Title", "Heads_Up_JSON"]),
    settings: Object.freeze(["Section", "Name", "Value"])
  });
  const withDates = (values, timeZone) => values.map((cells) => cells.map((v) => v instanceof Date && !Number.isNaN(v.getTime()) ? isoInZone(v, timeZone) : v));
  function readTab(tab, values, columns = {}) {
    var _a;
    const headers = (
      /** @type {string[]} */
      ((_a = values[0]) != null ? _a : []).map(cellText)
    );
    const saved = { map: columns, ignore: [], append: [] };
    const plan = resolveColumns(tab, headers, { saved, autoAppendOptional: true, hasData: true });
    const missing = NEEDED_COLUMNS[tab].filter((col) => !(col in plan.index) || plan.index[col] >= headers.length);
    if (missing.length) return { rows: [], missing };
    const rows = [...readTable(tab, values, plan).rows].map(
      ([key, { row }]) => (
        // A plan row's key is its date read the way sync reads it ("Dec 18, 2026" too): the rules use that.
        tab === "weeklyPlan" ? __spreadProps(__spreadValues({}, row), { Date_ISO: key }) : row
      )
    );
    return { rows, missing };
  }
  function unreadableVersion(settingsRows, recipeRows) {
    const version = settingsFromRows(settingsRows).schemaVersion;
    if (!version) return recipeRows.some((row) => isOldIngredientsJSON(row.Ingredients_JSON)) ? 0 : null;
    return version === SCHEMA_VERSION || UPGRADES_FROM.includes(version) ? null : version;
  }
  function eventsFromSheet({ values, columns = {}, config, now }) {
    var _a, _b;
    const rows = {};
    for (
      const tab of
      /** @type {CalendarTab[]} */
      ["weeklyPlan", "recipes", "settings"]
    ) {
      const tabValues = values[tab];
      if (!tabValues) {
        if (tab === "settings") continue;
        return { status: "missingTab", tab };
      }
      const read = readTab(tab, withDates(tabValues, config.timeZone), columns[tab]);
      if (read.missing.length) return { status: "columns", tab, columns: read.missing };
      rows[tab] = read.rows;
    }
    const recipes = (_a = rows.recipes) != null ? _a : [];
    if (rows.settings) {
      const sheetVersion = unreadableVersion(rows.settings, recipes);
      if (sheetVersion !== null) return { status: "version", sheetVersion };
    }
    return { status: "ok", events: wantedEvents({ plan: (_b = rows.weeklyPlan) != null ? _b : [], recipes, config, now }) };
  }
  function problemText(result, tabNames) {
    var _a;
    const tab = `"${(_a = tabNames[result.tab]) != null ? _a : result.tab}"`;
    if (result.status === "missingTab") {
      return `The sheet has no ${tab} tab. Set tabs.${result.tab} in Config.js to the tab's name, as in the app.`;
    }
    if (result.status === "columns") {
      const list = result.columns.join(", ");
      return `The ${tab} tab has no ${list} ${result.columns.length === 1 ? "column" : "columns"}. If you renamed ${result.columns.length === 1 ? "it" : "them"}, add the header to columns.${result.tab} in Config.js, for example { ${result.columns[0]}: 'Your header' }.`;
    }
    const known = [SCHEMA_VERSION, ...UPGRADES_FROM].join(" or ");
    const why = result.sheetVersion ? `The sheet is on version ${result.sheetVersion}, and this script reads version ${known}.` : `The sheet has no version and its recipes are in an old layout; this script reads version ${known}.`;
    return `${why} Update Code.js from the MealCaster repo (apps-script/README.md), or sync the sheet with the app first. Nothing in the calendar was changed.`;
  }
  exports.SCHEMA_VERSION = SCHEMA_VERSION;
  exports.UPGRADES_FROM = UPGRADES_FROM;
  exports.calendarConfig = calendarConfig;
  exports.eventsFromSheet = eventsFromSheet;
  exports.problemText = problemText;
  exports.reconcile = reconcile;
  exports.wallTime = wallTime;
  return exports;
}({});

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
