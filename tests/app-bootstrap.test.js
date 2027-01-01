import test from 'node:test';
import assert from 'node:assert/strict';
import { bootstrapApplication } from '../src/app/bootstrap.js';

function createHarness({ requestedScene = null } = {}) {
  const calls = [];
  const scenes = { binary: {} };
  const result = bootstrapApplication({
    requestedScene,
    scenes,
    resolveStartupScene: (requested, available) => {
      calls.push(['resolve', requested, available]);
      return requested || 'binary';
    },
    loadScene: key => calls.push(['load', key]),
    restoreSavedScene: () => calls.push(['restore-saved']),
    onReady: () => calls.push(['ready'])
  });
  return { calls, result };
}

test('bootstrap loads the resolved startup scene before restoring saved state', () => {
  const { calls, result } = createHarness();
  assert.equal(result, 'binary');
  assert.deepEqual(calls.map(call => call[0]), ['resolve', 'load', 'restore-saved', 'ready']);
});

test('explicit scene requests skip local saved-scene restoration', () => {
  const { calls, result } = createHarness({ requestedScene: 'kepler' });
  assert.equal(result, 'kepler');
  assert.deepEqual(calls.map(call => call[0]), ['resolve', 'load', 'ready']);
});

test('bootstrap calls ready only after startup and optional restoration', () => {
  const calls = [];
  bootstrapApplication({
    requestedScene: null,
    scenes: {},
    resolveStartupScene: () => 'binary',
    loadScene: () => calls.push('load'),
    restoreSavedScene: () => calls.push('restore'),
    onReady: () => calls.push('ready')
  });
  assert.deepEqual(calls, ['load', 'restore', 'ready']);
});
