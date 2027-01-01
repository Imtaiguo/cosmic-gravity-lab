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
export function rebuildSimulationAtTime(snapshot, targetTime, maxStep, { settings = null, maxSteps = 100000, onStep = null } = {}) {
  if (!snapshot || !Array.isArray(snapshot.bodies) || !snapshot.bodies.length) throw new TypeError('a valid initial snapshot is required');
  if (!Number.isFinite(targetTime) || targetTime < (snapshot.time || 0)) throw new RangeError('target time must be finite and not earlier than the initial time');
  const candidate = GravitySystem.fromSnapshot(snapshot);
  if (settings) {
    if (Number.isFinite(settings.G)) candidate.G = settings.G;
    if (Number.isFinite(settings.softening)) candidate.softening = settings.softening;
    if (typeof settings.collision === 'boolean') candidate.collision = settings.collision;
  }
  const duration = targetTime - candidate.time;
  const result = duration > 0 ? advanceSimulation(candidate, duration, maxStep, { maxSteps, onStep }) : { steps: 0, advanced: 0 };
  return { system: candidate, ...result };
}

/** Convert wall-clock elapsed time into simulation-time accumulation. Solar 1x advances one simulated day per 10 real seconds. */
export function playbackAccumulatorDelta(elapsedSeconds, speed, stepSize, { solar = false } = {}) {
  if (![elapsedSeconds, speed, stepSize].every(Number.isFinite) || elapsedSeconds < 0 || speed < 0 || stepSize <= 0) throw new RangeError('elapsed time, speed, and step size must be finite and non-negative (step size positive)');
  return elapsedSeconds * speed * (solar ? stepSize / 10 : 1);
}


/** Adapt Solar System substeps to playback speed, capping the target near 6000 physics steps per real second. */
export function playbackStepSize(sceneStepSize, { solar = false, speed = 1 } = {}) {
  if (!Number.isFinite(sceneStepSize) || sceneStepSize <= 0) throw new RangeError('scene step size must be positive and finite');
  if (!Number.isFinite(speed) || speed <= 0) throw new RangeError('playback speed must be positive and finite');
  return solar ? sceneStepSize * Math.max(1, speed / 10) / 6000 : sceneStepSize;
}


/** Determine how many fixed physics steps fit in this frame without exceeding its work budget. */
export function consumePlaybackSteps(accumulator, stepSize, maxSteps = 500) {
  if (!Number.isFinite(accumulator) || accumulator < 0) throw new RangeError('playback accumulator must be finite and non-negative');
  if (!Number.isFinite(stepSize) || stepSize <= 0) throw new RangeError('playback step size must be positive and finite');
  if (!Number.isInteger(maxSteps) || maxSteps < 1) throw new RangeError('playback step budget must be a positive integer');
  let remaining = accumulator;
  let steps = 0;
  while (remaining >= stepSize && steps < maxSteps) {
    remaining -= stepSize;
    steps += 1;
  }
  return { steps, accumulator: remaining };
}
