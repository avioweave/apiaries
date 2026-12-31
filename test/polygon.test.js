import test from 'node:test';
import assert from 'node:assert/strict';
import { planApiaryInPolygon, generateApiary, renderApiarySvg } from '../src/apiary.js';
import { createSiteOverlay } from '../src/assets.js';
import * as THREE from 'three';

const L = [[0, 0], [4, 0], [4, 1.5], [2, 1.5], [2, 4], [0, 4]];

test('concave polygon accepts only whole box footprints plus setback, in stable row order', () => {
  const options = { polygon: L, columnSpacing: 1, rowSpacing: 1, setback: 0.2 };
  const a = planApiaryInPolygon(options), b = planApiaryInPolygon(options);
  assert.deepEqual(a, b);
  assert.equal(a.unit, 'm');
  assert.equal(a.hives.length, 10);
  assert.deepEqual(a.site.polygon, L);
  assert.deepEqual(a.bounds, { width: 4, depth: 4 });
  assert.ok(a.hives.every(h => h.width === 0.51 && h.depth === 0.42));
  assert.ok(a.hives.filter(h => h.y > 1).every(h => h.x + h.width / 2 + 0.2 <= 2));
  assert.deepEqual(a.hives.map(h => h.id), [...a.hives.map(h => h.id)].sort((a, b) => {
    const [ar, ac] = a.split('-').slice(1).map(Number), [br, bc] = b.split('-').slice(1).map(Number);
    return ar - br || ac - bc;
  }));
});

test('notch crossing a hive interior is rejected even when all four corners lie within the site', () => {
  const notch = [[0, 0], [3, 0], [3, 3], [1.5, 3], [1.5, 1.5], [1.4, 1.5], [1.4, 3], [0, 3]];
  const plan = planApiaryInPolygon({ polygon: notch, columnSpacing: 1.2, rowSpacing: 1, setback: 0 });
  assert.ok(plan.hives.every(h => !(h.x > 1 && h.x < 1.8 && h.y > 1.5)));
});

test('east-facing footprints rotate dimensions and stay inside narrow polygons', () => {
  const polygon = [[0, 0], [0.65, 0], [0.65, 1.2], [0, 1.2]];
  const p = planApiaryInPolygon({ polygon, facing: 'east', columnSpacing: 0.5, rowSpacing: 0.8, setback: 0.05 });
  assert.equal(p.hives.length, 1);
  assert.deepEqual([p.hives[0].width, p.hives[0].depth], [0.42, 0.51]);
  assert.equal(p.hives[0].entrance.x, Math.round((p.hives[0].x + 0.21) * 1000) / 1000);
});

test('SVG export includes polygon boundary and supports translated metre coordinates', () => {
  const polygon = L.map(([x, y]) => [x - 5, y + 2]);
  const plan = planApiaryInPolygon({ polygon, columnSpacing: 1, rowSpacing: 1, setback: 0.2 });
  const svg = renderApiarySvg(plan);
  assert.match(svg, /class="site-boundary"/);
  assert.match(svg, /points="40,40 520,40/);
  assert.equal((svg.match(/class="hive"/g) ?? []).length, plan.hives.length);
});

test('site overlay triangulates concave polygon on XZ ground with highlighted outline', () => {
  const plan = planApiaryInPolygon({ polygon: L });
  const overlay = createSiteOverlay(plan);
  assert.ok(overlay instanceof THREE.Group);
  assert.ok(overlay.getObjectByName('site-fill').isMesh);
  assert.ok(overlay.getObjectByName('site-outline').isLineLoop);
  const b = new THREE.Box3().setFromObject(overlay);
  assert.ok(Math.abs(b.max.x - 4) < 1e-6 && Math.abs(b.max.z - 4) < 1e-6);
  assert.ok(b.min.y >= 0 && b.max.y < 0.03);
  assert.equal(overlay.getObjectByName('site-fill').material.transparent, true);
  assert.throws(() => createSiteOverlay(generateApiary()), TypeError);
});

test('finite simple nonzero polygon and spacing/setback validation rejects invalid site', () => {
  for (const polygon of [
    [[0, 0], [1, 1], [0, 1], [1, 0]], // bow tie
    [[0, 0], [1, 0], [1, 0], [0, 1]], // duplicate edge
    [[0, 0], [1, 0], [2, 0]], // zero area
    [[0, 0], [Infinity, 0], [0, 1]],
    [[0, 0], [1, 0]],
  ]) assert.throws(() => planApiaryInPolygon({ polygon }), RangeError);
  for (const options of [{ setback: -1 }, { setback: Infinity }, { columnSpacing: 0.2 }, { rowSpacing: NaN }, { facing: 'toString' }])
    assert.throws(() => planApiaryInPolygon({ polygon: L, ...options }), RangeError);
  assert.deepEqual(generateApiary({ rows: 1, columns: 1 }).hives[0].entrance, { x: 0.255, y: 0.42 });
});
