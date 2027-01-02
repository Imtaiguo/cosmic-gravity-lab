import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adaptiveFlightSpeed, adjustFlightSpeedMultiplier, applyFreeFlightLook, createFreeFlightState,
  clampPointerDelta, freeFlightForward, freeFlightRight, restoreOrbitCameraPose, stepFreeFlight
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

test('orbit-to-FPS initialization matches the rendered Three.js position and view basis', () => {
  const target = { x: 2.4, y: -1.3, z: .7 };
  const orbit = { yaw: .83, pitch: -.31 };
  const distance = 7.5;
  const flight = createFreeFlightState(target, distance, orbit);
  const cp = Math.cos(orbit.pitch);
  const expectedPosition = {
    x: target.x + distance * cp * Math.sin(orbit.yaw),
    y: target.y - distance * cp * Math.cos(orbit.yaw),
    z: target.z + distance * Math.sin(orbit.pitch)
  };
  assert.ok(Math.abs(flight.position.x - expectedPosition.x) < 1e-12);
  assert.ok(Math.abs(flight.position.y - expectedPosition.y) < 1e-12);
  assert.ok(Math.abs(flight.position.z - expectedPosition.z) < 1e-12);

  const toTarget = {
    x: (target.x - flight.position.x) / distance,
    y: (target.y - flight.position.y) / distance,
    z: (target.z - flight.position.z) / distance
  };
  const forward = freeFlightForward(flight.yaw, flight.pitch);
  const right = freeFlightRight(flight.yaw);
  assert.ok(Math.abs(forward.x - toTarget.x) < 1e-12);
  assert.ok(Math.abs(forward.y - toTarget.y) < 1e-12);
  assert.ok(Math.abs(forward.z - toTarget.z) < 1e-12);

  // Three.js YXZ local +X, mapped from (x, y, z) to simulation (x, z, y).
  const expectedRight = {
    x: Math.cos(flight.yaw),
    y: -Math.sin(flight.yaw),
    z: 0
  };
  assert.ok(Math.abs(right.x - expectedRight.x) < 1e-12);
  assert.ok(Math.abs(right.y - expectedRight.y) < 1e-12);
  assert.equal(right.z, 0);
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

test('orbit-to-FPS and FPS-to-orbit transitions preserve the exact camera pose', () => {
  const target = { x: 2.4, y: -1.3, z: .7 };
  const orbit = { yaw: .83, pitch: -.31 };
  const distance = 7.5;
  const flight = createFreeFlightState(target, distance, orbit);
  const restored = restoreOrbitCameraPose(flight, distance);
  const cp = Math.cos(restored.orbit.pitch);
  const cameraPosition = {
    x: restored.target.x + distance * cp * Math.sin(restored.orbit.yaw),
    y: restored.target.y - distance * cp * Math.cos(restored.orbit.yaw),
    z: restored.target.z + distance * Math.sin(restored.orbit.pitch)
  };
  assert.ok(Math.abs(cameraPosition.x - flight.position.x) < 1e-12);
  assert.ok(Math.abs(cameraPosition.y - flight.position.y) < 1e-12);
  assert.ok(Math.abs(cameraPosition.z - flight.position.z) < 1e-12);
  assert.ok(Math.abs(restored.orbit.yaw - orbit.yaw) < 1e-12);
  assert.ok(Math.abs(restored.orbit.pitch - orbit.pitch) < 1e-12);
});
