import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCircularOrbitState, calculateCircularOrbitalVelocity, classifyCircularOrbitRegime } from '../src/experiments/circular-orbit-velocity.js';

test('Earth-like reference circular speed is approximately 2π AU/year', () => {
  const result = calculateCircularOrbitalVelocity();
  assert.ok(Math.abs(result.circularSpeedAuPerYear - 2 * Math.PI) < 1e-5);
  assert.ok(Math.abs(result.escapeSpeedAuPerYear / result.circularSpeedAuPerYear - Math.SQRT2) < 1e-12);
});

test('circular orbit state is barycentric and has the requested relative speed', () => {
  const state = buildCircularOrbitState({ centralMass: 2, radiusAu: 1.5 });
  const central = state.bodies.find(body => body.id === 'central-star');
  const satellite = state.bodies.find(body => body.id === 'test-planet');
  const totalMass = central.mass + satellite.mass;
  assert.ok(Math.abs(central.mass * central.x + satellite.mass * satellite.x) < 1e-12);
  assert.ok(Math.abs(Math.hypot(satellite.vx - central.vx, satellite.vy - central.vy) - state.theory.circularSpeedAuPerYear) < 1e-10);
  assert.ok(Math.abs(central.mass * central.vy + satellite.mass * satellite.vy) < 1e-12);
  assert.ok(totalMass > 0);
});

test('speed regimes distinguish circular, bound ellipse and escape', () => {
  assert.equal(classifyCircularOrbitRegime(1), 'circular');
  assert.equal(classifyCircularOrbitRegime(0.8), 'elliptical-slower');
  assert.equal(classifyCircularOrbitRegime(1.2), 'elliptical-faster');
  assert.equal(classifyCircularOrbitRegime(Math.SQRT2), 'parabolic');
  assert.equal(classifyCircularOrbitRegime(1.4142, 5e-5), 'parabolic');
  assert.equal(classifyCircularOrbitRegime(1.6), 'hyperbolic');
});

test('invalid physical parameters are rejected', () => {
  assert.throws(() => calculateCircularOrbitalVelocity({ radiusAu: 0 }), RangeError);
  assert.throws(() => buildCircularOrbitState({ speedRatio: 0 }), RangeError);
});
