import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectionCameraDistance, sceneCountLabel } from '../demo/presentation.js';

test('inspection close camera fits the equipment without sizing for twice its height', () => {
  const size = { x: 1.4, y: 0.89, z: 0.86 };
  assert.ok(inspectionCameraDistance(size, 1.56) < 2.1, 'desktop close view fills more of the canvas');
  assert.ok(inspectionCameraDistance(size, 1.05) >= inspectionCameraDistance(size, 1.56), 'narrow view preserves horizontal fit');
  assert.ok(inspectionCameraDistance(size, 1.05) < 2.4, 'narrow view does not become a distant miniature');
});

test('top-bar single presentation does not claim all planned hives are visible', () => {
  assert.equal(sceneCountLabel('topbar', 12), 'Top-bar hive · removable roof');
});

test('single hive presentations do not label the unseen planned hives as rendered', () => {
  assert.equal(sceneCountLabel('inspection', 12), 'Open super · one hive');
  assert.equal(sceneCountLabel('single', 12), 'One detailed hive');
  assert.equal(sceneCountLabel('apiary', 12), '12 hives');
});
