import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSceneTransitionCleanup } from '../src/workspaces/scene-transition-cleanup.js';

const workspaceTypes = ['free-exploration', 'solar-system', 'kepler-first-law', 'kepler-second-law', 'kepler-third-law'];

test('every workspace transition pauses playback and clears transient camera and follow state', () => {
  for (const nextType of workspaceTypes) {
    const plan = resolveSceneTransitionCleanup({ nextType });
    assert.equal(plan.pausePlayback, true, nextType);
    assert.equal(plan.resetPlaybackAccumulator, true, nextType);
    assert.equal(plan.clearTargetFollow, true, nextType);
    assert.equal(plan.clearCameraTarget, true, nextType);
    assert.equal(plan.exitStressTest, false, nextType);
  }
});

test('solar-system transitions preserve the solar calendar epoch and keep 3D active', () => {
  const plan = resolveSceneTransitionCleanup({ nextType: 'solar-system' });
  assert.equal(plan.clearSimulationEpoch, false);
  assert.equal(plan.deactivate3D, false);
});

test('non-solar workspaces clear the solar calendar epoch and leave 3D mode', () => {
  for (const nextType of ['free-exploration', 'kepler-first-law', 'kepler-second-law', 'kepler-third-law']) {
    const plan = resolveSceneTransitionCleanup({ nextType });
    assert.equal(plan.clearSimulationEpoch, true, nextType);
    assert.equal(plan.deactivate3D, true, nextType);
  }
});

test('leaving an active stress test explicitly requests stress-test cleanup', () => {
  for (const nextType of workspaceTypes) {
    assert.equal(resolveSceneTransitionCleanup({ nextType, stressTestActive: true }).exitStressTest, true);
  }
});

test('unsupported transition types are rejected instead of silently applying partial cleanup', () => {
  assert.throws(() => resolveSceneTransitionCleanup({ nextType: 'stress-test' }), RangeError);
  assert.throws(() => resolveSceneTransitionCleanup({ nextType: null }), RangeError);
});


test('application entry point applies the cleanup plan in all workspace loaders', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /resolveSceneTransitionCleanup\(/);
  assert.match(source, /prepareSceneTransition\(transition\.type\)/);
  assert.match(source, /prepareSceneTransition\('solar-system'\)/);
  assert.match(source, /prepareSceneTransition\('kepler-first-law'\)/);
  assert.match(source, /prepareSceneTransition\('kepler-second-law'\)/);
  assert.match(source, /prepareSceneTransition\('kepler-third-law'\)/);
  for (const effect of ['pausePlayback', 'resetPlaybackAccumulator', 'clearSimulationEpoch', 'clearTargetFollow', 'clearCameraTarget', 'exitStressTest', 'deactivate3D']) {
    assert.match(source, new RegExp('plan\\.' + effect));
  }
});
