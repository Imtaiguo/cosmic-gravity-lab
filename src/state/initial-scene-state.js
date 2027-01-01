/** Create isolated baseline state for scene reset and energy-drift tracking. */
export function createInitialSceneState() {
  return { snapshot: null, energy: null };
}
