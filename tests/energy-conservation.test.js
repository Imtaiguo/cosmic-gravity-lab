import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrbitalEnergyProfile } from '../src/workspaces/energy-conservation.js';

test('circular orbit keeps kinetic, potential and total specific energy constant', () => {
  const profile = calculateOrbitalEnergyProfile({ speedRatio: 1, phaseDegrees: 127 });
  assert.ok(Math.abs(profile.eccentricity) < 1e-12);
  assert.ok(Math.abs(profile.currentKinetic - 2 * Math.PI * Math.PI) < 1e-10);
  assert.ok(Math.abs(profile.currentPotential + 4 * Math.PI * Math.PI) < 1e-10);
  assert.ok(Math.abs(profile.currentTotal - profile.specificEnergy) < 1e-10);
  assert.ok(profile.samples.every(point => Math.abs(point.total - profile.specificEnergy) < 1e-10));
});

test('elliptical orbit starts at the configured radius and trades energy while conserving the total', () => {
  const slowerInitial = calculateOrbitalEnergyProfile({ speedRatio: 0.8, radiusAu: 1.7, phaseDegrees: 0 });
  assert.ok(Math.abs(slowerInitial.currentRadiusAu - 1.7) < 1e-10);
  const fasterInitial = calculateOrbitalEnergyProfile({ speedRatio: 1.2, radiusAu: 1.7, phaseDegrees: 0 });
  assert.ok(Math.abs(fasterInitial.currentRadiusAu - 1.7) < 1e-10);
  const periapsis = calculateOrbitalEnergyProfile({ speedRatio: 1.2, phaseDegrees: 0 });
  const apoapsis = calculateOrbitalEnergyProfile({ speedRatio: 1.2, phaseDegrees: 180 });
  assert.ok(periapsis.eccentricity > 0);
  assert.ok(periapsis.currentKinetic > apoapsis.currentKinetic);
  assert.ok(periapsis.currentPotential < apoapsis.currentPotential);
  assert.ok(Math.abs(periapsis.currentTotal - apoapsis.currentTotal) < 1e-10);
  assert.ok(Math.abs(periapsis.energyResidual) < 1e-10);
  assert.ok(Math.abs(apoapsis.energyResidual) < 1e-10);
});

test('changing central mass and initial radius scales the orbital energy consistently', () => {
  const baseline = calculateOrbitalEnergyProfile({ centralMass: 1, radiusAu: 1, speedRatio: 1.1 });
  const doubledMass = calculateOrbitalEnergyProfile({ centralMass: 2, radiusAu: 1, speedRatio: 1.1 });
  const doubledRadius = calculateOrbitalEnergyProfile({ centralMass: 1, radiusAu: 2, speedRatio: 1.1 });
  assert.ok(Math.abs(doubledMass.specificEnergy / baseline.specificEnergy - 2) < 1e-10);
  assert.ok(Math.abs(doubledRadius.specificEnergy / baseline.specificEnergy - 0.5) < 1e-10);
});

test('energy model rejects unbound or invalid parameters', () => {
  assert.throws(() => calculateOrbitalEnergyProfile({ speedRatio: Math.SQRT2 }), RangeError);
  assert.throws(() => calculateOrbitalEnergyProfile({ centralMass: 0 }), RangeError);
  assert.throws(() => calculateOrbitalEnergyProfile({ radiusAu: -1 }), RangeError);
  assert.throws(() => calculateOrbitalEnergyProfile({ phaseDegrees: NaN }), RangeError);
});

test('Newton energy-conservation experiment is an independent standalone page', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync('newton/energy-conservation/index.html', 'utf8');
  const hub = readFileSync('newton/index.html', 'utf8');
  assert.match(hub, /href="\.\/energy-conservation\//);
  assert.match(hub, /机械能守恒实验/);
  assert.match(page, /initEnergyConservationWorkspace/);
  assert.match(page, /id="energy-chart"/);
  assert.match(page, /id="energy-orbit-diagram"/);
  assert.doesNotMatch(page, /id="inverse-square-panel"|id="circular-orbit-panel"/);
  assert.match(page, /不需要运行轨道模拟器|解析计算|解析模型/);
});
