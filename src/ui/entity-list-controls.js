/** Delegate clicks from dynamically rendered scene and body lists. */
export function bindEntityListControls({ sceneList, bodyList, onSceneSelect, onBodySelect }) {
  sceneList.addEventListener('click', event => {
    const item = event.target.closest('[data-scene-key]');
    if (item && sceneList.contains(item)) onSceneSelect(item.dataset.sceneKey);
  });
  bodyList.addEventListener('click', event => {
    const item = event.target.closest('[data-body-id]');
    if (item && bodyList.contains(item)) onBodySelect(item.dataset.bodyId);
  });
}
