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
