import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSceneTransition } from '../src/workspaces/scene-transition.js';

const registry = {
  binary: { name: 'Binary', bodies: [{ id: 'a' }, { id: 'b' }] },
  three: { name: 'Three', bodies: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] },
  cluster: { name: 'Cluster', bodies: [{ id: 's1' }] },
  solar: { name: 'Solar', bodies: [] },
  kepler: { name: 'Kepler I', bodies: [] },
  kepler2: { name: 'Kepler II', bodies: [] },
  circular: { name: 'Circular orbit', bodies: [] }
};

test('scene transition policy routes specialized workspaces to their dedicated loaders', () => {
  assert.deepEqual(resolveSceneTransition('solar', registry), { type: 'solar-system', sceneKey: 'solar' });
  assert.deepEqual(resolveSceneTransition('kepler', registry), { type: 'kepler-first-law', sceneKey: 'kepler' });
  assert.deepEqual(resolveSceneTransition('kepler2', registry), { type: 'kepler-second-law', sceneKey: 'kepler2' });
  assert.deepEqual(resolveSceneTransition('circular', registry), { type: 'newton-circular-orbit', sceneKey: 'circular' });
});

test('scene transition policy returns the registered definition for exploration scenes', () => {
  for (const key of ['binary', 'three', 'cluster']) {
    const result = resolveSceneTransition(key, registry);
    assert.equal(result.type, 'free-exploration');
    assert.equal(result.sceneKey, key);
    assert.equal(result.scene, registry[key]);
  }
});

test('scene transition policy rejects unknown or missing scene keys without mutating the registry', () => {
  assert.equal(resolveSceneTransition('missing', registry), null);
  assert.equal(resolveSceneTransition(null, registry), null);
  assert.equal(resolveSceneTransition('binary', null), null);
  assert.deepEqual(Object.keys(registry), ['binary', 'three', 'cluster', 'solar', 'kepler', 'kepler2', 'circular']);
});
