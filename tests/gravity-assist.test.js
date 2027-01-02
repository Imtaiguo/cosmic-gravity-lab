import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGravityAssist } from '../src/workspaces/gravity-assist.js';

test('ideal flyby preserves asymptotic speed in the planet frame', () => {
  const profile = calculateGravityAssist();
  assert.ok(Math.abs(profile.planetFrameIncomingSpeed - profile.planetFrameOutgoingSpeed) < 1e-10);
  assert.ok(profile.deflectionDeg > 0 && profile.deflectionDeg < 180);
  assert.ok(profile.periapsisKm > 11.2 * 6371);
});

test('heliocentric energy can increase or decrease with encounter geometry', () => {
  const gain = calculateGravityAssist({ incomingAngleDeg: -150, flybySide: 1 });
  const loss = calculateGravityAssist({ incomingAngleDeg: -30, flybySide: 1 });
  assert.equal(gain.energyExchange, 'gain');
  assert.equal(loss.energyExchange, 'loss');
  assert.ok(gain.specificEnergyChange > 0);
  assert.ok(loss.specificEnergyChange < 0);
});

test('closer and more massive flybys produce stronger deflection', () => {
  const distant = calculateGravityAssist({ periapsisPlanetRadii: 5 });
  const close = calculateGravityAssist({ periapsisPlanetRadii: 1.2 });
  const lowMass = calculateGravityAssist({ planetMassEarth: 100 });
  assert.ok(close.deflectionDeg > distant.deflectionDeg);
  assert.ok(lowMass.deflectionDeg < calculateGravityAssist().deflectionDeg);
});

test('planet speed changes heliocentric energy exchange but not planet-frame deflection', () => {
  const slowPlanet = calculateGravityAssist({ planetSpeedKmS: 5 });
  const fastPlanet = calculateGravityAssist({ planetSpeedKmS: 25 });
  assert.ok(Math.abs(slowPlanet.deflectionDeg - fastPlanet.deflectionDeg) < 1e-12);
  assert.ok(Math.abs(slowPlanet.specificEnergyChange - fastPlanet.specificEnergyChange) > 1e-6);
});

test('invalid flyby parameters are rejected', () => {
  assert.throws(() => calculateGravityAssist({ planetMassEarth: 0 }), RangeError);
  assert.throws(() => calculateGravityAssist({ incomingSpeedKmS: 0 }), RangeError);
  assert.throws(() => calculateGravityAssist({ periapsisPlanetRadii: 1 }), RangeError);
  assert.throws(() => calculateGravityAssist({ incomingAngleDeg: 181 }), RangeError);
  assert.throws(() => calculateGravityAssist({ flybySide: 0 }), RangeError);
});

test('gravity assist is an independent fifth Newton experiment scene', async () => {
  const { readFileSync } = await import('node:fs');
  const page = readFileSync('newton/gravity-assist/index.html', 'utf8');
  const hub = readFileSync('newton/index.html', 'utf8');
  assert.match(hub, /href="\.\/gravity-assist\//);
  assert.match(hub, /引力弹弓与航天器加速实验/);
  assert.match(page, /initGravityAssistWorkspace/);
  assert.match(page, /id="assist-diagram"/);
  assert.match(page, /id="assist-vectors"/);
  assert.match(page, /id="assist-records"/);
  assert.doesNotMatch(page, /id="inverse-square-panel"|id="circular-orbit-panel"|id="energy-chart"/);
  assert.match(page, /拼接圆锥近似/);
  assert.match(page, /先读懂实验：我们要研究什么/);
  assert.match(page, /建议按这个顺序完成实验/);
  assert.match(page, /参考系决定你看到什么/);
  assert.match(page, /读数怎么看/);
  assert.match(page, /Δε =/);
});
