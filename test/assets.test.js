import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHive, createApiary } from '../src/assets.js';
import * as assets from '../src/assets.js';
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

test('the front entrance is an open recessed passage, not paint on a solid brood box', () => {
  const hive = createHive();
  hive.updateMatrixWorld(true);
  const ray = (x, y) => new THREE.Raycaster(new THREE.Vector3(x, y, 0.5), new THREE.Vector3(0, 0, -1))
    .intersectObject(hive, true).filter(hit => hit.object.name !== 'landing-board');
  const passage = ray(0, 0.252);
  const adjacent = ray(0.18, 0.252);
  assert.ok(passage.length, 'an interior surface closes the passage');
  assert.equal(passage[0].object.name, 'entrance', 'central ray sees the recessed dark passage');
  assert.ok(passage[0].point.z < 0.19, 'passage is recessed behind the front face');
  assert.equal(adjacent[0].object.material.name, 'paint', 'front panel remains solid beside the opening');
  const winter = createHive({ month: 1 });
  winter.updateMatrixWorld(true);
  const winterHit = new THREE.Raycaster(new THREE.Vector3(0, 0.252, 0.5), new THREE.Vector3(0, 0, -1))
    .intersectObject(winter, true)[0];
  assert.equal(winterHit.object.name, 'entrance-reducer', 'winter reducer sits across the actual passage');
});

test('wood grain and roofing pattern are sampled by visible hive materials', () => {
  const hive = createHive();
  const brood = part(hive, 'brood-box');
  const stand = part(hive, 'stand-leg');
  const roof = part(hive, 'roof-panel');
  for (const mesh of [brood, stand, roof]) {
    assert.ok(mesh.material.map instanceof THREE.DataTexture, mesh.name);
    const tex = mesh.material.map;
    assert.equal(tex.colorSpace, THREE.SRGBColorSpace);
    assert.ok(new Set(Array.from(tex.image.data).filter((_, i) => i % 4 === 0)).size > 12, `${mesh.name} map must visibly vary`);
    assert.ok(mesh.geometry.attributes.uv, `${mesh.name} needs UVs to sample the texture`);
  }
  assert.notEqual(brood.material.map, roof.material.map);
});

test('physical wood joints and raised metal roof seams read at close range', () => {
  const hive = createHive();
  const meshNames = [];
  hive.traverse(o => { if (o.isMesh) meshNames.push(o.name); });
  assert.ok(meshNames.filter(n => n === 'wood-joint').length >= 3);
  assert.ok(meshNames.filter(n => n === 'roof-seam').length >= 4);
  const eave = bounds(part(hive, 'eave'));
  const seam = bounds(part(hive, 'roof-seam'));
  assert.ok(seam.min.y > eave.min.y && seam.max.y > eave.max.y);
});

test('appearance options change actual material and roof geometry, and reject unsupported inputs', () => {
  const flat = createHive({ color: 'sage', roof: 'flat' });
  const pitched = createHive({ color: 'ochre', roof: 'pitched' });
  assert.notEqual(part(flat, 'brood-box').material.color.getHex(), part(pitched, 'brood-box').material.color.getHex());
  assert.ok(bounds(part(pitched, 'roof')).max.y > bounds(part(flat, 'roof')).max.y);
  for (const options of [{ color: 'toString' }, { roof: 'dome' }]) assert.throws(() => createHive(options), RangeError);
});

