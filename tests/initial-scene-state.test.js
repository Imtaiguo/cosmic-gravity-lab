import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSceneState } from '../src/state/initial-scene-state.js';

test('initial scene state starts without a snapshot or energy baseline', () => {
  assert.deepEqual(createInitialSceneState(), { snapshot: null, energy: null });
});

test('initial scene state keeps snapshot and energy together', () => {
  const state = createInitialSceneState();
  const snapshot = { time: 0, bodies: [{ id: 'earth' }] };
  state.snapshot = snapshot;
  state.energy = -1.25;
  assert.equal(state.snapshot, snapshot);
  assert.equal(state.energy, -1.25);
});

test('initial scene state instances are independent', () => {
  const first = createInitialSceneState();
  const second = createInitialSceneState();
  first.snapshot = { time: 3, bodies: [] };
  first.energy = 42;
  assert.equal(second.snapshot, null);
  assert.equal(second.energy, null);
});
