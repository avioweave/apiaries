import test from 'node:test';
import assert from 'node:assert/strict';
import { generateApiary, renderApiarySvg } from '../src/apiary.js';

test('a two-by-three apiary has spaced hive centers and service envelope', () => {
  const plan = generateApiary({ rows: 2, columns: 3, columnSpacing: 1.2, rowSpacing: 2, facing: 'south' });
  assert.equal(plan.hives.length, 6);
  assert.deepEqual(plan.hives.map(({ x, y }) => [x, y]), [
    [0.255, 0.21], [1.455, 0.21], [2.655, 0.21],
    [0.255, 2.21], [1.455, 2.21], [2.655, 2.21],
  ]);
  assert.deepEqual(plan.bounds, { width: 2.91, depth: 2.42 });
  assert.deepEqual(plan.hives[0].entrance, { x: 0.255, y: 0.42 });
});

test('invalid counts, overlapping pitches and unknown headings are rejected', () => {
  for (const options of [
    { rows: 0 }, { rows: 2.5 }, { columns: 101 },
    { columnSpacing: 0.4 }, { rowSpacing: 0.3 },
    { facing: 'uphill' }, { columnSpacing: Infinity },
  ]) assert.throws(() => generateApiary(options), RangeError);
  assert.deepEqual(generateApiary({ rows: 1, columns: 1, facing: 'east' }).hives[0].entrance, { x: 0.51, y: 0.21 });
});

test('SVG renders one labeled layered hive per planned position with entrance on selected side', () => {
  const svg = renderApiarySvg(generateApiary({ rows: 1, columns: 2, facing: 'east' }));
  assert.match(svg, /<svg[^>]+viewBox=/);
  assert.equal((svg.match(/class="hive"/g) ?? []).length, 2);
  assert.equal((svg.match(/class="entrance"/g) ?? []).length, 2);
  assert.equal((svg.match(/class="roof"/g) ?? []).length, 2);
  assert.match(svg, /Hive 1-1/);
  assert.match(svg, /Hive 1-2/);
  assert.match(svg, /aria-label="Apiary layout: 2 hives/);
});
