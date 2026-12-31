import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSavedScene } from '../src/scenes/saved-scene.js';

const keys = ['binary', 'solar', 'three', 'cluster'];
test('restores a versioned custom scene', () => {
  const saved = { version: 2, sceneKey: 'binary', snapshot: { bodies: [{ id: 'a' }] } };
  assert.deepEqual(parseSavedScene(JSON.stringify(saved), keys), saved);
});
test('does not restore legacy snapshots without scene identity', () => {
  assert.equal(parseSavedScene(JSON.stringify({ bodies: [{ id: 'a' }] }), keys), null);
});
test('does not let a saved solar snapshot replace freshly calculated ephemeris', () => {
  const saved = { version: 2, sceneKey: 'solar', snapshot: { bodies: [{ id: 'earth' }] } };
  assert.equal(parseSavedScene(JSON.stringify(saved), keys), null);
});
test('rejects unknown scenes and malformed snapshots', () => {
  assert.equal(parseSavedScene(JSON.stringify({ version: 2, sceneKey: 'unknown', snapshot: { bodies: [{ id: 'a' }] } }), keys), null);
  assert.equal(parseSavedScene(JSON.stringify({ version: 2, sceneKey: 'binary', snapshot: { bodies: [] } }), keys), null);
  assert.equal(parseSavedScene('{broken', keys), null);
});
