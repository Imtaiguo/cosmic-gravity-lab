import { GravitySystem } from '../physics/system.js';

/** Advance simulated time only through the physics integrator. */
export function advanceSimulation(system, duration, maxStep, { onStep = null, maxSteps = 2000 } = {}) {
  if (!system || typeof system.step !== 'function') throw new TypeError('system.step must be available');
  if (!Number.isFinite(duration) || duration <= 0) throw new RangeError('duration must be a positive finite number');
  if (!Number.isFinite(maxStep) || maxStep <= 0) throw new RangeError('maxStep must be a positive finite number');
  if (!Number.isInteger(maxSteps) || maxSteps < 1) throw new RangeError('maxSteps must be a positive integer');
  let remaining = duration;
  let steps = 0;
  const tolerance = Math.max(1, duration) * 1e-12;
  while (remaining > tolerance) {
    if (steps >= maxSteps) throw new RangeError('requested time jump exceeds the safe integration-step limit');
    const step = Math.min(maxStep, remaining);
    system.step(step);
    onStep?.(system);
    remaining -= step;
    steps += 1;
  }
  return { steps, advanced: duration - Math.max(0, remaining) };
}

/** Rebuild a simulation from its initial snapshot at an absolute target time. */
export function rebuildSimulationAtTime(snapshot, targetTime, maxStep, { settings = null, maxSteps = 100000 } = {}) {
  if (!snapshot || !Array.isArray(snapshot.bodies) || !snapshot.bodies.length) throw new TypeError('a valid initial snapshot is required');
  if (!Number.isFinite(targetTime) || targetTime < (snapshot.time || 0)) throw new RangeError('target time must be finite and not earlier than the initial time');
  const candidate = GravitySystem.fromSnapshot(snapshot);
  if (settings) {
    if (Number.isFinite(settings.G)) candidate.G = settings.G;
    if (Number.isFinite(settings.softening)) candidate.softening = settings.softening;
    if (typeof settings.collision === 'boolean') candidate.collision = settings.collision;
  }
  const duration = targetTime - candidate.time;
  const result = duration > 0 ? advanceSimulation(candidate, duration, maxStep, { maxSteps }) : { steps: 0, advanced: 0 };
  return { system: candidate, ...result };
}

/** Convert wall-clock elapsed time into simulation-time accumulation. Solar 1x advances one simulated day per 10 real seconds. */
export function playbackAccumulatorDelta(elapsedSeconds, speed, stepSize, { solar = false } = {}) {
  if (![elapsedSeconds, speed, stepSize].every(Number.isFinite) || elapsedSeconds < 0 || speed < 0 || stepSize <= 0) throw new RangeError('elapsed time, speed, and step size must be finite and non-negative (step size positive)');
  return elapsedSeconds * speed * (solar ? stepSize / 10 : 1);
}


/** Smoothly render between two physics states using cubic Hermite interpolation. */
export function interpolateBodyStates(previousBodies, currentBodies, alpha, stepSize) {
  if (!Array.isArray(previousBodies) || !Array.isArray(currentBodies)) throw new TypeError('body states must be arrays');
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1 || !Number.isFinite(stepSize) || stepSize <= 0) throw new RangeError('alpha must be between 0 and 1 and step size must be positive');
  const previousById = new Map(previousBodies.map(body => [body.id, body]));
  const s = alpha, s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  const dh00 = (6 * s2 - 6 * s) / stepSize, dh10 = 3 * s2 - 4 * s + 1;
  const dh01 = (-6 * s2 + 6 * s) / stepSize, dh11 = 3 * s2 - 2 * s;
  return currentBodies.map(current => {
    const previous = previousById.get(current.id);
    if (!previous) return { ...current };
    const body = { ...current };
    for (const axis of ['x', 'y', 'z']) {
      const p0 = previous[axis] || 0, p1 = current[axis] || 0;
      const v0 = previous['v' + axis] || 0, v1 = current['v' + axis] || 0;
      body[axis] = h00 * p0 + h10 * stepSize * v0 + h01 * p1 + h11 * stepSize * v1;
      body['v' + axis] = dh00 * p0 + dh10 * v0 + dh01 * p1 + dh11 * v1;
    }
    return body;
  });
}
