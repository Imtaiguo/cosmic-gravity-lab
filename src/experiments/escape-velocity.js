import { buildKeplerInitialState } from './kepler-first-law.js';

export const DEFAULT_ESCAPE_G = 4 * Math.PI * Math.PI;
export const AU_PER_YEAR_TO_KM_PER_SECOND = 4.740470463533349;

export function calculateEscapeVelocity({ centralMass = 1, satelliteMass = 3e-6, radiusAu = 1, G = DEFAULT_ESCAPE_G } = {}) {
  if (![centralMass, satelliteMass, radiusAu, G].every(Number.isFinite)
    || centralMass <= 0 || satelliteMass <= 0 || radiusAu <= 0 || G <= 0) {
    throw new RangeError('Escape-velocity parameters must be finite and positive');
  }
  const mu = G * (centralMass + satelliteMass);
  const speedAuPerYear = Math.sqrt(2 * mu / radiusAu);
  return {
    mu,
    speedAuPerYear,
    speedKmPerSecond: speedAuPerYear * AU_PER_YEAR_TO_KM_PER_SECOND,
    circularSpeedAuPerYear: Math.sqrt(mu / radiusAu)
  };
}

export function buildEscapeVelocityState({
  centralMass = 1, satelliteMass = 3e-6, radiusAu = 1,
  speedRatioToEscape = 1, G = DEFAULT_ESCAPE_G
} = {}) {
  if (!Number.isFinite(speedRatioToEscape) || speedRatioToEscape <= 0 || speedRatioToEscape > 3) {
    throw new RangeError('Speed ratio to escape velocity must be greater than 0 and at most 3');
  }
  const theory = calculateEscapeVelocity({ centralMass, satelliteMass, radiusAu, G });
  const state = buildKeplerInitialState({
    centralMass, satelliteMass, radiusAu,
    speedRatio: speedRatioToEscape * Math.SQRT2, G
  });
  return {
    ...state,
    theory,
    speedRatioToEscape,
    initialSpeedAuPerYear: theory.speedAuPerYear * speedRatioToEscape
  };
}

export function classifyEscapeRegime(speedRatioToEscape, tolerance = 1e-8) {
  if (!Number.isFinite(speedRatioToEscape) || speedRatioToEscape <= 0
    || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError('A positive finite speed ratio and non-negative tolerance are required');
  }
  if (Math.abs(speedRatioToEscape - 1) <= tolerance) return 'parabolic';
  return speedRatioToEscape < 1 ? 'bound' : 'hyperbolic';
}
