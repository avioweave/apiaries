import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFileSync(resolve(root, name));

test('Pages includes exact source modules and favicon at the paths used by the demo', () => {
  for (const [source, mirrored] of [
    ['src/apiary.js', 'docs/apiary.js'],
    ['demo/app.js', 'docs/app.js'],
    ['icon.svg', 'docs/icon.svg'],
  ]) assert.deepEqual(read(mirrored), read(source), `${mirrored} differs from ${source}`);
  const html = read('docs/index.html').toString();
  for (const path of ['./app.js', './apiary.js', './icon.svg']) assert.ok(html.includes(path) || read('docs/app.js').toString().includes(path));
});
