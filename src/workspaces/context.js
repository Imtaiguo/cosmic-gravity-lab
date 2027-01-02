/** Resolve the active workspace while preserving valid scene-link overrides. */
const SUPPORTED_SCENES = new Set(['binary', 'three', 'cluster', 'solar', 'kepler', 'kepler2', 'kepler3', 'escape', 'circular']);
const DEFAULT_SCENE_BY_WORKSPACE = Object.freeze({
  'free-exploration': 'binary',
  'solar-system': 'solar',
  kepler: 'kepler',
  newton: 'escape'
});

export function resolveWorkspaceContext({ requestedScene = null, declaredWorkspace = null } = {}) {
  const workspaceMode = requestedScene === 'solar'
    ? 'solar-system'
    : ['escape', 'circular'].includes(requestedScene)
      ? 'newton'
      : ['kepler', 'kepler2', 'kepler3'].includes(requestedScene)
        ? 'kepler'
      : declaredWorkspace || 'free-exploration';

  // A malformed URL override must not replace a page's own default scene with
  // the generic binary preset. Keep the workspace and its startup scene aligned.
  const resolvedScene = requestedScene && !SUPPORTED_SCENES.has(requestedScene)
    ? (DEFAULT_SCENE_BY_WORKSPACE[workspaceMode] || 'binary')
    : requestedScene;

  return Object.freeze({
    workspaceMode,
    requestedScene: resolvedScene
  });
}
