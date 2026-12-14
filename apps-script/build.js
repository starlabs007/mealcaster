// Builds apps-script/Code.js: the app's heads-up calendar rules (src/entry.js and the modules it imports) bundled
// as the global `MealCasterCalendar`, followed by the Apps Script functions in src/shell.js.
//
//   npm run build:apps-script            write Code.js
//   node apps-script/build.js --check    fail if Code.js isn't what the sources build (tests/appsScript.test.js)
//
// Apps Script has no modules: every file shares one global scope and the editor's Run menu lists only top-level
// function declarations, so the shell stays plain script after the bundle rather than inside it.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
export const OUTPUT = here('./Code.js');

const HEADER = `/**
 * @OnlyCurrentDoc
 */
// MealCaster heads-up calendar (apps-script/README.md). BUILT FILE: don't edit it, it is replaced on every update.
// Your settings are in Config.js. Source: apps-script/src/ and src/lib/ in the MealCaster repo
// (npm run build:apps-script).
`;

// Invisible and bidirectional characters (format, separator, private-use, control and unusual space characters, as in
// tests/hiddenText.test.js). Sources may only hold them as escapes ('\u2068'), but esbuild writes the raw mark back,
// which GitHub flags as hidden text. So in the bundle they sit in string and regex literals, where an escape (one per
// UTF-16 unit) means the same.
const HIDDEN = /[\p{Cf}\p{Zl}\p{Zp}\p{Co}\p{Zs}\p{Cc}]/gu;
const KEEP = new Set([' ', '\t', '\n', '\r']);

/** @param {string} code */
export const escapeHidden = (code) =>
  code.replace(HIDDEN, (ch) =>
    KEEP.has(ch) ? ch : [...Array(ch.length).keys()].map((i) => `\\u${ch.charCodeAt(i).toString(16).padStart(4, '0')}`).join(''),
  );

/** The text of Code.js. */
export async function buildCode() {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    // Builds of the app replace import.meta.env; nothing the bundle imports should read it, but keep it defined.
    mode: 'production',
    build: {
      write: false,
      // Apps Script's V8 runtime: keep the syntax plain (no ?? or ?.).
      target: 'es2017',
      minify: false,
      lib: { entry: here('./src/entry.js'), formats: ['iife'], name: 'MealCasterCalendar' },
      rollupOptions: { output: { generatedCode: { constBindings: true } } },
    },
  });
  const output = Array.isArray(result) ? result[0] : result;
  const bundle = escapeHidden(/** @type {import('rollup').RollupOutput} */ (output).output[0].code);
  const shell = await readFile(here('./src/shell.js'), 'utf8');
  return `${HEADER}\n${bundle.trim()}\n\n${shell.trim()}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = await buildCode();
  if (process.argv.includes('--check')) {
    const current = await readFile(OUTPUT, 'utf8').catch(() => '');
    if (current !== code) {
      console.error('apps-script/Code.js is out of date: run npm run build:apps-script');
      process.exit(1);
    }
  } else {
    await writeFile(OUTPUT, code);
    console.log(`Wrote apps-script/Code.js (${Math.round(code.length / 1024)} kB)`);
  }
}
