/** Create isolated state describing the currently loaded simulation scene. */
export function createSceneRuntimeState(initialScene = 'binary') {
  if (typeof initialScene !== 'string' || initialScene.trim() === '') {
    throw new TypeError('initialScene must be a non-empty string');
  }
  return { activeScene: initialScene };
}
