import test from 'node:test';
import assert from 'node:assert/strict';
import { planApiaryInPolygon, generateApiary, renderApiarySvg } from '../src/apiary.js';
import { createSiteOverlay, createApiary } from '../src/assets.js';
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

test('equipment envelope excludes roof, landing and requested front access from a concave site', () => {
  const polygon = [[0, 0], [2, 0], [2, 1.2], [1, 1.2], [1, 0.42], [0, 0.42]];
  const box = planApiaryInPolygon({ polygon, columnSpacing: 1.2 });
  assert.ok(box.hives.some(h => h.x < 1), 'legacy box footprint admits the left shelf');
  const plan = planApiaryInPolygon({ polygon, columnSpacing: 1.2, footprint: 'equipment', frontAccess: 0.2 });
  assert.ok(plan.hives.length > 0, 'right-hand area is a positive placement control');
  assert.ok(plan.hives.every(h => h.x > 1), 'the overhang and landing cannot project beyond the left shelf');
  assert.equal(plan.site.footprint, 'equipment');
  assert.equal(plan.site.frontAccess, 0.2);
  for (const h of plan.hives) {
    assert.ok(h.clearance.minX >= 1 && h.clearance.maxX <= 2);
    assert.ok(h.clearance.minY >= 0 && h.clearance.maxY <= 1.2);
    assert.ok(h.clearance.maxY - h.y >= 0.535, 'landing projects 0.335 m plus access 0.2 m');
  }
  assert.match(renderApiarySvg(plan), /class="equipment-envelope"/);
  assert.ok(createSiteOverlay(plan).getObjectByName('equipment-envelope').isLineLoop);
});

test('all headings keep the actual roof and landing geometry inside exported clearance rectangles', () => {
  const polygon = [[0, 0], [5, 0], [5, 5], [0, 5]];
  for (const facing of ['north', 'east', 'south', 'west']) {
    const plan = planApiaryInPolygon({ polygon, facing, footprint: 'equipment', frontAccess: 0.3, setback: 0.2 });
    const group = createApiary(plan); group.updateMatrixWorld(true);
    assert.ok(plan.hives.length > 0, facing);
    for (let i = 0; i < plan.hives.length; i++) {
      const c = plan.hives[i].clearance;
      for (const name of ['roof', 'landing-board']) {
        const b = new THREE.Box3().setFromObject(group.children[i].getObjectByName(name));
        assert.ok(b.min.x >= c.minX - 1e-6 && b.max.x <= c.maxX + 1e-6 &&
          b.min.z >= c.minY - 1e-6 && b.max.z <= c.maxY + 1e-6, `${facing} ${name} outside envelope`);
      }
    }
  }
});

test('top-bar site footprint contains closed and removed roof plus landing and front access at every heading', () => {
  const polygon = [[0, 0], [6, 0], [6, 6], [0, 6]];
  for (const facing of ['south', 'east', 'north', 'west']) {
    const plan = planApiaryInPolygon({ polygon, facing, footprint: 'topbar', frontAccess: 0.4, setback: 0.15,
      columnSpacing: 2, rowSpacing: 2 });
    assert.ok(plan.hives.length, facing);
    const group = createApiary(plan, { type: 'topbar', roofOpen: true }); group.updateMatrixWorld(true);
    assert.ok(createApiary(plan).getObjectByName('top-bars'), 'plan type selects matching asset by default');
    for (let i = 0; i < plan.hives.length; i++) {
      const c = plan.hives[i].clearance;
      for (const name of ['roof', 'landing-board']) {
        const b = new THREE.Box3().setFromObject(group.children[i].getObjectByName(name));
        assert.ok(b.min.x >= c.minX - 1e-6 && b.max.x <= c.maxX + 1e-6 &&
          b.min.z >= c.minY - 1e-6 && b.max.z <= c.maxY + 1e-6, `${facing}: ${name} beyond clearance`);
      }
    }
  }
  assert.equal(planApiaryInPolygon({ polygon: [[0,0],[0.9,0],[0.9,0.9],[0,0.9]], footprint: 'topbar' }).hives.length, 0);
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
  for (const options of [{ setback: -1 }, { setback: Infinity }, { columnSpacing: 0.2 }, { rowSpacing: NaN }, { facing: 'toString' },
    { footprint: 'roofOnly' }, { frontAccess: -0.1 }, { frontAccess: Infinity },
    { footprint: 'equipment', columnSpacing: 0.55 }, { footprint: 'equipment', rowSpacing: 0.5 }])
    assert.throws(() => planApiaryInPolygon({ polygon: L, ...options }), RangeError);
  assert.deepEqual(generateApiary({ rows: 1, columns: 1 }).hives[0].entrance, { x: 0.255, y: 0.42 });
});
