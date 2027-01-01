export function resolveWorkspaceContext({ requestedScene = null, declaredWorkspace = null } = {}) {
  const workspaceMode = requestedScene === 'solar'
    ? 'solar-system'
    : ['kepler', 'kepler2'].includes(requestedScene)
      ? 'kepler'
      : declaredWorkspace || 'free-exploration';

  return Object.freeze({
    workspaceMode,
    requestedScene
  });
}
