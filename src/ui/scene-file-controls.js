/** Bind scene file and help-dialog controls; application behavior is injected. */
export function bindSceneFileControls({ $, actions }) {
  $('save-scene').onclick = actions.saveScene;
  $('export-scene').onclick = actions.exportScene;
  $('import-scene').onclick = () => $('file-input').click();
  $('file-input').onchange = actions.importScene;
  $('help-btn').onclick = () => $('help-dialog').showModal();
  $('close-help').onclick = () => $('help-dialog').close();
}
