import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceSimulation, rebuildSimulationAtTime, playbackAccumulatorDelta, playbackStepSize, consumePlaybackSteps } from '../src/view/time-control.js';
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
  const replayTimes = [];
  const first = rebuildSimulationAtTime(initial, 0.1, 0.01, {
    onStep: system => replayTimes.push(system.time)
  });
  const second = rebuildSimulationAtTime(initial, 0.1, 0.01);
  assert.ok(Math.abs(first.system.time - 0.1) < 1e-12);
  assert.equal(replayTimes.length, 10);
  replayTimes.forEach((time, index) => assert.ok(Math.abs(time - (index + 1) * 0.01) < 1e-12));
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
  assert.equal(playbackAccumulatorDelta(1, 100, day, { solar: true }), day * 10);
  assert.equal(playbackAccumulatorDelta(1, 1, day), 1);
});
test('playback accumulator rejects invalid rates and time steps', async () => {
  const { playbackAccumulatorDelta } = await import('../src/view/time-control.js');
  assert.throws(() => playbackAccumulatorDelta(-1, 1, 0.01), RangeError);
  assert.throws(() => playbackAccumulatorDelta(1, -1, 0.01), RangeError);
  assert.throws(() => playbackAccumulatorDelta(1, 1, 0), RangeError);
});



test('Solar playback adapts physics substeps to speed while keeping about 6000 steps per second', () => {
  const dayStep = 1 / 365.25;
  const solarStepAtOneX = playbackStepSize(dayStep, { solar: true, speed: 1 });
  const solarStepAtTenX = playbackStepSize(dayStep, { solar: true, speed: 10 });
  const solarStepAtHundredX = playbackStepSize(dayStep, { solar: true, speed: 100 });
  const solarStepAtThousandX = playbackStepSize(dayStep, { solar: true, speed: 1000 });
  assert.equal(solarStepAtOneX, dayStep / 6000);
  assert.equal(solarStepAtTenX, dayStep / 6000);
  assert.equal(solarStepAtHundredX, dayStep / 600);
  assert.equal(solarStepAtThousandX, dayStep / 60);
  assert.equal(Math.round(playbackAccumulatorDelta(1, 1000, dayStep, { solar: true }) / solarStepAtThousandX), 6000);
  assert.equal(Math.round(playbackAccumulatorDelta(1, 1, dayStep, { solar: true }) / solarStepAtOneX), 600);
  assert.equal(Math.round(playbackAccumulatorDelta(1, 10, dayStep, { solar: true }) / solarStepAtTenX), 6000);
  assert.equal(Math.round(playbackAccumulatorDelta(1, 100, dayStep, { solar: true }) / solarStepAtHundredX), 6000);
  assert.equal(playbackStepSize(dayStep), dayStep);
  assert.throws(() => playbackStepSize(0), RangeError);
  assert.throws(() => playbackStepSize(dayStep, { solar: true, speed: 0 }), RangeError);
});


test('playback frame scheduler consumes fixed steps and preserves the fractional remainder', () => {
  const result = consumePlaybackSteps(0.035, 0.01);
  assert.equal(result, 3);
});

test('playback frame scheduler retains backlog when the per-frame work budget is reached', () => {
  const result = consumePlaybackSteps(0.055, 0.01, 3);
  assert.equal(result, 3);
  const nextFrame = consumePlaybackSteps(0.025, 0.01, 3);
  assert.equal(nextFrame, 2);
});

test('playback frame scheduler rejects invalid accumulators, step sizes, and budgets', () => {
  assert.throws(() => consumePlaybackSteps(-1, 0.01), RangeError);
  assert.throws(() => consumePlaybackSteps(1, 0), RangeError);
  assert.throws(() => consumePlaybackSteps(1, 0.01, 0), RangeError);
});
