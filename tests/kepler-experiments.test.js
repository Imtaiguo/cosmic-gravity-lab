import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildKeplerInitialState,
  buildKeplerStateFromElements,
  calculateKeplerElements,
  calculateKeplerViewTransform,
  calculateKeplerConicGuide
} from '../src/experiments/kepler-first-law.js';
import {
  calculateInstantaneousArealVelocity,
  buildEqualTimeSectors
} from '../src/experiments/kepler-second-law.js';

const closeTo = (actual, expected, tolerance, message) => {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    message || `expected ${actual} to be within ${tolerance} of ${expected}`);
};

test('Kepler first-law presets produce the intended conic classifications', () => {
  const cases = [
    [1, 'circular'],
    [0.8, 'elliptical'],
    [Math.SQRT2, 'parabolic'],
    [1.6, 'hyperbolic']
  ];

  for (const [speedRatio, expectedType] of cases) {
    const state = buildKeplerInitialState({ speedRatio, flightPathAngleDeg: 0 });
    const elements = calculateKeplerElements(state.bodies, state.G);
    assert.equal(elements.type, expectedType, `speed ratio ${speedRatio}`);
  }
});

test('Kepler first-law controls change orbital shape through physical initial conditions', () => {
  const circular = buildKeplerInitialState({ speedRatio: 1, flightPathAngleDeg: 0 });
  const elliptical = buildKeplerInitialState({ speedRatio: 0.8, flightPathAngleDeg: 0 });
  const angled = buildKeplerInitialState({ speedRatio: 0.8, flightPathAngleDeg: 20 });

  const circularElements = calculateKeplerElements(circular.bodies, circular.G);
  const ellipticalElements = calculateKeplerElements(elliptical.bodies, elliptical.G);
  const angledElements = calculateKeplerElements(angled.bodies, angled.G);

  assert.ok(circularElements.eccentricity < 1e-5);
  closeTo(ellipticalElements.eccentricity, 1 - 0.8 ** 2, 1e-10);
  assert.notEqual(angledElements.eccentricity, ellipticalElements.eccentricity);
  assert.notDeepEqual(
    angled.bodies.find(body => body.id === 'test-planet').vx,
    elliptical.bodies.find(body => body.id === 'test-planet').vx
  );
});

test('Kepler second-law radius and speed controls create bound orbits at the requested scale', () => {
  for (const radiusAu of [0.5, 1, 2.5, 5]) {
    const state = buildKeplerInitialState({ radiusAu, speedRatio: 0.8, flightPathAngleDeg: 0 });
    const elements = calculateKeplerElements(state.bodies, state.G);
    closeTo(elements.radius, radiusAu, 1e-12);
    closeTo(elements.apoapsis, radiusAu, 1e-10);
    closeTo(elements.eccentricity, 1 - 0.8 ** 2, 1e-10);
    assert.equal(elements.type, 'elliptical');
  }
});

test('instantaneous areal velocity is conserved for an ideal two-body Kepler state', () => {
  const state = buildKeplerInitialState({ radiusAu: 2, speedRatio: 0.8 });
  const initialRate = calculateInstantaneousArealVelocity(state.bodies);
  const elements = calculateKeplerElements(state.bodies, state.G);
  closeTo(initialRate, elements.angularMomentum / 2, 1e-12);
  assert.ok(initialRate > 0);
});

test('equal-time sectors have identical durations and nearly identical areas on a circular orbit', () => {
  const points = Array.from({ length: 2001 }, (_, index) => {
    const time = index / 2000;
    const angle = 2 * Math.PI * time;
    return { time, x: Math.cos(angle), y: Math.sin(angle) };
  });
  const sectors = buildEqualTimeSectors(points, {
    startTime: 0,
    endTime: 1,
    sectorDuration: 0.125,
    maxSectors: 8
  });

  assert.equal(sectors.length, 8);
  for (const sector of sectors) closeTo(sector.duration, 0.125, 1e-12);
  const rates = sectors.map(sector => sector.arealVelocity);
  const mean = rates.reduce((sum, value) => sum + value, 0) / rates.length;
  for (const rate of rates) closeTo(rate, mean, 2e-5);
});

test('Kepler second-law measurements reject malformed orbital histories', () => {
  assert.throws(() => buildEqualTimeSectors([{ time: 0, x: 1, y: 0 }, { time: 1, x: 0, y: 1 }], {
    startTime: 0, endTime: 1, sectorDuration: 0
  }), RangeError);
  assert.throws(() => calculateInstantaneousArealVelocity([]), TypeError);
});


