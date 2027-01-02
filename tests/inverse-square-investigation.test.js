import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateInverseSquareForce,
  buildInverseSquareCurve,
  compareInverseSquareTrials,
  initInverseSquareLawWorkspace
} from '../src/workspaces/inverse-square-law.js';

test('inverse-square force follows inverse-square distance scaling', () => {
  const base = calculateInverseSquareForce({ massA: 2, massB: 3, distanceAu: 1 });
  const doubled = calculateInverseSquareForce({ massA: 2, massB: 3, distanceAu: 2 });
  const tripled = calculateInverseSquareForce({ massA: 2, massB: 3, distanceAu: 3 });
  assert.ok(Math.abs(doubled / base - 0.25) < 1e-12);
  assert.ok(Math.abs(tripled / base - 1 / 9) < 1e-12);
});

test('inverse-square force is proportional to each mass', () => {
  const base = calculateInverseSquareForce({ massA: 1, massB: 2, distanceAu: 1 });
  const changed = calculateInverseSquareForce({ massA: 3, massB: 2, distanceAu: 1 });
  assert.equal(changed / base, 3);
});

test('curve contains requested number of intervals and decreases monotonically', () => {
  const curve = buildInverseSquareCurve({ minDistance: 1, maxDistance: 4, samples: 12 });
  assert.equal(curve.length, 13);
  assert.ok(curve.every((point, index) => index === 0 || point.force < curve[index - 1].force));
});

test('invalid physical inputs and curve ranges are rejected', () => {
  assert.throws(() => calculateInverseSquareForce({ massA: 0, massB: 1, distanceAu: 1 }), RangeError);
  assert.throws(() => calculateInverseSquareForce({ massA: 1, massB: 1, distanceAu: Infinity }), RangeError);
  assert.throws(() => buildInverseSquareCurve({ minDistance: 0, maxDistance: 2 }), RangeError);
});

test('trial comparison identifies controlled distance and mass investigations', () => {
  const baseline = { massA: 1, massB: 1, distanceAu: 1, force: calculateInverseSquareForce({ massA: 1, massB: 1, distanceAu: 1 }) };
  const farther = { massA: 1, massB: 1, distanceAu: 2, force: calculateInverseSquareForce({ massA: 1, massB: 1, distanceAu: 2 }) };
  const heavier = { massA: 2, massB: 1, distanceAu: 1, force: calculateInverseSquareForce({ massA: 2, massB: 1, distanceAu: 1 }) };
  assert.equal(compareInverseSquareTrials(baseline, farther).type, 'distance');
  assert.equal(compareInverseSquareTrials(baseline, farther).matches, true);
  assert.equal(compareInverseSquareTrials(baseline, heavier).type, 'mass');
  assert.equal(compareInverseSquareTrials(baseline, heavier).matches, true);
  assert.equal(compareInverseSquareTrials(baseline, { ...farther, massA: 2 }).type, 'uncontrolled');
});

test('investigation UI records trials and completes controlled-variable tasks', () => {
  const ids = [
    'inverse-mass-a','inverse-mass-b','inverse-distance','inverse-mass-a-value','inverse-mass-b-value',
    'inverse-distance-value','inverse-force','inverse-relative-force','inverse-distance-factor',
    'inverse-square-insight','inverse-square-chart','inverse-record-status','inverse-record-table',
    'inverse-investigation-analysis','inverse-distance-task','inverse-mass-task',
    'inverse-distance-task-state','inverse-mass-task-state','inverse-record-button','inverse-clear-records'
  ];
  const elements = Object.fromEntries(ids.map(id => [id, {
    value: id === 'inverse-mass-a' || id === 'inverse-mass-b' || id === 'inverse-distance' ? '1' : '',
    textContent: '', innerHTML: '', dataset: {},
    addEventListener(type, callback) { this['on' + type] = callback; }
  }]));
  const $ = id => elements[id];
  initInverseSquareLawWorkspace({ $ });
  elements['inverse-record-button'].onclick();
  elements['inverse-distance'].value = '2';
  elements['inverse-distance'].oninput();
  elements['inverse-record-button'].onclick();
  assert.equal(elements['inverse-distance-task'].dataset.complete, 'true');
  assert.equal(elements['inverse-distance-task-state'].textContent, '已完成');
  assert.match(elements['inverse-investigation-analysis'].textContent, /平方反比预测/);
  elements['inverse-mass-a'].value = '2';
  elements['inverse-mass-a'].oninput();
  elements['inverse-record-button'].onclick();
  assert.equal(elements['inverse-mass-task'].dataset.complete, 'true');
  elements['inverse-clear-records'].onclick();
  assert.match(elements['inverse-record-table'].innerHTML, /还没有实验记录/);
});


test('optional inverse-square initializer safely skips pages without its controls', () => {
  const elements = { 'inverse-mass-a': null, 'inverse-mass-b': null, 'inverse-distance': null };
  const $ = id => elements[id] ?? null;
  assert.doesNotThrow(() => initInverseSquareLawWorkspace({ $ }));
});
