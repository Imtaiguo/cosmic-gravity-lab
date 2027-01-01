import test from 'node:test';
import assert from 'node:assert/strict';
import { createSceneRuntimeState } from '../src/state/scene-runtime-state.js';

test('scene runtime state starts with the default scene', () => {
  assert.deepEqual(createSceneRuntimeState(), { activeScene: 'binary' });
});

test('scene runtime state accepts an explicit scene key', () => {
  assert.equal(createSceneRuntimeState('solar').activeScene, 'solar');
});

test('scene runtime state instances are independent', () => {
  const first = createSceneRuntimeState();
  const second = createSceneRuntimeState();
  first.activeScene = 'kepler';
  assert.equal(second.activeScene, 'binary');
});

test('scene runtime state rejects an empty scene key', () => {
  assert.throws(() => createSceneRuntimeState(' '), TypeError);
});
