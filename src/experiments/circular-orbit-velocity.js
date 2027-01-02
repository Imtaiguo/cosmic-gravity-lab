import { buildKeplerInitialState } from './kepler-first-law.js';

export const DEFAULT_ORBITAL_G = 4 * Math.PI * Math.PI;

export function calculateCircularOrbitalVelocity({ centralMass = 1, satelliteMass = 3e-6, radiusAu = 1, G = DEFAULT_ORBITAL_G } = {}) {
  if (![centralMass, satelliteMass, radiusAu, G].every(Number.isFinite)
    || centralMass <= 0 || satelliteMass <= 0 || radiusAu <= 0 || G <= 0) {
    throw new RangeError('Orbital parameters must be finite and positive');
  }
  const mu = G * (centralMass + satelliteMass);
  const circularSpeedAuPerYear = Math.sqrt(mu / radiusAu);
  return {
    mu,
    circularSpeedAuPerYear,
    escapeSpeedAuPerYear: Math.SQRT2 * circularSpeedAuPerYear,
    circularSpeedKmPerSecond: circularSpeedAuPerYear * 4.740470463533349
  };
}

export function buildCircularOrbitState({
  centralMass = 1, satelliteMass = 3e-6, radiusAu = 1,
  speedRatio = 1, G = DEFAULT_ORBITAL_G
} = {}) {
  if (!Number.isFinite(speedRatio) || speedRatio <= 0 || speedRatio > 2) {
    throw new RangeError('Speed ratio must be greater than 0 and at most 2');
  }
  const theory = calculateCircularOrbitalVelocity({ centralMass, satelliteMass, radiusAu, G });
  const state = buildKeplerInitialState({ centralMass, satelliteMass, radiusAu, speedRatio, G });
  return { ...state, theory, speedRatio, initialSpeedAuPerYear: theory.circularSpeedAuPerYear * speedRatio };
}

export function classifyCircularOrbitRegime(speedRatio, tolerance = 1e-6) {
  if (!Number.isFinite(speedRatio) || speedRatio <= 0 || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError('A positive finite speed ratio and non-negative tolerance are required');
  }
  if (Math.abs(speedRatio - 1) <= tolerance) return 'circular';
  if (speedRatio < 1) return 'elliptical-slower';
  if (speedRatio < Math.SQRT2) return 'elliptical-faster';
  if (Math.abs(speedRatio - Math.SQRT2) <= tolerance) return 'parabolic';
  return 'hyperbolic';
}
