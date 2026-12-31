import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceSimulation } from '../src/view/time-control.js';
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
