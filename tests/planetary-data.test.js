import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlanetaryReadout, planetaryData, AU_TO_KM, JULIAN_YEAR_SECONDS } from '../src/data/planetary-data.js';

test('provides reference data for the Sun and all eight planets', () => {
  assert.equal(Object.keys(planetaryData).length, 9);
  for (const id of ['sun','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']) {
    const info = buildPlanetaryReadout(id);
    assert.ok(info, id);
    for (const key of ['massKg','radiusKm','densityGcm3','gravityMs2','escapeVelocityKms','rotationDays']) {
      assert.ok(Number.isFinite(info[key]) && info[key] !== 0, id + ' ' + key);
    }
  }
});

test('derives live heliocentric distance and speed from the current simulated state', () => {
  const sun = { x:0, y:0, z:0, vx:0, vy:0, vz:0 };
  const earth = { x:1, y:0, z:0, vx:0, vy:2*Math.PI, vz:0 };
  const info = buildPlanetaryReadout('earth', earth, sun);
  assert.equal(info.distanceAu, 1);
  assert.ok(Math.abs(info.speedKms - 2*Math.PI*AU_TO_KM/JULIAN_YEAR_SECONDS) < 1e-10);
});

test('returns no catalog entry for arbitrary user-created bodies', () => {
  assert.equal(buildPlanetaryReadout('custom-body'), null);
});
