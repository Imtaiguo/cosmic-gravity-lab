import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateCameraBasis } from '../src/view/camera-basis.js';

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const length = a => Math.hypot(a.x, a.y, a.z);

test('camera basis is orthonormal for representative orbit angles', () => {
  for (const orbit of [{ yaw: 0, pitch: 0 }, { yaw: 1.2, pitch: .28 }, { yaw: -2.4, pitch: -1.1 }]) {
    const { right, forward, up } = calculateCameraBasis(orbit);
    for (const vector of [right, forward, up]) assert.ok(Math.abs(length(vector) - 1) < 1e-12);
    assert.ok(Math.abs(dot(right, forward)) < 1e-12);
    assert.ok(Math.abs(dot(right, up)) < 1e-12);
    assert.ok(Math.abs(dot(forward, up)) < 1e-12);
  }
});

test('main entry point uses the shared camera basis for projection and interaction', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /import \{ calculateCameraBasis \} from '\.\/view\/camera-basis\.js'/);
  assert.match(source, /b=calculateCameraBasis\(orbit\)/);
  assert.match(source, /cameraBasis:\(\)=>calculateCameraBasis\(orbit\)/);
  assert.doesNotMatch(source, /b=cameraBasis\(\)/);
});