test('inspection opens a real super, sets the lid down, and exposes a removable textured frame', () => {
  const closed = createHive();
  const inspected = createHive({ inspection: true });
  assert.equal(part(closed, 'inspection-frames'), undefined, 'default remains the lightweight closed hive');
  const roof = bounds(part(inspected, 'roof'));
  assert.ok(roof.min.y >= -0.001 && roof.min.y < 0.05, 'lid rests beside the hive at ground level');
  assert.ok(roof.min.x > 0.3, 'lid is clear of the exposed super');
  const frames = part(inspected, 'inspection-frames');
  assert.equal(frames.children.length, 7);
  const lifted = part(frames, 'lifted-frame');
  assert.ok(lifted && bounds(lifted).max.y > 0.8, 'one frame is visibly raised');
  assert.ok(bounds(part(lifted, 'comb')).max.y > 0.7);
  const cells = lifted.children.filter(child => child.name === 'comb-cell');
  assert.equal(cells.length, 72);
  assert.ok(Math.max(...cells.map(cell => bounds(cell).max.z)) > bounds(part(lifted, 'comb')).max.z,
    'wax cell relief sits on the comb face');
  inspected.traverse(o => { if (o.isMesh) {
    assert.ok(o.material instanceof THREE.MeshStandardMaterial, o.name);
    assert.equal(o.castShadow, true, o.name);
    assert.equal(o.receiveShadow, true, o.name);
  } });
  inspected.updateMatrixWorld(true);
  const ray = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 1.3, z), new THREE.Vector3(0, -1, 0))
    .intersectObject(inspected, true);
  assert.equal(ray(0, 0.10)[0].object.name, 'frame-top', 'top view sees frame bars, not a solid box or lid');
  assert.equal(ray(0.25, 0.125)[0].object.material.name, 'trim', 'super rim remains around opening');
  assert.throws(() => createHive({ inspection: 'yes' }), TypeError);
  const winter = createHive({ inspection: true, month: 1 });
  winter.updateMatrixWorld(true);
  const snow = winter.getObjectByName('roof-snow');
  assert.ok(bounds(snow).min.x > 0.3, 'winter snow travels with the removed roof');
  assert.ok(bounds(part(winter, 'entrance-reducer')).max.x < 0.2, 'entrance reducer stays at the hive');
  const flatWinter = createHive({ inspection: true, roof: 'flat', month: 1 });
  flatWinter.updateMatrixWorld(true);
  assert.ok(bounds(part(flatWinter, 'roof')).min.y >= 0, 'flat lid rests on the ground');
  assert.ok(bounds(part(flatWinter, 'roof-snow')).min.x > 0.3, 'flat lid carries its snow');
  const apiary = createApiary(generateApiary({ rows: 1, columns: 1 }), { inspection: true });
  assert.ok(part(apiary, 'lifted-frame'), 'public apiary builder forwards inspection option');
});

test('top-bar hive has a tapered open trough, 27 crosswise bars and removable roof on a stand', () => {
  assert.equal(typeof assets.createTopBarHive, 'function');
  const closed = assets.createTopBarHive();
  const opened = assets.createTopBarHive({ roofOpen: true, month: 1 });
  for (const name of ['trough-side', 'trough-end', 'trough-floor', 'top-bars', 'roof', 'entrance', 'landing-board', 'stand']) assert.ok(part(opened, name), name);
  assert.equal(part(opened, 'top-bars').children.length, 27);
  assert.ok(bounds(part(opened, 'roof')).max.z < -0.25, 'removed roof occupies rear access envelope');
  assert.ok(bounds(part(closed, 'roof')).min.y > bounds(part(closed, 'top-bars')).max.y);
  assert.ok(bounds(part(closed, 'roof')).min.y - bounds(part(closed, 'top-bars')).max.y < 0.006,
    'closed lid seats close to the bars rather than floating above them');
  assert.ok(bounds(part(opened, 'roof-snow')).max.z < -0.25, 'winter snow moves with removed lid');
  const side = part(opened, 'trough-side').geometry.attributes.position;
  assert.ok(side.count >= 4);
  assert.ok(Math.max(...Array.from({length: side.count}, (_, i) => Math.abs(side.getZ(i)))) > 0.2);
  opened.updateMatrixWorld(true);
  const frontRay = (x) => new THREE.Raycaster(new THREE.Vector3(x, 0.405, 0.6), new THREE.Vector3(0, 0, -1))
    .intersectObject(opened, true).filter(hit => hit.object.name !== 'landing-board')[0];
  assert.equal(frontRay(0).object.name, 'entrance', 'opening reveals a recessed dark surface');
  assert.ok(frontRay(0).point.z < 0.13, 'opening extends behind the sloped front wall');
  assert.equal(frontRay(0.2).object.name, 'trough-side', 'adjacent front wall stays solid');
  assert.ok(part(assets.createTopBarHive({ month: 7 }), 'summer-flower'), 'summer is visibly distinct');
  assert.ok(bounds(opened).min.y >= -0.001);
  assert.ok(part(createApiary(generateApiary({ rows: 1, columns: 1 }), { type: 'topbar' }), 'top-bars'));
  assert.throws(() => assets.createTopBarHive({ roofOpen: 'yes' }), TypeError);
});

