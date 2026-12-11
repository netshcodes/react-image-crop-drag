import assert from 'node:assert/strict';
import { test } from 'node:test';

import pkg from '../dist/index.js';

test('the package exports the geometry helpers alongside the component', () => {
  assert.deepEqual(pkg.coverSize({ width: 1600, height: 400 }, 800, 400), { width: 1600, height: 400 });
  assert.deepEqual(pkg.centerOffset({ width: 1600, height: 400 }, 800, 400), { x: -400, y: 0 });
  assert.deepEqual(pkg.clampOffset({ x: 50, y: 0 }, { width: 1600, height: 400 }, 800, 400), {
    x: 0,
    y: 0
  });
});
