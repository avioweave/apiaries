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
    ['demo/presentation.js', 'docs/presentation.js'],
    ['icon.svg', 'docs/icon.svg'],
  ]) assert.deepEqual(read(mirrored), read(source), `${mirrored} differs from ${source}`);
  const html = read('docs/index.html').toString();
  for (const path of ['./app.js', './apiary.js', './icon.svg']) assert.ok(html.includes(path) || read('docs/app.js').toString().includes(path));
});

test('Pages mirrors procedural maps and stages the additional smoker beside the 3D hive', () => {
  assert.deepEqual(read('src/textures.js'), read('docs/textures.js'));
  const source = read('demo/app.js').toString();
  assert.ok(source.includes('createSmoker('));
  assert.ok(source.includes('smoker.position.set('));
  assert.ok(read('docs/index.html').toString().includes('Bee smoker'));
  assert.deepEqual(read('demo/app.js'), read('docs/app.js'));
});

test('Pages demo exposes polygon editor and renders selected site overlay', () => {
  const html = read('docs/index.html').toString();
  for (const token of ['name="shape"', 'name="polygon"', 'name="setback"']) assert.ok(html.includes(token), token);
  const app = read('demo/app.js').toString();
  for (const token of ['planApiaryInPolygon(', 'createSiteOverlay(', 'JSON.parse(fields.polygon)']) assert.ok(app.includes(token), token);
  assert.deepEqual(read('demo/app.js'), read('docs/app.js'));
});

test('polygon demo offers an equipment envelope and front access clearance', () => {
  const html = read('docs/index.html').toString();
  assert.match(html, /name="footprint"[^>]*>[\s\S]*value="equipment" selected/);
  assert.match(html, /name="frontAccess"/);
  const app = read('demo/app.js').toString();
  assert.match(app, /footprint: type === 'topbar' \? 'topbar' : fields\.footprint/);
  assert.match(app, /frontAccess: Number\(fields\.frontAccess\)/);
  assert.match(app, /current\.site && !singleView/);
});

test('Pages demo exposes inspection as a distinct scene that invokes the public hive builder', () => {
  const html = read('docs/index.html').toString();
  assert.match(html, /value="inspection">Open super/);
  const app = read('demo/app.js').toString();
  assert.match(app, /inspection: fields\.mode === 'inspection'/);
  assert.match(app, /type === 'topbar' \? createTopBarHive\(options\) : createHive\(options\)/);
  assert.match(read('docs/index.html').toString(), /src="\.\/app\.js\?v=topbar-1"/, 'new presentation code must avoid a stale cached module');
  assert.deepEqual(read('demo/app.js'), read('docs/app.js'));
});

test('Pages offers top-bar scene and model controls with mirrored runtime and cache revision', () => {
  const html = read('docs/index.html').toString();
  assert.match(html, /value="topbar">Top-bar hive/);
  assert.match(html, /name="hiveType"/);
  assert.match(html, /value="topbar">Top-bar roof/);
  const app = read('demo/app.js').toString();
  assert.match(app, /createTopBarHive\(/);
  assert.match(app, /fields\.hiveType/);
  assert.match(app, /form\.elements\.hiveType\.disabled = fields\.mode === 'inspection' \|\| fields\.mode === 'topbar'/);
  assert.match(app, /form\.elements\.color\.disabled = form\.elements\.roof\.disabled = type === 'topbar'/);
  assert.match(app, /form\.elements\.footprint\.value = type === 'topbar' \? 'topbar'/);
  assert.deepEqual(read('demo/app.js'), read('docs/app.js'));
  assert.deepEqual(read('src/assets.js'), read('docs/assets.js'));
  assert.deepEqual(read('src/apiary.js'), read('docs/apiary.js'));
});

test('Pages mirrors season module and month control affects 3D builders', () => {
  assert.deepEqual(read('src/season.js'), read('docs/season.js'));
  assert.equal(JSON.parse(read('package.json')).exports['./season'], './src/season.js');
  assert.ok(read('docs/index.html').toString().includes('name="month"'));
  const app = read('demo/app.js').toString();
  assert.ok(app.includes('month: Number(fields.month)'));
  assert.deepEqual(read('demo/app.js'), read('docs/app.js'));
});

test('review camera and scene mode can be reproduced with URL parameters', () => {
  const app = read('demo/app.js').toString();
  assert.ok(app.includes('new URLSearchParams(location.search)'));
  assert.ok(app.includes("params.get('mode')"));
  assert.ok(app.includes("params.get('camera')"));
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