test('smoker factory exposes a scaled vented metal can, conical spout, handle and bellows', () => {
  assert.equal(typeof assets.createSmoker, 'function');
  const smoker = assets.createSmoker();
  assert.ok(smoker instanceof THREE.Group);
  for (const name of ['firebox', 'lid', 'spout', 'bellows', 'handle', 'vent']) assert.ok(part(smoker, name), name);
  const b = bounds(smoker);
  assert.ok(b.min.y >= -0.001 && b.max.y > 0.22 && b.max.y < 0.4);
  assert.ok(b.max.x - b.min.x < 0.3 && b.max.z - b.min.z < 0.3);
  const finishes = new Set();
  smoker.traverse(o => { if (o.isMesh) { assert.equal(o.castShadow, true); assert.equal(o.receiveShadow, true); finishes.add(o.material.name); } });
  for (const name of ['smoker-metal', 'bellows-leather', 'smoker-wood', 'vent-dark']) assert.ok(finishes.has(name));
});

test('hive tool is a flat steel bar with a scraper paddle at one end and a curled hook at the other', () => {
  assert.equal(typeof assets.createHiveTool, 'function');
  const tool = assets.createHiveTool();
  assert.ok(tool instanceof THREE.Group);
  for (const name of ['tool-shaft', 'tool-scraper', 'tool-bevel', 'tool-hook', 'tool-notch']) assert.ok(part(tool, name), name);
  const b = bounds(tool);
  assert.ok(b.min.y >= -0.001, 'tool rests on the ground');
  assert.ok(b.max.x - b.min.x > 0.2 && b.max.x - b.min.x < 0.3, 'about 25 cm long');
  assert.ok(b.max.y < 0.02, 'lies flat rather than standing upright');
  const scraper = bounds(part(tool, 'tool-scraper')), hook = bounds(part(tool, 'tool-hook'));
  assert.ok(scraper.min.x > hook.max.x, 'scraper and hook sit at opposite ends');
  tool.traverse(o => { if (o.isMesh) {
    assert.ok(o.material instanceof THREE.MeshStandardMaterial, o.name);
    assert.equal(o.castShadow, true, o.name);
    assert.equal(o.receiveShadow, true, o.name);
    assert.equal(o.material.name, 'tool-steel', o.name);
  } });
});

test('bee veil helmet stands on a peg stand with netting, a band, and a grounded pair of gloves', () => {
  assert.equal(typeof assets.createBeeVeil, 'function');
  const gear = assets.createBeeVeil();
  assert.ok(gear instanceof THREE.Group);
  for (const name of ['stand-base', 'stand-pole', 'helmet']) assert.ok(part(gear, name), name);
  const helmet = part(gear, 'helmet');
  for (const name of ['helmet-crown', 'helmet-brim', 'veil-net', 'veil-band']) assert.ok(part(helmet, name), name);
  const gloves = gear.children.filter(child => child.name === 'glove');
  assert.equal(gloves.length, 2, 'a laid pair of gloves');
  for (const glove of gloves) for (const name of ['glove-palm', 'glove-thumb', 'glove-cuff']) assert.ok(part(glove, name), name);
  const fingerCounts = gloves.map(glove => glove.children.filter(c => c.name === 'glove-finger').length);
  assert.deepEqual(fingerCounts, [4, 4]);
  const b = bounds(gear);
  assert.ok(b.min.y >= -0.001, 'stand and gloves rest on the ground');
  assert.ok(b.max.y > 0.45 && b.max.y < 0.6, 'about half a metre tall including the helmet');
  const finishes = new Set();
  gear.traverse(o => { if (o.isMesh) {
    assert.ok(o.material instanceof THREE.MeshStandardMaterial, o.name);
    assert.equal(o.castShadow, true, o.name);
    assert.equal(o.receiveShadow, true, o.name);
    finishes.add(o.material.name);
  } });
  for (const name of ['veil-stand-wood', 'veil-helmet', 'veil-net', 'veil-band', 'glove-leather', 'glove-cuff']) assert.ok(finishes.has(name), name);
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
