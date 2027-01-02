/** Resolve a scene key into the workspace-specific loading strategy. */
export function resolveSceneTransition(key, sceneRegistry) {
  if (key === 'solar') return { type: 'solar-system', sceneKey: key };
  if (key === 'kepler') return { type: 'kepler-first-law', sceneKey: key };
  if (key === 'kepler2') return { type: 'kepler-second-law', sceneKey: key };
  if (key === 'kepler3') return { type: 'kepler-third-law', sceneKey: key };
  if (key === 'circular') return { type: 'newton-circular-orbit', sceneKey: key };

  const scene = sceneRegistry?.[key];
  if (!scene) return null;
  return { type: 'free-exploration', sceneKey: key, scene };
}
