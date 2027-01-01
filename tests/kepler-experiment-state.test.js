import test from 'node:test';
import assert from 'node:assert/strict';
import { createKeplerExperimentState } from '../src/state/kepler-experiment-state.js';

test('Kepler experiment state provides the existing first-law defaults', () => {
  const state = createKeplerExperimentState();
  assert.deepEqual(state.firstLaw, {
    semiMajorAxisAu: 1,
    eccentricity: 0,
    orientationDeg: 0,
    periapsisAu: 1
  });
  assert.equal(state.trailSampleInterval, 1 / 365.25 / 500);
  assert.deepEqual(state.thirdLaw, { semiMajorAxisAu: 1, eccentricity: 0.2, centralMass: 1, satelliteMass: 3e-6, measurement: null });
  assert.equal(state.previewGuide, null);
});

test('Kepler experiment state provides isolated second-law history and defaults', () => {
  const state = createKeplerExperimentState();
  assert.deepEqual(state.secondLaw, {
    sweepHistory: [],
    sweepStartTime: 0,
    sectorDuration: 0,
    theoreticalArealVelocity: 0,
    experiment: { radiusAu: 1, speedRatio: 0.8 }
  });
  const other = createKeplerExperimentState();
  state.secondLaw.sweepHistory.push({ time: 1, x: 2, y: 3 });
  state.secondLaw.experiment.radiusAu = 2;
  assert.deepEqual(other.secondLaw.sweepHistory, []);
  assert.equal(other.secondLaw.experiment.radiusAu, 1);
});
