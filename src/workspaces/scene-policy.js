export const FREE_EXPLORATION_SCENE_KEYS = Object.freeze(['binary', 'three', 'cluster']);
const SUPPORTED_STARTUP_SCENES = Object.freeze(['binary', 'three', 'cluster', 'solar', 'kepler', 'kepler2', 'kepler3', 'escape', 'circular']);

export function getFreeExplorationScenes(sceneRegistry) {
  const allowed = new Set(FREE_EXPLORATION_SCENE_KEYS);
  return Object.entries(sceneRegistry).filter(([key]) => allowed.has(key));
}

export function resolveStartupScene(requestedScene, sceneRegistry) {
  return SUPPORTED_STARTUP_SCENES.includes(requestedScene) && Object.hasOwn(sceneRegistry, requestedScene)
    ? requestedScene
    : 'binary';
}

export const WORKSPACE_SCENE_KEYS = Object.freeze({
  'solar-system': Object.freeze(['solar']),
  kepler: Object.freeze(['kepler', 'kepler2', 'kepler3']),
  newton: Object.freeze(['escape', 'circular'])
});

export function getWorkspaceScenes(workspace, sceneRegistry) {
  const keys = WORKSPACE_SCENE_KEYS[workspace] || [];
  return keys.filter(key => Object.hasOwn(sceneRegistry, key)).map(key => [key, sceneRegistry[key]]);
}
