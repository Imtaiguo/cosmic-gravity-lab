/** Create isolated mutable runtime state for the Kepler experiments. */
export function createKeplerExperimentState() {
  return {
    firstLaw: {
      semiMajorAxisAu: 1,
      eccentricity: 0,
      orientationDeg: 0,
      periapsisAu: 1
    },
    trailSampleInterval: 1 / 365.25 / 500,
    secondLaw: {
      sweepHistory: [],
      sweepStartTime: 0,
      sectorDuration: 0,
      theoreticalArealVelocity: 0,
      experiment: { radiusAu: 1, speedRatio: 0.8 }
    },
    thirdLaw: { semiMajorAxisAu: 1, eccentricity: 0.2, centralMass: 1, satelliteMass: 3e-6, measurement: null },
    previewGuide: null
  };
}
