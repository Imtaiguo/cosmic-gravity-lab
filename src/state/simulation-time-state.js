const DAYS_PER_YEAR = 365.25;
const MILLISECONDS_PER_DAY = 86400000;

export function createSimulationTimeState(epoch = null) {
  if (epoch !== null && (!(epoch instanceof Date) || !Number.isFinite(epoch.getTime()))) {
    throw new TypeError('epoch must be a valid Date or null');
  }
  return { epoch: epoch ? new Date(epoch.getTime()) : null };
}

export function cloneSimulationTimeState(state) {
  return createSimulationTimeState(state?.epoch ?? null);
}

export function restoreSimulationTimeState(target, saved) {
  const restored = cloneSimulationTimeState(saved);
  target.epoch = restored.epoch;
  return target;
}

export function simulationDateAtTime(epoch, time) {
  if (!(epoch instanceof Date) || !Number.isFinite(epoch.getTime()) || !Number.isFinite(time)) {
    throw new RangeError('A valid epoch and finite simulation time are required');
  }
  return new Date(epoch.getTime() + time * DAYS_PER_YEAR * MILLISECONDS_PER_DAY)
    .toISOString()
    .slice(0, 10);
}

export function simulationTimeAtDate(epoch, date) {
  if (!(epoch instanceof Date) || !Number.isFinite(epoch.getTime()) || typeof date !== 'string') {
    return Number.NaN;
  }
  const timestamp = Date.parse(date + 'T00:00:00Z');
  if (!Number.isFinite(timestamp)) return Number.NaN;
  return (timestamp - epoch.getTime()) / (DAYS_PER_YEAR * MILLISECONDS_PER_DAY);
}
