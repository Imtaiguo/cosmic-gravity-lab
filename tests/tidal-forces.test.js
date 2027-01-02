import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTidalProfile, calculateDisruptionState } from '../src/workspaces/tidal-forces.js';

test('tidal differential acceleration is positive and increases as separation shrinks', () => {
  const near = calculateTidalProfile({ distancePrimaryRadii: 2.5 });
  const far = calculateTidalProfile({ distancePrimaryRadii: 5 });
  assert.ok(near.nearDifferential > 0);
  assert.ok(near.farDifferential > 0);
  assert.ok(near.tidalDifferentialAcrossDiameter > far.tidalDifferentialAcrossDiameter);
  assert.ok(near.tidalToSelfGravity > far.tidalToSelfGravity);
});

test('fluid Roche limit is outside the rigid-body estimate for the same densities', () => {
  const profile = calculateTidalProfile();
  assert.ok(profile.rocheFluidRadii > profile.rocheRigidRadii);
  assert.ok(profile.rocheRigidRadii > 0);
});

test('Roche limits respond to the density ratio', () => {
  const denseSatellite = calculateTidalProfile({ satelliteDensity: 6 });
  const lightSatellite = calculateTidalProfile({ satelliteDensity: 1.5 });
  assert.ok(denseSatellite.rocheFluidRadii < lightSatellite.rocheFluidRadii);
});

test('satellite radius changes differential acceleration but not the classical Roche estimate', () => {
  const small = calculateTidalProfile({ satelliteRadiusKm: 50 });
  const large = calculateTidalProfile({ satelliteRadiusKm: 200 });
  assert.ok(large.nearDifferential > small.nearDifferential);
  assert.ok(Math.abs(large.rocheFluidRadii - small.rocheFluidRadii) < 1e-12);
});

test('invalid parameters and overlapping bodies are rejected', () => {
  assert.throws(() => calculateTidalProfile({ primaryMassEarth: 0 }), RangeError);
  assert.throws(() => calculateTidalProfile({ satelliteDensity: -1 }), RangeError);
  assert.throws(() => calculateTidalProfile({ distancePrimaryRadii: 1 }), RangeError);
});

test('Newton tidal experiment is a standalone fourth scene', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync('newton/tidal-forces/index.html', 'utf8');
  const hub = readFileSync('newton/index.html', 'utf8');
  assert.match(hub, /href="\.\/tidal-forces\//);
  assert.match(hub, /潮汐力与洛希极限实验/);
  assert.match(page, /initTidalForcesWorkspace/);
  assert.match(page, /id="tide-diagram"/);
  assert.match(page, /id="tide-curve"/);
  assert.doesNotMatch(page, /id="inverse-square-panel"|id="circular-orbit-panel"|id="energy-chart"/);
});

test('tidal disruption stages progress continuously toward the rigid Roche region', () => {
  const distant = calculateDisruptionState(calculateTidalProfile({ distancePrimaryRadii: 6 }));
  const near = calculateDisruptionState(calculateTidalProfile({ distancePrimaryRadii: 2 }));
  const deep = calculateDisruptionState(calculateTidalProfile({ distancePrimaryRadii: 1.4 }));
  assert.equal(distant.stage, 'stable');
  assert.ok(near.progress > distant.progress);
  assert.ok(deep.progress > near.progress);
  assert.equal(deep.stage, 'debris');
  assert.ok(deep.progress <= 1 && deep.progress >= 0);
});

test('tidal page exposes approach, reset, stage and accessible progress controls', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync('newton/tidal-forces/index.html', 'utf8');
  assert.match(page, /id="tide-approach"/);
  assert.match(page, /id="tide-reset"/);
  assert.match(page, /id="tide-disruption-stage"/);
  assert.match(page, /id="tide-disruption-meter"[^>]*role="progressbar"/);
});
