import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateKeplerThirdLaw, buildKeplerThirdLawTable, createKeplerPeriodMeasurement, advanceKeplerPeriodMeasurement } from '../src/experiments/kepler-third-law.js';
import { resolveSceneTransition } from '../src/workspaces/scene-transition.js';
import { initKeplerThirdLawWorkspace } from '../src/workspaces/kepler-third-law.js';

const G = 4 * Math.PI ** 2;
const closeTo = (actual, expected, tolerance = 1e-10) => {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`);
};

test('Kepler third law gives one Julian year for a one-AU orbit around one solar mass', () => {
  const result = calculateKeplerThirdLaw({ semiMajorAxisAu: 1, centralMass: 1, satelliteMass: 1e-12, G });
  closeTo(result.periodYears, 1);
  closeTo(result.ratio, 1);
  closeTo(result.theoreticalRatio, 1);
  closeTo(result.relativeError, 0);
});

test('orbital period scales with the three-halves power of semi-major axis', () => {
  const oneAu = calculateKeplerThirdLaw({ semiMajorAxisAu: 1, satelliteMass: 1e-12, G });
  const twoAu = calculateKeplerThirdLaw({ semiMajorAxisAu: 2, satelliteMass: 1e-12, G });
  closeTo(twoAu.periodYears / oneAu.periodYears, Math.sqrt(8));
  closeTo(twoAu.ratio, oneAu.ratio);
});

test('a larger central mass shortens the period while preserving the two-body ratio', () => {
  const oneMass = calculateKeplerThirdLaw({ semiMajorAxisAu: 1, centralMass: 1, satelliteMass: 1e-12, G });
  const twoMass = calculateKeplerThirdLaw({ semiMajorAxisAu: 1, centralMass: 2, satelliteMass: 1e-12, G });
  closeTo(twoMass.periodYears / oneMass.periodYears, Math.sqrt((1 + 1e-12) / (2 + 1e-12)));
  closeTo(oneMass.ratio, oneMass.theoreticalRatio);
  closeTo(twoMass.ratio, twoMass.theoreticalRatio);
  assert.notEqual(oneMass.ratio, twoMass.ratio);
});

test('third-law comparison table contains consistent values for every requested orbit', () => {
  const rows = buildKeplerThirdLawTable({ axesAu: [0.5, 1, 2, 4], centralMass: 1, satelliteMass: 1e-12, G });
  assert.deepEqual(rows.map(row => row.semiMajorAxisAu), [0.5, 1, 2, 4]);
  for (const row of rows) closeTo(row.ratio, 1);
  closeTo(rows[3].periodYears / rows[1].periodYears, 8);
});

test('third-law calculation rejects non-physical inputs and malformed comparison axes', () => {
  assert.throws(() => calculateKeplerThirdLaw({ semiMajorAxisAu: 0 }), RangeError);
  assert.throws(() => calculateKeplerThirdLaw({ centralMass: -1 }), RangeError);
  assert.throws(() => buildKeplerThirdLawTable({ axesAu: [] }), RangeError);
  assert.throws(() => buildKeplerThirdLawTable({ axesAu: [1, Number.NaN] }), RangeError);
});

test('Kepler workspace resolves the third-law scene independently', () => {
  const registry = { kepler3: { name: 'Kepler III', bodies: [] } };
  assert.deepEqual(resolveSceneTransition('kepler3', registry), {
    type: 'kepler-third-law', sceneKey: 'kepler3'
  });
});

test('numerical period measurement detects one complete revolution across the angle wrap', () => {
  let measurement = createKeplerPeriodMeasurement({ startTime: 0, x: 1, y: 0 });
  for (let index = 1; index <= 1000; index += 1) {
    const time = index / 1000;
    const angle = 2 * Math.PI * time;
    measurement = advanceKeplerPeriodMeasurement(measurement, {
      time, x: Math.cos(angle), y: Math.sin(angle)
    });
  }
  closeTo(measurement.measuredPeriodYears, 1, 1e-12);
  assert.equal(measurement.measuredPeriodYears, 1);
});

test('numerical period tracker ignores duplicate or backwards timestamps and rejects invalid samples', () => {
  const measurement = createKeplerPeriodMeasurement({ startTime: 2, x: 1, y: 0 });
  assert.equal(advanceKeplerPeriodMeasurement(measurement, { time: 2, x: 1, y: 0 }), measurement);
  assert.equal(advanceKeplerPeriodMeasurement(measurement, { time: 1, x: 1, y: 0 }), measurement);
  assert.throws(() => createKeplerPeriodMeasurement({ x: 0, y: 0 }), RangeError);
  assert.throws(() => advanceKeplerPeriodMeasurement(measurement, { time: 3, x: 0, y: 0 }), TypeError);
});

test('third-law calculations support central masses from 0.1 to 100 solar masses', () => {
  const lowMass = calculateKeplerThirdLaw({ semiMajorAxisAu: 1, centralMass: 0.1, satelliteMass: 3e-6, G });
  const highMass = calculateKeplerThirdLaw({ semiMajorAxisAu: 1, centralMass: 100, satelliteMass: 3e-6, G });
  assert.ok(lowMass.periodYears > highMass.periodYears);
  closeTo(lowMass.periodYears / highMass.periodYears,
    Math.sqrt((100 + 3e-6) / (0.1 + 3e-6)));
});

test('third-law mass slider and numeric input stay synchronized', () => {
  const ids = [
    'kepler3-axis', 'kepler3-axis-value',
    'kepler3-eccentricity', 'kepler3-eccentricity-value',
    'kepler3-central-mass', 'kepler3-central-mass-input',
    'kepler3-central-mass-value', 'kepler3-apply'
  ];
  const elements = Object.fromEntries(ids.map(id => [id, { value: '1', textContent: '', oninput: null, onclick: null }]));
  let appliedParameters = null;
  const applyControls = parameters => { appliedParameters = parameters; };
  initKeplerThirdLawWorkspace({ $: id => elements[id], applyControls });

  elements['kepler3-central-mass'].value = '12.5';
  elements['kepler3-central-mass'].oninput();
  assert.equal(elements['kepler3-central-mass-input'].value, '12.5');
  assert.equal(elements['kepler3-central-mass-value'].textContent, '12.5 M☉');

  elements['kepler3-central-mass-input'].value = '0.4';
  elements['kepler3-central-mass-input'].oninput();
  assert.equal(elements['kepler3-central-mass'].value, '0.4');
  assert.equal(elements['kepler3-central-mass-value'].textContent, '0.4 M☉');

  elements['kepler3-central-mass-input'].value = '0.123456';
  elements['kepler3-apply'].onclick();
  assert.equal(appliedParameters.centralMass, 0.123456,
    'applying parameters must use the exact numeric input, not the 0.1-step slider');

  elements['kepler3-central-mass-input'].value = '120';
  elements['kepler3-central-mass-input'].oninput();
  assert.equal(elements['kepler3-central-mass'].value, '0.4');
});
