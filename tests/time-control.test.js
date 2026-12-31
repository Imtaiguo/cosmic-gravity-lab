import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceSimulation, rebuildSimulationAtTime, interpolateBodyStates } from '../src/view/time-control.js';
import { GravitySystem } from '../src/physics/system.js';
const makeSystem = () => new GravitySystem({ bodies: [{ id: 'a', mass: 1, x: 0, y: 0, vx: 1, vy: 0 }], collision: false });
test('time advance uses bounded positive physics substeps and updates system time', () => {
  const system = makeSystem(); let samples = 0;
  const result = advanceSimulation(system, 0.025, 0.01, { onStep: () => samples++ });
  assert.equal(result.steps, 3); assert.ok(Math.abs(system.time - 0.025) < 1e-12); assert.equal(samples, 3);
});
test('time advance rejects invalid durations and step sizes', () => {
  const system = makeSystem();
  assert.throws(() => advanceSimulation(system, 0, 0.01), RangeError);
  assert.throws(() => advanceSimulation(system, 1, 0), RangeError);
});
test('time advance stops before exceeding its integration-step budget', () => {
  const system = makeSystem();
  assert.throws(() => advanceSimulation(system, 1, 0.01, { maxSteps: 2 }), /safe integration-step limit/);
  assert.ok(Math.abs(system.time - 0.02) < 1e-12);
});

test('rebuilds a target time from the initial snapshot and is repeatable', () => {
  const initial = makeSystem().snapshot();
  const first = rebuildSimulationAtTime(initial, 0.1, 0.01);
  const second = rebuildSimulationAtTime(initial, 0.1, 0.01);
  assert.ok(Math.abs(first.system.time - 0.1) < 1e-12);
  assert.deepEqual(first.system.snapshot(), second.system.snapshot());
  const later = rebuildSimulationAtTime(initial, 0.2, 0.01);
  const earlierAgain = rebuildSimulationAtTime(initial, 0.1, 0.01);
  assert.deepEqual(first.system.snapshot(), earlierAgain.system.snapshot());
  assert.notDeepEqual(first.system.snapshot(), later.system.snapshot());
});
test('rebuild preserves current physical settings without mutating the initial snapshot', () => {
  const initial = makeSystem().snapshot();
  const result = rebuildSimulationAtTime(initial, 0.02, 0.01, { settings: { G: 2, softening: 0.5, collision: true } });
  assert.equal(result.system.G, 2);
  assert.equal(result.system.softening, 0.5);
  assert.equal(result.system.collision, true);
  assert.equal(initial.G, 1);
});
test('rebuild rejects targets before the initial time and leaves the source snapshot untouched on failure', () => {
  const initial = makeSystem().snapshot();
  assert.throws(() => rebuildSimulationAtTime(initial, -1, 0.01), RangeError);
  assert.throws(() => rebuildSimulationAtTime(initial, 1, 0.01, { maxSteps: 2 }), /safe integration-step limit/);
  assert.equal(initial.time, 0);
});

test('solar playback advances one simulated day per 10 real seconds at 1x', async () => {
  const { playbackAccumulatorDelta } = await import('../src/view/time-control.js');
  const day = 1 / 365.25;
  assert.equal(playbackAccumulatorDelta(10, 1, day, { solar: true }), day);
  assert.equal(playbackAccumulatorDelta(1, 1, day, { solar: true }), day / 10);
  assert.equal(playbackAccumulatorDelta(1, 10, day, { solar: true }), day);
  assert.equal(playbackAccumulatorDelta(1, 1, day), 1);
});
test('playback accumulator rejects invalid rates and time steps', async () => {
  const { playbackAccumulatorDelta } = await import('../src/view/time-control.js');
  assert.throws(() => playbackAccumulatorDelta(-1, 1, 0.01), RangeError);
  assert.throws(() => playbackAccumulatorDelta(1, -1, 0.01), RangeError);
  assert.throws(() => playbackAccumulatorDelta(1, 1, 0), RangeError);
});


test('Hermite render interpolation moves bodies smoothly between physics steps', () => {
  const previous = [{ id: 'earth', x: 0, y: 0, z: 0, vx: 2, vy: 0, vz: 0 }];
  const current = [{ id: 'earth', x: 2, y: 0, z: 0, vx: 2, vy: 0, vz: 0 }];
  const middle = interpolateBodyStates(previous, current, 0.5, 1);
  assert.ok(Math.abs(middle[0].x - 1) < 1e-12);
  assert.ok(Math.abs(middle[0].vx - 2) < 1e-12);
  assert.equal(interpolateBodyStates(previous, current, 0, 1)[0].x, 0);
  assert.equal(interpolateBodyStates(previous, current, 1, 1)[0].x, 2);
});

test('Hermite render interpolation rejects invalid interpolation parameters', () => {
  assert.throws(() => interpolateBodyStates([], [], 1.1, 1), RangeError);
  assert.throws(() => interpolateBodyStates([], [], 0.5, 0), RangeError);
});
