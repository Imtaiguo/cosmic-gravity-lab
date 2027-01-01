/** Bind view-mode and camera action buttons; application behavior is injected. */
export function bindViewModeControls({ $, actions }) {
  $('view-mode').onclick = actions.toggleViewMode;
  $('orbit-selected').onclick = actions.orbitSelected;
  $('free-camera').onclick = actions.enterFreeCamera;
}
