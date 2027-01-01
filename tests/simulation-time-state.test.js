import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSimulationTimeState,
  cloneSimulationTimeState,
  restoreSimulationTimeState,
  simulationDateAtTime,
  simulationTimeAtDate
} from '../src/state/simulation-time-state.js';

const epoch = new Date('2025-01-01T00:00:00.000Z');

test('simulation time state starts without a calendar epoch', () => {
  assert.deepEqual(createSimulationTimeState(), { epoch: null });
});

test('simulation time state copies valid epochs instead of sharing Date objects', () => {
  const state = createSimulationTimeState(epoch);
  assert.notEqual(state.epoch, epoch);
  assert.equal(state.epoch.getTime(), epoch.getTime());
  assert.throws(() => createSimulationTimeState(new Date('invalid')), TypeError);
});

test('simulation time state can be cloned and restored independently', () => {
  const state = createSimulationTimeState(epoch);
  const saved = cloneSimulationTimeState(state);
  state.epoch = null;
  restoreSimulationTimeState(state, saved);
  assert.equal(state.epoch.getTime(), epoch.getTime());
  assert.notEqual(state.epoch, saved.epoch);
});

test('calendar dates convert to simulation years and back consistently', () => {
  assert.equal(simulationDateAtTime(epoch, 0), '2025-01-01');
  assert.equal(simulationDateAtTime(epoch, 1), '2026-01-01');
  assert.equal(simulationTimeAtDate(epoch, '2026-01-01'), 365 / 365.25);
  assert.equal(simulationTimeAtDate(epoch, '2024-12-31'), -1 / 365.25);
});

test('calendar conversion rejects invalid inputs', () => {
  assert.ok(Number.isNaN(simulationTimeAtDate(null, '2025-01-01')));
  assert.ok(Number.isNaN(simulationTimeAtDate(epoch, 'not-a-date')));
  assert.throws(() => simulationDateAtTime(null, 1), RangeError);
  assert.throws(() => simulationDateAtTime(epoch, Number.NaN), RangeError);
});
