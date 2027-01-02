import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROUTH_STABILITY_LIMIT,
  calculateLagrangePoints,
  calculateRotatingFrameAcceleration,
  effectivePotential
} from '../src/workspaces/lagrange-points.js';

test('the five Lagrange points are equilibrium locations in the rotating frame', () => {
  const system = calculateLagrangePoints(0.01215);
  for (const point of Object.values(system.points)) {
    const acceleration = calculateRotatingFrameAcceleration({ ...point, massRatio: system.massRatio });
    assert.ok(acceleration.magnitude < 1e-8, point.name + ' should be an equilibrium');
  }
});

test('L4 and L5 form equilateral triangles with the two primaries', () => {
  const system = calculateLagrangePoints(0.01215);
  for (const name of ['L4', 'L5']) {
    const point = system.points[name];
    const d1 = Math.hypot(point.x - system.primary1.x, point.y);
    const d2 = Math.hypot(point.x - system.primary2.x, point.y);
    assert.ok(Math.abs(d1 - 1) < 1e-12);
    assert.ok(Math.abs(d2 - 1) < 1e-12);
    assert.ok(Math.abs(Math.hypot(point.x - system.primary1.x, point.y) - Math.hypot(point.x - system.primary2.x, point.y)) < 1e-12);
  }
  assert.equal(system.points.L4.y, -system.points.L5.y);
});

test('collinear points occupy the expected intervals', () => {
  const system = calculateLagrangePoints(0.01215);
  assert.ok(system.primary1.x < system.points.L1.x && system.points.L1.x < system.primary2.x);
  assert.ok(system.points.L2.x > system.primary2.x);
  assert.ok(system.points.L3.x < system.primary1.x);
  assert.equal(system.points.L1.y, 0);
  assert.equal(system.points.L2.y, 0);
  assert.equal(system.points.L3.y, 0);
});

test('L4/L5 linear stability depends on the Routh mass-ratio threshold', () => {
  assert.ok(ROUTH_STABILITY_LIMIT > 0.038 && ROUTH_STABILITY_LIMIT < 0.039);
  assert.equal(calculateLagrangePoints(0.01215).points.L4.stability, 'conditionally-stable');
  assert.equal(calculateLagrangePoints(0.1).points.L5.stability, 'unstable');
});

test('effective potential and rotating-frame acceleration validate inputs', () => {
  assert.ok(Number.isFinite(effectivePotential({ x: 0, y: 0.5, massRatio: 0.01215 })));
  assert.throws(() => calculateLagrangePoints(0), RangeError);
  assert.throws(() => calculateLagrangePoints(0.6), RangeError);
  assert.throws(() => effectivePotential({ x: -0.01215, y: 0, massRatio: 0.01215 }), RangeError);
  assert.throws(() => calculateRotatingFrameAcceleration({ x: 0, y: 0, massRatio: -1 }), RangeError);
});

test('Newton Lagrange point investigation is a standalone sixth scene with a complete guide', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync('newton/lagrange-points/index.html', 'utf8');
  const hub = readFileSync('newton/index.html', 'utf8');
  assert.match(hub, /href="\.\/lagrange-points\//);
  assert.match(hub, /拉格朗日点与引力平衡实验/);
  assert.match(page, /initLagrangeWorkspace/);
  assert.match(page, /先读懂实验/);
  assert.match(page, /建议按顺序完成探究/);
  assert.match(page, /探究任务 A/);
  assert.match(page, /ROUTH|稳定条件/);
  assert.doesNotMatch(page, /id="inverse-square-panel"|id="assist-diagram"|id="energy-chart"/);
});
