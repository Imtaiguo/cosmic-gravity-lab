import test from 'node:test';
import assert from 'node:assert/strict';
import { nextViewMode } from '../src/view/mode.js';

test('switching from 3D to 2D updates the active view mode', () => {
  assert.equal(nextViewMode('3d'), '2d');
});

test('switching from 2D to 3D updates the active view mode', () => {
  assert.equal(nextViewMode('2d'), '3d');
});
