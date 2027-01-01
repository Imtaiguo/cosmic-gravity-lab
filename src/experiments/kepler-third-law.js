/**
 * Kepler's third-law calculations in AU, Julian years and solar masses.
 * The satellite mass is included, so the result is the exact two-body period.
 */
const TAU = 2 * Math.PI;

function positiveFinite(value, label) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${label} must be a finite positive number`);
  }
}

export function calculateKeplerThirdLaw({
  semiMajorAxisAu = 1,
  centralMass = 1,
  satelliteMass = 3e-6,
  G = TAU * TAU
} = {}) {
  positiveFinite(semiMajorAxisAu, 'Semi-major axis');
  positiveFinite(centralMass, 'Central mass');
  positiveFinite(satelliteMass, 'Satellite mass');
  positiveFinite(G, 'Gravitational constant');
  const totalMass = centralMass + satelliteMass;
  const periodYears = TAU * Math.sqrt(semiMajorAxisAu ** 3 / (G * totalMass));
  const ratio = periodYears ** 2 / semiMajorAxisAu ** 3;
  const theoreticalRatio = TAU ** 2 / (G * totalMass);
  return {
    semiMajorAxisAu,
    centralMass,
    satelliteMass,
    totalMass,
    periodYears,
    periodDays: periodYears * 365.25,
    ratio,
    theoreticalRatio,
    relativeError: Math.abs(ratio - theoreticalRatio) / theoreticalRatio
  };
}

export function buildKeplerThirdLawTable({
  axesAu = [0.5, 1, 1.5, 2, 3, 5],
  centralMass = 1,
  satelliteMass = 3e-6,
  G = TAU * TAU
} = {}) {
  if (!Array.isArray(axesAu) || axesAu.length === 0
    || axesAu.some(axis => !Number.isFinite(axis) || axis <= 0)) {
    throw new RangeError('Comparison axes must be a non-empty list of positive finite values');
  }
  return axesAu.map(semiMajorAxisAu => calculateKeplerThirdLaw({
    semiMajorAxisAu, centralMass, satelliteMass, G
  }));
}

/** Start a numerical period measurement at a known orbital position. */
export function createKeplerPeriodMeasurement({ startTime = 0, x = 1, y = 0 } = {}) {
  if (![startTime, x, y].every(Number.isFinite) || Math.hypot(x, y) <= 0) {
    throw new RangeError('A period measurement needs a finite time and non-zero relative position');
  }
  return {
    startTime,
    previousTime: startTime,
    previousAngle: Math.atan2(y, x),
    accumulatedAngle: 0,
    measuredPeriodYears: null
  };
}

/** Advance the unwrapped orbital angle and measure the first full revolution. */
export function advanceKeplerPeriodMeasurement(measurement, { time, x, y } = {}) {
  if (!measurement || ![measurement.startTime, measurement.previousTime, measurement.previousAngle,
    measurement.accumulatedAngle, time, x, y].every(Number.isFinite) || Math.hypot(x, y) <= 0) {
    throw new TypeError('A valid period tracker and finite orbital sample are required');
  }
  if (measurement.measuredPeriodYears !== null || time <= measurement.previousTime) return measurement;
  const angle = Math.atan2(y, x);
  let delta = angle - measurement.previousAngle;
  if (delta < -Math.PI) delta += TAU;
  else if (delta > Math.PI) delta -= TAU;
  const accumulatedAngle = measurement.accumulatedAngle + delta;
  let measuredPeriodYears = null;
  if (accumulatedAngle >= TAU - 1e-12 && delta > 0) {
    const fraction = Math.max(0, Math.min(1, (TAU - measurement.accumulatedAngle) / delta));
    measuredPeriodYears = measurement.previousTime - measurement.startTime
      + (time - measurement.previousTime) * fraction;
  }
  return {
    ...measurement,
    previousTime: time,
    previousAngle: angle,
    accumulatedAngle,
    measuredPeriodYears
  };
}
