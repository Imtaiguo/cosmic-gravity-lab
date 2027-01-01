export const FREE_EXPLORATION_SCENE_KEYS = Object.freeze(['binary', 'three', 'cluster']);
const SUPPORTED_STARTUP_SCENES = Object.freeze(['binary', 'three', 'cluster', 'solar', 'kepler', 'kepler2']);

export function getFreeExplorationScenes(sceneRegistry) {
  const allowed = new Set(FREE_EXPLORATION_SCENE_KEYS);
  return Object.entries(sceneRegistry).filter(([key]) => allowed.has(key));
}

export function resolveStartupScene(requestedScene, sceneRegistry) {
  return SUPPORTED_STARTUP_SCENES.includes(requestedScene) && Object.hasOwn(sceneRegistry, requestedScene)
    ? requestedScene
    : 'binary';
}