test('Kepler conic guide is focus-centred and follows current orbital elements', async () => {
 const { calculateKeplerConicGuide } = await import('../src/experiments/kepler-first-law.js');
 const state=buildKeplerInitialState({speedRatio:0.8});const elements=calculateKeplerElements(state.bodies,state.G);const guide=calculateKeplerConicGuide(elements);
 assert.equal(guide.type,'elliptical');assert.equal(guide.points.length,241);
 closeTo(guide.secondFocus.x,-2*elements.semiMajorAxis*elements.eccentricityVector.x,1e-12);
 closeTo(guide.secondFocus.y,-2*elements.semiMajorAxis*elements.eccentricityVector.y,1e-12);
 const peri=guide.points.reduce((best,p)=>Math.hypot(p.x,p.y)<Math.hypot(best.x,best.y)?p:best);
 closeTo(Math.hypot(peri.x,peri.y),elements.periapsis,1e-8);
});

test('Kepler conic guide supports circular, parabolic and hyperbolic branches', async () => {
 const { calculateKeplerConicGuide } = await import('../src/experiments/kepler-first-law.js');
 for(const [speedRatio,type] of [[1,'circular'],[Math.SQRT2,'parabolic'],[1.6,'hyperbolic']]){
  const state=buildKeplerInitialState({speedRatio});const guide=calculateKeplerConicGuide(calculateKeplerElements(state.bodies,state.G));
  assert.equal(guide.type,type);assert.ok(guide.points.length>24);assert.ok(guide.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  if(type==='hyperbolic')assert.equal(guide.secondFocus,null);
 }
});


test('Kepler first-law view fitting fills the viewport and adapts to orbital size', () => {
  const state = buildKeplerInitialState({ speedRatio: 0.8 });
  const elements = calculateKeplerElements(state.bodies, state.G);
  const central = state.bodies.find(body => body.id === 'central-star');
  const fit = calculateKeplerViewTransform(elements, central, 1200, 700);
  const guide = calculateKeplerConicGuide(elements);
  const width = Math.max(...guide.points.map(point => point.x)) - Math.min(...guide.points.map(point => point.x));
  const height = Math.max(...guide.points.map(point => point.y)) - Math.min(...guide.points.map(point => point.y));
  assert.ok(width * fit.scale <= 1200 * 0.58);
  assert.ok(height * fit.scale <= 700 * 0.58);
  assert.ok(width * fit.scale >= 1200 * 0.35 || height * fit.scale >= 700 * 0.35);
  const largerState = buildKeplerInitialState({ radiusAu: 2, speedRatio: 0.8 });
  const largerElements = calculateKeplerElements(largerState.bodies, largerState.G);
  const largerFit = calculateKeplerViewTransform(largerElements, largerState.bodies[0], 1200, 700);
  closeTo(fit.scale / largerFit.scale, 2, 1e-8);
  assert.ok(Number.isFinite(fit.x) && Number.isFinite(fit.y) && fit.scale > 0);
});

test('editable orbital elements rebuild physically consistent ellipse, parabola and hyperbola states', () => {
 const ellipse=buildKeplerStateFromElements({semiMajorAxisAu:2,eccentricity:.4,orientationDeg:30});
 const ee=calculateKeplerElements(ellipse.bodies,ellipse.G);
 closeTo(ee.semiMajorAxis,2,1e-9);closeTo(ee.eccentricity,.4,1e-9);closeTo(ee.periapsis,1.2,1e-9);
 closeTo(Math.atan2(ee.eccentricityVector.y,ee.eccentricityVector.x)*180/Math.PI,30,1e-7);
 const parabola=buildKeplerStateFromElements({eccentricity:1,periapsisAu:.7});
 const pe=calculateKeplerElements(parabola.bodies,parabola.G);assert.equal(pe.type,'parabolic');closeTo(pe.periapsis,.7,1e-9);
 const hyperbola=buildKeplerStateFromElements({semiMajorAxisAu:-1.5,eccentricity:1.4});
 const he=calculateKeplerElements(hyperbola.bodies,hyperbola.G);assert.equal(he.type,'hyperbolic');closeTo(he.semiMajorAxis,-1.5,1e-8);closeTo(he.eccentricity,1.4,1e-8);
 assert.throws(()=>buildKeplerStateFromElements({semiMajorAxisAu:1,eccentricity:1.2}),RangeError);
});


test('open conic guides stop at a useful finite radius instead of flattening at infinity', () => {
  for (const [speedRatio, type] of [[Math.SQRT2, 'parabolic'], [1.6, 'hyperbolic']]) {
    const state = buildKeplerInitialState({ speedRatio });
    const elements = calculateKeplerElements(state.bodies, state.G);
    const guide = calculateKeplerConicGuide(elements);
    const radii = guide.points.map(point => Math.hypot(point.x, point.y));
    const minimumRadius = Math.min(...radii);
    const maximumRadius = Math.max(...radii);

    assert.equal(guide.type, type);
    closeTo(minimumRadius, elements.periapsis, 1e-8);
    closeTo(maximumRadius / elements.periapsis, 2, 1e-8);
    assert.ok(guide.points.length > 24);
    assert.ok(guide.points.some((point, index) => index > 1
      && Math.abs(point.y - guide.points[index - 1].y) > 1e-5));
  }
});


test('open-orbit auto-fit keeps the periapsis planet visibly separated from the central focus', () => {
  for (const [parameters, expectedType] of [
    [{ eccentricity: 1, periapsisAu: 3 }, 'parabolic'],
    [{ semiMajorAxisAu: -5, eccentricity: 1.25 }, 'hyperbolic']
  ]) {
    const state = buildKeplerStateFromElements(parameters);
    const elements = calculateKeplerElements(state.bodies, state.G);
    const central = state.bodies.find(body => body.id === 'central-star');
    const planet = state.bodies.find(body => body.id === 'test-planet');
    const fit = calculateKeplerViewTransform(elements, central, 1200, 700);
    const separationOnScreen = Math.hypot(planet.x - central.x, planet.y - central.y) * fit.scale;

    assert.equal(elements.type, expectedType);
    assert.ok(separationOnScreen >= 50,
      'periapsis separation should occupy a visible portion of the canvas');
  }
});


test('open-conic camera zooms in without changing the orbital guide geometry', () => {
  for (const parameters of [
    { eccentricity: 1, periapsisAu: 3 },
    { semiMajorAxisAu: -5, eccentricity: 1.25 }
  ]) {
    const state = buildKeplerStateFromElements(parameters);
    const elements = calculateKeplerElements(state.bodies, state.G);
    const central = state.bodies.find(body => body.id === 'central-star');
    const guide = calculateKeplerConicGuide(elements);
    const fit = calculateKeplerViewTransform(elements, central, 1200, 700);
    const baseFit = calculateKeplerViewTransform(elements, central, 1200, 700, { fillRatio: 0.58 / 1.6 });
    closeTo(fit.scale / baseFit.scale, 1.6, 1e-8);
    assert.equal(guide.points.length, calculateKeplerConicGuide(elements, { maxRadiusFactor: 2 }).points.length);
  }
});

test('escape velocity follows the inverse-square-root distance and square-root mass laws', async () => {
 const { calculateEscapeVelocity } = await import('../src/experiments/escape-velocity.js');
 const base = calculateEscapeVelocity({ centralMass: 1, radiusAu: 1 });
 const quadrupledMass = calculateEscapeVelocity({ centralMass: 4, radiusAu: 1 });
 const quadrupledRadius = calculateEscapeVelocity({ centralMass: 1, radiusAu: 4 });
 closeTo(quadrupledMass.speedAuPerYear / base.speedAuPerYear, Math.sqrt((4 + 3e-6) / (1 + 3e-6)), 1e-12);
 closeTo(quadrupledRadius.speedAuPerYear / base.speedAuPerYear, .5, 1e-12);
});

test('escape experiment classifies bound, parabolic and hyperbolic launch speeds', async () => {
 const { buildEscapeVelocityState, classifyEscapeRegime } = await import('../src/experiments/escape-velocity.js');
 for (const [ratio, expected] of [[.8, 'bound'], [1, 'parabolic'], [1.2, 'hyperbolic']]) {
  const state = buildEscapeVelocityState({ speedRatioToEscape: ratio });
  const elements = calculateKeplerElements(state.bodies, state.G);
  assert.equal(classifyEscapeRegime(elements.speed / elements.escapeSpeed, 2e-5), expected);
 }
});

test('escape experiment preserves the barycentre and rejects invalid parameters', async () => {
 const { buildEscapeVelocityState } = await import('../src/experiments/escape-velocity.js');
 const state = buildEscapeVelocityState({ centralMass: 2, radiusAu: 1.5, speedRatioToEscape: .9 });
 const [star, planet] = state.bodies;
 closeTo(star.mass * star.x + planet.mass * planet.x, 0, 1e-12);
 assert.throws(() => buildEscapeVelocityState({ speedRatioToEscape: 0 }), RangeError);
 assert.throws(() => buildEscapeVelocityState({ radiusAu: 0 }), RangeError);
});
