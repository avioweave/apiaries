import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createSeasonDetails, seasonForMonth } from '../src/season.js';
import { createHive, createApiary } from '../src/assets.js';
import { generateApiary } from '../src/apiary.js';

const names = group => { const out = []; group.traverse(o => { if (o.isMesh) out.push(o.name); }); return out; };

test('month maps to distinct deterministic seasonal visual states with validated bounds', () => {
  assert.equal(seasonForMonth(1), 'winter');
  assert.equal(seasonForMonth(4), 'spring');
  assert.equal(seasonForMonth(7), 'summer');
  assert.equal(seasonForMonth(10), 'autumn');
  for (const month of [0, 13, 2.5, NaN, Infinity, '7']) assert.throws(() => seasonForMonth(month), RangeError);
});

test('winter visibly adds roof snow and a front entrance reducer without removing box', () => {
  const winter = createSeasonDetails({ month: 1, roof: 'pitched' });
  const summer = createSeasonDetails({ month: 7, roof: 'pitched' });
  assert.ok(winter instanceof THREE.Group);
  assert.ok(names(winter).filter(n => n === 'roof-snow').length >= 2);
  assert.ok(names(winter).includes('entrance-reducer'));
  assert.ok(!names(summer).includes('roof-snow'));
  assert.ok(names(summer).includes('summer-flower'));
  assert.ok(names(createSeasonDetails({ month: 10 })).includes('autumn-leaf'));
  assert.ok(names(createSeasonDetails({ month: 4 })).includes('spring-flower'));
  const reducer = winter.getObjectByName('entrance-reducer');
  assert.ok(reducer.position.z > 0.21 && reducer.position.y < 0.3);
  winter.traverse(o => { if (o.isMesh) { assert.equal(o.castShadow, true); assert.equal(o.receiveShadow, true); assert.ok(o.material instanceof THREE.MeshStandardMaterial); } });
});

test('season options survive both public hive and planned-apiary builders', () => {
  const hive = createHive({ month: 1, roof: 'flat' });
  assert.ok(names(hive).includes('roof-snow'));
  assert.ok(names(hive).includes('entrance-reducer'));
  const apiary = createApiary(generateApiary({ rows: 1, columns: 2 }), { month: 7 });
  assert.ok(apiary.children.every(h => names(h).includes('summer-flower')));
  assert.ok(!names(createHive()).includes('roof-snow'), 'existing default hive remains unchanged');
});
