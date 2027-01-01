const WORKSPACE_TYPES = new Set([
  'free-exploration',
  'solar-system',
  'kepler-first-law',
  'kepler-second-law',
  'kepler-third-law'
]);

/** Describe transient state that must be cleared when entering a workspace. */
export function resolveSceneTransitionCleanup({ nextType, stressTestActive = false } = {}) {
  if (!WORKSPACE_TYPES.has(nextType)) {
    throw new RangeError('Unsupported workspace transition: ' + String(nextType));
  }

  const isSolarSystem = nextType === 'solar-system';
  return Object.freeze({
    pausePlayback: true,
    resetPlaybackAccumulator: true,
    clearSimulationEpoch: !isSolarSystem,
    clearTargetFollow: true,
    clearCameraTarget: true,
    exitStressTest: Boolean(stressTestActive),
    deactivate3D: !isSolarSystem
  });
}
