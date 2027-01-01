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
