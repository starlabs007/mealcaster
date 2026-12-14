// No invisible or bidirectional characters in the repo's text files. GitHub flags them as "hidden or bidirectional
// Unicode text" because they can make code read differently from how it runs. Where the app needs one (the isolate
// marks around toast titles in toastText.js), write it as an escape: '\u2068'.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const BINARY = /\.(png|jpe?g|gif|webp|ico|mp4|webm|mov|xlsx|zip|pdf|woff2?)$/i;

// Format characters (bidi controls, zero-width, BOM…), line/paragraph separators, control characters other than tab,
// line feed and carriage return, private-use characters, and every space but the plain one.
const HIDDEN = /[\p{Cf}\p{Zl}\p{Zp}\p{Co}\p{Zs}\p{Cc}]/u;
const ALLOWED = new Set([' ', '\t', '\n', '\r']);

// Tracked files and new ones not yet added (but not ignored ones), so a local run catches a new file before CI.
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter((path) => path && !BINARY.test(path));

describe('hidden text', () => {
  it('finds the repo’s text files', () => {
    assert.ok(files.includes('src/lib/toastText.js'));
    assert.ok(files.includes('apps-script/Code.js'));
  });

  it('has no invisible or bidirectional characters in any of them', () => {
    const found = [];
    for (const path of files) {
      let text;
      try {
        text = readFileSync(new URL(path, root), 'utf8');
      } catch {
        continue; // deleted in the working tree but not yet in git
      }
      text.split('\n').forEach((line, i) => {
        for (const ch of line) {
          if (HIDDEN.test(ch) && !ALLOWED.has(ch)) {
            found.push(`${path}:${i + 1} U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
          }
        }
      });
    }
    assert.deepEqual(found, [], 'write these as escapes (\\uXXXX) or remove them');
  });
});
