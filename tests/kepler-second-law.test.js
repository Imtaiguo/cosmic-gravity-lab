import test from 'node:test';
import assert from 'node:assert/strict';
import { GravitySystem } from '../src/physics/system.js';
import { buildKeplerInitialState, calculateKeplerElements } from '../src/experiments/kepler-first-law.js';
import {
  buildEqualTimeSectors,
  calculateInstantaneousArealVelocity,
  calculateSweptArea
} from '../src/experiments/kepler-second-law.js';

function relativePoint(system) {
  const central = system.bodies.find(body => body.id === 'central-star');
  const satellite = system.bodies.find(body => body.id === 'test-planet');
  return {
    time: system.time,
    x: satellite.x - central.x,
    y: satellite.y - central.y
  };
}

test('the swept-area helper calculates a triangle about the focus', () => {
  assert.equal(calculateSweptArea([
    { x: 2, y: 0 },
    { x: 2, y: 1 },
    { x: 0, y: 2 }
  ]), 3);
});


test('changing the initial radius scales the orbit while preserving its shape at a fixed speed ratio', () => {
  const inner = new GravitySystem(buildKeplerInitialState({ radiusAu: 0.5, speedRatio: 0.8 }));
  const outer = new GravitySystem(buildKeplerInitialState({ radiusAu: 2, speedRatio: 0.8 }));
  const innerElements = calculateKeplerElements(inner.bodies, inner.G);
  const outerElements = calculateKeplerElements(outer.bodies, outer.G);

  assert.ok(Math.abs(innerElements.eccentricity - outerElements.eccentricity) < 1e-12);
  assert.ok(Math.abs(outerElements.semiMajorAxis / innerElements.semiMajorAxis - 4) < 1e-10);
  assert.ok(Math.abs(outerElements.periodYears / innerElements.periodYears - 8) < 1e-10);
  assert.ok(Math.abs(outerElements.angularMomentum / innerElements.angularMomentum - 2) < 1e-10);
});

test('instantaneous areal velocity is half the relative specific angular momentum', () => {
  const state = buildKeplerInitialState({ speedRatio: 0.8 });
  const system = new GravitySystem(state);
  const initialRate = calculateInstantaneousArealVelocity(system.bodies);
  const elements = calculateKeplerElements(system.bodies, system.G);
  assert.ok(Math.abs(initialRate - elements.angularMomentum / 2) < 1e-12);

  const period = elements.periodYears;
  const steps = 4000;
  for (let i = 0; i < steps; i += 1) system.step(period / steps);
  const finalRate = calculateInstantaneousArealVelocity(system.bodies);
  assert.ok(Math.abs(finalRate - initialRate) / initialRate < 1e-10);
});

test('eight equal-time sectors have nearly equal swept areas over one elliptical orbit', () => {
  const system = new GravitySystem(buildKeplerInitialState({ speedRatio: 0.8 }));
  const period = calculateKeplerElements(system.bodies, system.G).periodYears;
  const steps = 8000;
  const history = [relativePoint(system)];
  for (let i = 0; i < steps; i += 1) {
    system.step(period / steps);
    history.push(relativePoint(system));
  }

  const sectors = buildEqualTimeSectors(history, {
    startTime: 0,
    endTime: system.time,
    sectorDuration: period / 8,
    maxSectors: 8
  });
  assert.equal(sectors.length, 8);
  const meanRate = sectors.reduce((sum, sector) => sum + sector.arealVelocity, 0) / sectors.length;
  for (const sector of sectors) {
    assert.ok(Math.abs(sector.duration - period / 8) < 1e-12);
    assert.ok(Math.abs(sector.arealVelocity - meanRate) / meanRate < 2e-5);
  }
});

test('only completed equal-time sectors are returned and recent history is capped', () => {
  const points = Array.from({ length: 21 }, (_, i) => ({
    time: i / 10,
    x: Math.cos(i / 10),
    y: Math.sin(i / 10)
  }));
  const sectors = buildEqualTimeSectors(points, {
    startTime: 0,
    endTime: 2,
    sectorDuration: 0.2,
    maxSectors: 4
  });
  assert.equal(sectors.length, 4);
  assert.deepEqual(sectors.map(sector => sector.index), [7, 8, 9, 10]);
  assert.equal(buildEqualTimeSectors(points, {
    startTime: 0,
    endTime: 0.19,
    sectorDuration: 0.2
  }).length, 0);
});

test('invalid sector settings and unordered history are rejected', () => {
  assert.throws(() => buildEqualTimeSectors([
    { time: 0, x: 1, y: 0 },
    { time: 1, x: 0, y: 1 }
  ], { startTime: 0, endTime: 1, sectorDuration: 0 }), RangeError);
  assert.throws(() => buildEqualTimeSectors([
    { time: 1, x: 1, y: 0 },
    { time: 0, x: 0, y: 1 }
  ], { startTime: 0, endTime: 1, sectorDuration: 0.5 }), TypeError);
});
