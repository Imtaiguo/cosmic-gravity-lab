const MIN_SPEED = 0.025;
const MAX_SPEED = 8;
const MIN_MULTIPLIER = 0.1;
const MAX_MULTIPLIER = 20;
const MAX_PITCH = 85 * Math.PI / 180;

export function clampPointerDelta(value) {
  return Math.max(-100, Math.min(100, Number(value) || 0));
}

/** Mouse look changes orientation only. It must never translate the camera. */
export function applyFreeFlightLook(flight, movementX, movementY, sensitivity = 0.0025) {
  flight.yaw -= clampPointerDelta(movementX) * sensitivity;
  flight.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH,
    flight.pitch - clampPointerDelta(movementY) * sensitivity));
  return flight;
}

/** Camera-local -Z transformed by a YXZ Euler rotation, mapped back to simulation axes. */
export function freeFlightForward(yaw, pitch) {
  const cp = Math.cos(pitch);
  return { x: -Math.sin(yaw) * cp, y: -Math.cos(yaw) * cp, z: Math.sin(pitch) };
}

/** Camera-local +X transformed to simulation axes; strafe remains level. */
export function freeFlightRight(yaw) {
  return { x: Math.cos(yaw), y: -Math.sin(yaw), z: 0 };
}

/** Convert the current orbit-camera pose to simulation-space FPS camera state. */
export function createFreeFlightState(target, distance, orbit) {
  const cp = Math.cos(orbit.pitch);
  return {
    active: true,
    position: {
      x: target.x + distance * cp * Math.sin(orbit.yaw),
      y: target.y - distance * cp * Math.cos(orbit.yaw),
      z: target.z + distance * Math.sin(orbit.pitch)
    },
    velocity: { x: 0, y: 0, z: 0 },
    yaw: Math.PI - orbit.yaw,
    pitch: -orbit.pitch,
    speedMultiplier: 1
  };
}

/** Convert an FPS camera pose back to an orbit camera without a visual jump. */
export function restoreOrbitCameraPose(flight, distance) {
  const forward = freeFlightForward(flight.yaw, flight.pitch);
  return {
    orbit: { yaw: Math.PI - flight.yaw, pitch: -flight.pitch },
    target: {
      x: flight.position.x + forward.x * distance,
      y: flight.position.y + forward.y * distance,
      z: flight.position.z + forward.z * distance
    }
  };
}

export function adaptiveFlightSpeed(position, bodies, multiplier = 1) {
  let nearest = Infinity;
  for (const body of bodies || []) {
    const dx = position.x - body.x;
    const dy = position.y - body.y;
    const dz = position.z - (body.z || 0);
    nearest = Math.min(nearest, Math.hypot(dx, dy, dz));
  }
  if (!Number.isFinite(nearest)) nearest = 1;
  const base = Math.max(MIN_SPEED, Math.min(MAX_SPEED, Math.max(0.08, Math.min(12, nearest)) * 0.55));
  return base * Math.max(MIN_MULTIPLIER, Math.min(MAX_MULTIPLIER, multiplier));
}

export function stepFreeFlight(flight, bodies, keys, elapsed) {
  const dt = Math.max(0, Math.min(0.05, Number(elapsed) || 0));
  if (!dt || !flight?.active) return false;

  const forward = freeFlightForward(flight.yaw, flight.pitch);
  const right = freeFlightRight(flight.yaw);
  let x = 0, y = 0, z = 0;
  if (keys.has('KeyW')) { x += forward.x; y += forward.y; z += forward.z; }
  if (keys.has('KeyS')) { x -= forward.x; y -= forward.y; z -= forward.z; }
  if (keys.has('KeyD')) { x += right.x; y += right.y; }
  if (keys.has('KeyA')) { x -= right.x; y -= right.y; }
  if (keys.has('Space')) z += 1;
  if (keys.has('KeyZ')) z -= 1;

  const length = Math.hypot(x, y, z);
  if (length) { x /= length; y /= length; z /= length; }
  const boosted = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = adaptiveFlightSpeed(flight.position, bodies, flight.speedMultiplier) * (boosted ? 3.5 : 1);
  const response = 1 - Math.exp(-(length ? 8 : 2.4) * dt);
  flight.velocity.x += (x * speed - flight.velocity.x) * response;
  flight.velocity.y += (y * speed - flight.velocity.y) * response;
  flight.velocity.z += (z * speed - flight.velocity.z) * response;
  flight.position.x += flight.velocity.x * dt;
  flight.position.y += flight.velocity.y * dt;
  flight.position.z += flight.velocity.z * dt;
  return length > 0 || Math.hypot(flight.velocity.x, flight.velocity.y, flight.velocity.z) > 1e-5;
}

export function adjustFlightSpeedMultiplier(flight, deltaY) {
  const factor = deltaY < 0 ? 1.12 : 1 / 1.12;
  flight.speedMultiplier = Math.max(MIN_MULTIPLIER, Math.min(MAX_MULTIPLIER,
    flight.speedMultiplier * factor));
  return flight.speedMultiplier;
}
