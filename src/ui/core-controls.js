/** Bind shared simulation controls without owning simulation state or behavior. */
export function bindCoreControls({ $, actions }) {
  $('play-btn').onclick = actions.toggleRun;
  $('step-btn').onclick = actions.step;
  $('jump-time').onclick = actions.jumpToTime;
  $('jump-date').onclick = actions.jumpToDate;
  $('restart-btn').onclick = actions.reset;
  $('reset-scene').onclick = actions.reset;
  $('center-view').onclick = actions.centerView;
  $('clear-trails').onclick = actions.clearTrails;
  $('g-control').oninput = actions.gravityInput;
  $('soft-control').oninput = actions.softeningInput;
  $('collision-control').onchange = actions.collisionChange;
  $('trail-length').oninput = actions.trailLengthInput;
  $('speed-control').oninput = actions.speedInput;
  ['trail-control', 'vector-control', 'gravity-control', 'labels-control']
    .forEach(id => $(id).onchange = actions.draw);
}
