/** Coordinate the final application startup sequence without owning workspace logic. */
export function bootstrapApplication({
  requestedScene = null,
  scenes,
  resolveStartupScene,
  loadScene,
  restoreSavedScene,
  onReady
}) {
  const startupScene = resolveStartupScene(requestedScene, scenes);
  loadScene(startupScene);
  if (!requestedScene) restoreSavedScene();
  onReady();
  return startupScene;
}
