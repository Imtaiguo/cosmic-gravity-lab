import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateShellTheoremProfile,
  renderShellTheoremDiagram,
  renderShellTheoremCurve
} from '../src/workspaces/shell-theorem.js';

test('uniform solid sphere gravity grows linearly with radius inside', () => {
  const center = calculateShellTheoremProfile({ bodyType: 'solid', radiusRatio: 0 });
  const half = calculateShellTheoremProfile({ bodyType: 'solid', radiusRatio: 0.5 });
  const surface = calculateShellTheoremProfile({ bodyType: 'solid', radiusRatio: 1 });
  assert.equal(center.gravity, 0);
  assert.ok(Math.abs(half.normalizedGravity - 0.5) < 1e-12);
  assert.ok(Math.abs(surface.normalizedGravity - 1) < 1e-12);
  assert.ok(Math.abs(half.enclosedMassFraction - 0.125) < 1e-12);
});

test('outside a spherical body its field equals that of a point mass at the centre', () => {
  for (const bodyType of ['solid', 'shell']) {
    const profile = calculateShellTheoremProfile({ bodyType, radiusRatio: 2 });
    assert.ok(Math.abs(profile.normalizedGravity - 0.25) < 1e-12);
    assert.equal(profile.enclosedMassFraction, 1);
  }
  const solid = calculateShellTheoremProfile({ bodyType: 'solid', radiusRatio: 1.7 });
  const shell = calculateShellTheoremProfile({ bodyType: 'shell', radiusRatio: 1.7 });
  assert.equal(solid.gravity, shell.gravity);
});

test('ideal thin spherical shell has zero net gravity everywhere inside', () => {
  for (const radiusRatio of [0, 0.2, 0.5, 0.99]) {
    const profile = calculateShellTheoremProfile({ bodyType: 'shell', radiusRatio });
    assert.equal(profile.gravity, 0);
    assert.equal(profile.normalizedGravity, 0);
    assert.equal(profile.enclosedMassFraction, 0);
  }
});

test('gravity scales with mass and inverse square of body radius at a fixed radius ratio', () => {
  const baseline = calculateShellTheoremProfile({ massEarth: 1, radiusEarth: 1, radiusRatio: 1.5 });
  const doubleMass = calculateShellTheoremProfile({ massEarth: 2, radiusEarth: 1, radiusRatio: 1.5 });
  const doubleRadius = calculateShellTheoremProfile({ massEarth: 1, radiusEarth: 2, radiusRatio: 1.5 });
  assert.ok(Math.abs(doubleMass.gravity / baseline.gravity - 2) < 1e-12);
  assert.ok(Math.abs(doubleRadius.gravity / baseline.gravity - 0.25) < 1e-12);
});

test('shell theorem rejects unsupported distributions and invalid parameters', () => {
  assert.throws(() => calculateShellTheoremProfile({ bodyType: 'disk' }), RangeError);
  assert.throws(() => calculateShellTheoremProfile({ massEarth: 0 }), RangeError);
  assert.throws(() => calculateShellTheoremProfile({ radiusRatio: -0.1 }), RangeError);
  assert.throws(() => calculateShellTheoremProfile({ radiusRatio: 3.1 }), RangeError);
});

test('shell theorem diagram and curve render accessible SVG visualizations', () => {
  const profile = calculateShellTheoremProfile({ bodyType: 'shell', radiusRatio: 0.5 });
  assert.match(renderShellTheoremDiagram(profile), /球形天体剖面/);
  assert.match(renderShellTheoremCurve(profile), /引力强度随探测器距球心距离变化/);
  assert.match(renderShellTheoremCurve(profile), /<path/);
});

test('Newton shell theorem is a standalone seventh scene with a complete guide', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync('newton/shell-theorem/index.html', 'utf8');
  const hub = readFileSync('newton/index.html', 'utf8');
  assert.match(hub, /href="\.\/shell-theorem\//);
  assert.match(hub, /牛顿壳层定理实验/);
  assert.match(page, /initShellTheoremWorkspace/);
  assert.match(page, /先读懂实验/);
  assert.match(page, /实心球内部/);
  assert.match(page, /理想薄球壳内部/);
  assert.match(page, /完成探究/);
  assert.match(page, /shell-probe-radius/);
  assert.doesNotMatch(page, /id="inverse-square-panel"|id="circular-orbit-panel"|id="energy-chart"/);
});
