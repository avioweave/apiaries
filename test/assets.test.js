import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHive, createApiary } from '../src/assets.js';
import { generateApiary } from '../src/apiary.js';

const bounds = group => new THREE.Box3().setFromObject(group);
const part = (group, name) => group.getObjectByName(name);

test('hive is a metre-scale layered Group with attached entrance, roof, stand and surface finishes', () => {
  const hive = createHive();
  assert.ok(hive instanceof THREE.Group);
  for (const name of ['stand', 'bottom-board', 'brood-box', 'super-box', 'roof', 'entrance', 'landing-board', 'handle-left', 'handle-right']) assert.ok(part(hive, name), name);
  const b = bounds(hive), roof = bounds(part(hive, 'roof')), superBox = bounds(part(hive, 'super-box'));
  assert.ok(b.min.y >= -0.001 && b.max.y > 0.6 && b.max.y < 0.9);
  assert.ok(roof.min.y >= superBox.max.y - 0.001);
  assert.ok(bounds(part(hive, 'landing-board')).max.z > bounds(part(hive, 'brood-box')).max.z);
  const materials = new Set();
  hive.traverse(o => { if (o.isMesh) { assert.equal(o.castShadow, true, o.name); assert.equal(o.receiveShadow, true, o.name); assert.ok(o.material instanceof THREE.MeshStandardMaterial); materials.add(o.material.name); } });
  for (const finish of ['paint', 'wood', 'metal', 'entrance']) assert.ok(materials.has(finish), finish);
});

test('appearance options change actual material and roof geometry, and reject unsupported inputs', () => {
  const flat = createHive({ color: 'sage', roof: 'flat' });
  const pitched = createHive({ color: 'ochre', roof: 'pitched' });
  assert.notEqual(part(flat, 'brood-box').material.color.getHex(), part(pitched, 'brood-box').material.color.getHex());
  assert.ok(bounds(part(pitched, 'roof')).max.y > bounds(part(flat, 'roof')).max.y);
  for (const options of [{ color: 'toString' }, { roof: 'dome' }]) assert.throws(() => createHive(options), RangeError);
});

test('apiary maps planner metres and entrances to 3D positions and headings deterministically', () => {
  const plan = generateApiary({ rows: 2, columns: 2, facing: 'east' });
  const a = createApiary(plan, { color: 'sage' }), b = createApiary(plan, { color: 'sage' });
  assert.ok(a instanceof THREE.Group);
  assert.equal(a.children.length, 4);
  assert.deepEqual(a.children.map(h => [h.name, h.position.x, h.position.y, h.position.z, h.rotation.y]),
    b.children.map(h => [h.name, h.position.x, h.position.y, h.position.z, h.rotation.y]));
  assert.deepEqual(a.children.map(h => [h.position.x, h.position.z]), plan.hives.map(h => [h.x, h.y]));
  const entrance = part(a.children[0], 'entrance');
  a.updateMatrixWorld(true);
  const entranceWorld = entrance.getWorldPosition(new THREE.Vector3());
  assert.ok(entranceWorld.x > a.children[0].position.x, 'east entrance points east');
  assert.ok(a.children.every(h => part(h, 'brood-box').material.color.getHex() === part(a.children[0], 'brood-box').material.color.getHex()));
});
