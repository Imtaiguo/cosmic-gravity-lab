import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adaptiveFlightSpeed, adjustFlightSpeedMultiplier, applyFreeFlightLook,
  clampPointerDelta, freeFlightForward, freeFlightRight, stepFreeFlight
} from '../src/view/free-flight.js';

const makeFlight = () => ({
  active: true,
  position: { x: 1, y: 2, z: 3 },
  velocity: { x: 0, y: 0, z: 0 },
  yaw: 0, pitch: 0, speedMultiplier: 1
});

test('mouse deltas are clamped and pitch stays within 85 degrees', () => {
  const flight = makeFlight();
  applyFreeFlightLook(flight, 300, -300);
  assert.equal(flight.yaw, -0.25);
  assert.ok(flight.pitch <= 85 * Math.PI / 180);
  applyFreeFlightLook(flight, 0, 1000);
  assert.ok(flight.pitch >= -85 * Math.PI / 180);
  assert.equal(clampPointerDelta(-500), -100);
});

test('mouse look changes orientation but never changes camera position or velocity', () => {
  const flight = makeFlight();
  const position = { ...flight.position };
  const velocity = { ...flight.velocity };
  applyFreeFlightLook(flight, -40, 18);
  assert.notEqual(flight.yaw, 0);
  assert.notEqual(flight.pitch, 0);
  assert.deepEqual(flight.position, position);
  assert.deepEqual(flight.velocity, velocity);
});

test('forward and horizontal-right vectors use the rendered simulation axes', () => {
  assert.deepEqual(freeFlightForward(0, 0), { x: -0, y: -1, z: 0 });
  assert.deepEqual(freeFlightRight(0), { x: 1, y: -0, z: 0 });
  assert.ok(freeFlightForward(0, Math.PI / 4).z > 0);
  assert.equal(freeFlightRight(1).z, 0);
});

test('adaptive speed scales with nearest-body distance and remains bounded', () => {
  const bodies = [{ x: 0, y: 0, z: 0 }];
  assert.ok(adaptiveFlightSpeed({ x: .1, y: 0, z: 0 }, bodies) <
    adaptiveFlightSpeed({ x: 10, y: 0, z: 0 }, bodies));
  assert.ok(adaptiveFlightSpeed({ x: 1000, y: 0, z: 0 }, bodies) <= 8);
});

test('diagonal input is normalized and frame delta is capped at 0.05 seconds', () => {
  const forward = makeFlight(), diagonal = makeFlight(), capped = makeFlight(), maxFrame = makeFlight();
  stepFreeFlight(forward, [], new Set(['KeyW']), .05);
  stepFreeFlight(diagonal, [], new Set(['KeyW', 'KeyD']), .05);
  assert.ok(Math.abs(Math.hypot(forward.velocity.x, forward.velocity.y, forward.velocity.z) -
    Math.hypot(diagonal.velocity.x, diagonal.velocity.y, diagonal.velocity.z)) < 1e-10);
  stepFreeFlight(capped, [], new Set(['KeyW']), .5);
  stepFreeFlight(maxFrame, [], new Set(['KeyW']), .05);
  assert.deepEqual(capped.position, maxFrame.position);
});

test('Space and Z move on world vertical while Shift boosts speed', () => {
  const up = makeFlight(), down = makeFlight(), fast = makeFlight();
  stepFreeFlight(up, [], new Set(['Space']), .05);
  stepFreeFlight(down, [], new Set(['KeyZ']), .05);
  stepFreeFlight(fast, [], new Set(['Space', 'ShiftLeft']), .05);
  assert.ok(up.position.z > 3 && down.position.z < 3 && fast.position.z > up.position.z);
});

test('inertial velocity decays after releasing movement keys', () => {
  const flight = makeFlight();
  stepFreeFlight(flight, [], new Set(['KeyW']), .05);
  const movingSpeed = Math.hypot(flight.velocity.x, flight.velocity.y, flight.velocity.z);
  for (let i = 0; i < 20; i++) stepFreeFlight(flight, [], new Set(), .05);
  assert.ok(Math.hypot(flight.velocity.x, flight.velocity.y, flight.velocity.z) < movingSpeed);
});

test('wheel speed multiplier is bounded', () => {
  const flight = makeFlight();
  for (let i = 0; i < 100; i++) adjustFlightSpeedMultiplier(flight, -1);
  assert.equal(flight.speedMultiplier, 20);
  for (let i = 0; i < 200; i++) adjustFlightSpeedMultiplier(flight, 1);
  assert.equal(flight.speedMultiplier, .1);
});
