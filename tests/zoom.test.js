import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_2D_ZOOM, MIN_2D_ZOOM, zoom2DScale } from '../src/view/zoom.js';

test('2D zoom increases and decreases smoothly', () => {
  assert.equal(zoom2DScale(1, -1), 1.2);
  assert.equal(zoom2DScale(1, 1), 1 / 1.2);
});

test('2D zoom is clamped to a useful range', () => {
  assert.equal(zoom2DScale(MAX_2D_ZOOM, -1), MAX_2D_ZOOM);
  assert.equal(zoom2DScale(MIN_2D_ZOOM, 1), MIN_2D_ZOOM);
  assert.equal(MAX_2D_ZOOM, 50);
});
