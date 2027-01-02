import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAVITATIONAL_CONSTANT,
  calculateCavendishExperiment,
  renderCavendishDiagram
} from '../src/workspaces/cavendish.js';

test('oscillation period determines the torsion constant', () => {
  const profile = calculateCavendishExperiment();
  const expected = 4 * Math.PI ** 2 * profile.momentOfInertiaKgM2 /
    profile.oscillationPeriodS ** 2;
  assert.ok(Math.abs(profile.torsionConstant / expected - 1) < 1e-12);
});

test('ideal torsion balance predicts deflection from gravitational torque', () => {
  const profile = calculateCavendishExperiment();
  assert.ok(profile.forcePerPair > 0);
  assert.ok(Math.abs(profile.totalTorque / (2 * profile.forcePerPair * profile.armLengthM) - 1) < 1e-12);
  assert.ok(Math.abs(profile.predictedDeflectionRad -
    profile.totalTorque / profile.torsionConstant) < 1e-12);
});

test('measured deflection recovers the reference gravitational constant', () => {
  const baseline = calculateCavendishExperiment();
  const measured = calculateCavendishExperiment({
    ...baseline,
    deflectionMrad: baseline.predictedDeflectionMrad
  });
  assert.ok(Math.abs(measured.inferredG / GRAVITATIONAL_CONSTANT - 1) < 1e-12);
  assert.ok(Math.abs(measured.relativeErrorPercent) < 1e-10);
});

test('inferred G scales with observed angle and inverse torsion stiffness', () => {
  const baseline = calculateCavendishExperiment();
  const doubleAngle = calculateCavendishExperiment({
    ...baseline, deflectionMrad: baseline.deflectionMrad * 2
  });
  assert.ok(Math.abs(doubleAngle.inferredG / baseline.inferredG - 2) < 1e-12);
});

test('Cavendish experiment rejects non-positive and unsupported parameters', () => {
  assert.throws(() => calculateCavendishExperiment({ sourceMassKg: 0 }), RangeError);
  assert.throws(() => calculateCavendishExperiment({ oscillationPeriodS: -1 }), RangeError);
  assert.throws(() => calculateCavendishExperiment({ centerDistanceM: 3 }), RangeError);
});

test('Cavendish diagram renders accessible torsion-balance visualization', () => {
  const svg = renderCavendishDiagram(calculateCavendishExperiment());
  assert.match(svg, /卡文迪许扭秤俯视示意图/);
  assert.match(svg, /大质量 M/);
  assert.match(svg, /小球 m/);
});

test('Cavendish lab is linked from the Newton knowledge groups with a complete guide', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync('newton/cavendish/index.html', 'utf8');
  const hub = readFileSync('newton/index.html', 'utf8');
  assert.match(hub, /href="\.\/cavendish\//);
  assert.match(hub, /卡文迪许实验/);
  assert.match(page, /initCavendishWorkspace/);
  assert.match(page, /先读懂实验/);
  assert.match(page, /扭转常量/);
  assert.match(page, /反推出万有引力常量/);
  assert.match(page, /模型边界/);
});
