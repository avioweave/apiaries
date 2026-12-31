import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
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

test('Pages mirrors 3D assets and pinned MIT Three.js runtime across the publication boundary', () => {
  assert.deepEqual(read('src/assets.js'), read('docs/assets.js'));
  assert.deepEqual(read('node_modules/three/build/three.module.min.js'), read('docs/vendor/three.module.min.js'));
  assert.deepEqual(read('node_modules/three/examples/jsm/controls/OrbitControls.js'), read('docs/vendor/addons/OrbitControls.js'));
  assert.deepEqual(read('node_modules/three/LICENSE'), read('docs/vendor/three-LICENSE'));
  const html = read('docs/index.html').toString();
  for (const part of ['type="importmap"', './vendor/three.module.min.js', './vendor/addons/', 'id="scene"', 'id="view"', 'id="preview"']) assert.ok(html.includes(part), part);
  const app = read('docs/app.js').toString();
  for (const part of ['createApiary', "three/addons/OrbitControls.js", 'shadowMap.enabled', 'setFromObject', 'data-export']) assert.ok(app.includes(part), part);
});
