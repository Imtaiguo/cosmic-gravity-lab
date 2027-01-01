import test from 'node:test';
import assert from 'node:assert/strict';
import { compressSolarDistance, mapSolarPosition, SOLAR_ORBITS, SOLAR_BODY_STYLES } from '../src/render/solar-system-2d.js';

test('solar display projection is monotonic and compresses outer-planet distances', () => {
  const radii = [0, .3871, .7233, 1, 1.5237, 5.2029, 9.5367, 19.189, 30.07];
  const mapped = radii.map(compressSolarDistance);
  for (let i = 1; i < mapped.length; i++) assert.ok(mapped[i] > mapped[i - 1]);
  assert.ok(mapped.at(-1) < 13.1);
  assert.ok(mapped.at(-1) < radii.at(-1));
});

test('projection preserves orbital direction while changing only radial distance', () => {
  const p = mapSolarPosition(3, 4, 0, 0);
  assert.ok(Math.abs(p.y / p.x - 4 / 3) < 1e-12);
  assert.ok(Math.hypot(p.x, p.y) < 8.1);
  assert.deepEqual(mapSolarPosition(10, -2, 10, -2), { x: 0, y: 0 });
});

test('solar renderer defines all eight orbital guides and distinctive planet styles', () => {
  assert.equal(SOLAR_ORBITS.length, 8);
  for (const id of ['sun','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']) {
    assert.ok(SOLAR_BODY_STYLES[id]);
    assert.ok(SOLAR_BODY_STYLES[id].radius > 0);
  }
  assert.ok(SOLAR_BODY_STYLES.saturn.radius > SOLAR_BODY_STYLES.mercury.radius);
});
