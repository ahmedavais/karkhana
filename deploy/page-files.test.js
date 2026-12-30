import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { folderWith } from '../test-support/folder.js';
import { addPageFiles } from './page-files.js';

test('the files the other release lacks are added to it, and named by their address', (context) => {
  const next = folderWith(context, { '_astro/shared.js': 'same', '_astro/toy.new.js': 'new', '_astro/fonts/inter.woff2': 'font' });
  const live = folderWith(context, { 'index.html': 'live page', '_astro/shared.js': 'same', '_astro/toy.old.js': 'old' });

  assert.deepEqual(addPageFiles(next, live), ['/_astro/fonts/inter.woff2', '/_astro/toy.new.js']);
  assert.equal(readFileSync(join(live, '_astro/toy.new.js'), 'utf8'), 'new');
  assert.equal(readFileSync(join(live, '_astro/fonts/inter.woff2'), 'utf8'), 'font');
  assert.equal(readFileSync(join(live, '_astro/toy.old.js'), 'utf8'), 'old');
});

test('pages and other files are never carried over', (context) => {
  const next = folderWith(context, { 'index.html': 'new page', 'about.html': 'added page', '_redirects': '/a /b 301', '_astro/a.js': 'a' });
  const live = folderWith(context, { 'index.html': 'live page' });

  addPageFiles(next, live);

  assert.equal(readFileSync(join(live, 'index.html'), 'utf8'), 'live page');
  assert.equal(existsSync(join(live, 'about.html')), false);
  assert.equal(existsSync(join(live, '_redirects')), false);
});

test("a file both releases have keeps the receiving release's own copy", (context) => {
  const next = folderWith(context, { '_astro/a.js': 'next' });
  const live = folderWith(context, { '_astro/a.js': 'live' });

  assert.deepEqual(addPageFiles(next, live), []);
  assert.equal(readFileSync(join(live, '_astro/a.js'), 'utf8'), 'live');
});

test('a site with no such files adds nothing', (context) => {
  assert.deepEqual(addPageFiles(folderWith(context, { 'index.html': 'page' }), folderWith(context, {})), []);
});
