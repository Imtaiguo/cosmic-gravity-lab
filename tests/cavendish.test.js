import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAVITATIONAL_CONSTANT,
  calculateCavendishExperiment,
  calculateDampedTorsionAngle,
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

test('damped torsion response starts at the old equilibrium and settles at the new one', () => {
  const initial = -0.02;
  const target = 0.02;
  const atStart = calculateDampedTorsionAngle({
    initialAngleRad: initial, targetAngleRad: target,
    timeSeconds: 0, oscillationPeriodS: 600
  });
  const afterManyPeriods = calculateDampedTorsionAngle({
    initialAngleRad: initial, targetAngleRad: target,
    timeSeconds: 12000, oscillationPeriodS: 600
  });
  assert.equal(atStart, initial);
  assert.ok(Math.abs(afterManyPeriods - target) < 1e-6);
});

test('damped torsion response rejects invalid time and damping values', () => {
  assert.throws(() => calculateDampedTorsionAngle({ timeSeconds: -1 }), RangeError);
  assert.throws(() => calculateDampedTorsionAngle({ dampingRatio: 1 }), RangeError);
});

test('torsion balance diagram exposes independently movable source masses and arm', () => {
  const profile = calculateCavendishExperiment();
  const normal = renderCavendishDiagram(profile, { sourceSide: 1, visualAngleRad: 0.04 });
  const reversed = renderCavendishDiagram(profile, { sourceSide: -1, visualAngleRad: -0.04 });
  assert.match(normal, /id="cav-source-pair" transform="rotate\(0 260 168\)"/);
  assert.match(reversed, /id="cav-source-pair" transform="rotate\(180 260 168\)"/);
  assert.match(normal, /id="cav-arm-moving"/);
});


test('source-mass labels remain upright when the masses switch sides', () => {
  const profile = calculateCavendishExperiment();
  const normal = renderCavendishDiagram(profile, { sourceSide: 1 });
  const reversed = renderCavendishDiagram(profile, { sourceSide: -1 });
  assert.match(normal, /transform="rotate\(0 148 47\)"/);
  assert.match(normal, /transform="rotate\(0 372 292\)"/);
  assert.match(reversed, /transform="rotate\(180 148 47\)"/);
  assert.match(reversed, /transform="rotate\(180 372 292\)"/);
});


test('source-mass labels are positioned independently and remain upright in both orientations', () => {
  const profile = calculateCavendishExperiment();
  const normal = renderCavendishDiagram(profile, { sourceSide: 1 });
  const reversed = renderCavendishDiagram(profile, { sourceSide: -1 });
  assert.match(normal, /<text x="148" y="47"[^>]*>大质量 M<\/text>/);
  assert.match(normal, /<text x="372" y="292"[^>]*>大质量 M<\/text>/);
  assert.match(reversed, /<text x="372" y="219"[^>]*>大质量 M<\/text>/);
  assert.match(reversed, /<text x="148" y="47"[^>]*>大质量 M<\/text>/);
  assert.doesNotMatch(reversed, /transform="rotate\(180/);
});
