/** Bind controls owned by the Free Exploration workspace. */
export function initFreeExplorationWorkspace({ $, startStressTest, restoreStressTest, addBodyAt }) {
  $('stress-start').onclick = startStressTest;
  $('stress-restore').onclick = restoreStressTest;
  $('add-body').onclick = () => addBodyAt();
}
