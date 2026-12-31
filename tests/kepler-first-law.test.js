import test from 'node:test';
import assert from 'node:assert/strict';
import { GravitySystem } from '../src/physics/system.js';
import { buildKeplerInitialState, calculateKeplerElements } from '../src/experiments/kepler-first-law.js';

const make = options => {
  const state = buildKeplerInitialState(options);
  return { state, system: new GravitySystem(state), elements: calculateKeplerElements(state.bodies, state.G) };
};

test('circular initial speed produces a circular one-AU orbit and one-year period', () => {
  const { elements } = make({ speedRatio: 1 });
  assert.equal(elements.type, 'circular');
  assert.ok(Math.abs(elements.eccentricity) < 1e-10);
  assert.ok(Math.abs(elements.semiMajorAxis - 1) < 1e-10);
  assert.ok(Math.abs(elements.periodYears - 1) < 2e-6);
});

test('sub-circular tangential speed produces an ellipse beginning at periapsis', () => {
  const { elements } = make({ speedRatio: 0.8 });
  assert.equal(elements.type, 'elliptical');
  assert.ok(Math.abs(elements.eccentricity - 0.36) < 1e-8);
  assert.ok(elements.periapsis < 1);
  assert.ok(Math.abs(elements.apoapsis - 1) < 1e-8);
  assert.ok(elements.periodYears > 0.6 && elements.periodYears < 0.7);
});

test('escape speed produces a parabolic trajectory', () => {
  const { elements } = make({ speedRatio: Math.SQRT2 });
  assert.equal(elements.type, 'parabolic');
  assert.equal(elements.semiMajorAxis, null);
  assert.equal(elements.periodYears, null);
  assert.ok(Math.abs(elements.eccentricity - 1) < 1e-8);
});

test('super-escape speed produces a hyperbolic trajectory', () => {
  const { elements } = make({ speedRatio: 1.6 });
  assert.equal(elements.type, 'hyperbolic');
  assert.ok(elements.eccentricity > 1);
  assert.ok(elements.semiMajorAxis < 0);
  assert.equal(elements.apoapsis, null);
  assert.equal(elements.periodYears, null);
});

test('initial conditions preserve the two-body barycentre and total momentum', () => {
  const { state } = make({ speedRatio: 0.9, flightPathAngleDeg: 12 });
  const [star, planet] = state.bodies;
  const mass = star.mass + planet.mass;
  assert.ok(Math.abs(star.mass * star.x + planet.mass * planet.x) < 1e-14);
  assert.ok(Math.abs(star.mass * star.vx + planet.mass * planet.vx) < 1e-14);
  assert.ok(Math.abs(star.mass * star.vy + planet.mass * planet.vy) < 1e-14);
  assert.ok(mass > 1);
});

test('Velocity-Verlet keeps orbital energy and angular momentum bounded over one orbit', () => {
  const { system } = make({ speedRatio: 1 });
  const initial = system.diagnostics();
  const steps = 4000;
  for (let i = 0; i < steps; i++) system.step(1 / steps);
  const final = system.diagnostics();
  assert.ok(Math.abs((final.total - initial.total) / initial.total) < 1e-8);
  assert.ok(Math.abs((final.angularMomentum - initial.angularMomentum) / initial.angularMomentum) < 1e-8);
});

test('invalid parameters are rejected', () => {
  assert.throws(() => buildKeplerInitialState({ centralMass: 0 }), RangeError);
  assert.throws(() => buildKeplerInitialState({ flightPathAngleDeg: 90 }), RangeError);
});
