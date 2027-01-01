import test from 'node:test';
import assert from 'node:assert/strict';
import { GravitySystem } from '../src/physics/system.js';
import { captureSceneBaseline, createSceneRuntime, restoreSceneRuntime, restoreSceneForReset } from '../src/workspaces/scene-lifecycle.js';

const definition = {
  G: 1,
  softening: 0.5,
  collision: false,
  time: 2,
  bodies: [
    { id: 'a', mass: 10, x: -2, y: 0, vx: 0, vy: -0.5, radius: 1 },
    { id: 'b', mass: 10, x: 2, y: 0, vx: 0, vy: 0.5, radius: 1 }
  ]
};

test('scene runtime creation returns a system and a matching independent baseline', () => {
  const runtime = createSceneRuntime(definition);
  assert.ok(runtime.system instanceof GravitySystem);
  assert.deepEqual(runtime.baseline.snapshot, runtime.system.snapshot());
  assert.equal(runtime.baseline.energy, runtime.system.diagnostics().total);
  runtime.system.bodies[0].x = 99;
  assert.equal(runtime.baseline.snapshot.bodies[0].x, -2);
});

test('scene baseline capture records snapshot and diagnostic energy without changing the system', () => {
  const system = new GravitySystem(definition);
  const before = system.snapshot();
  const baseline = captureSceneBaseline(system);
  assert.deepEqual(baseline.snapshot, before);
  assert.equal(baseline.energy, system.diagnostics().total);
  assert.deepEqual(system.snapshot(), before);
});

test('restoring an imported scene creates a fresh system and baseline', () => {
  const source = createSceneRuntime(definition);
  source.system.step(0.1);
  const restored = restoreSceneRuntime(source.baseline.snapshot);
  assert.notEqual(restored.system, source.system);
  assert.deepEqual(restored.system.snapshot(), source.baseline.snapshot);
  assert.deepEqual(restored.baseline.snapshot, source.baseline.snapshot);
  assert.equal(restored.baseline.energy, restored.system.diagnostics().total);
});

test('reset restoration preserves the supplied baseline and reports restored energy', () => {
  const runtime = createSceneRuntime(definition);
  runtime.system.step(0.25);
  const restored = restoreSceneForReset(runtime.baseline.snapshot);
  assert.notEqual(restored.system, runtime.system);
  assert.deepEqual(restored.system.snapshot(), runtime.baseline.snapshot);
  assert.equal(restored.energy, restored.system.diagnostics().total);
  assert.equal(runtime.baseline.snapshot.time, 2);
});

test('scene lifecycle rejects invalid systems and snapshots', () => {
  assert.throws(() => captureSceneBaseline({}), TypeError);
  assert.throws(() => restoreSceneRuntime(null), TypeError);
  assert.throws(() => restoreSceneForReset({ bodies: 'invalid' }), TypeError);
});
