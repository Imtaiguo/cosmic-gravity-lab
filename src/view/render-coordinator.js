/** Select the active renderer while keeping scene drawing in renderer owners. */
export function renderFrame({
  viewMode, solarRenderer, bodies, camera, orbit, selectedId, trails,
  showTrails, showLabels, renderCanvas
}) {
  if (typeof renderCanvas !== 'function') throw new TypeError('renderCanvas callback is required');
  if (viewMode === '3d' && solarRenderer) {
    solarRenderer.render(bodies, camera, orbit, selectedId, trails, showTrails, showLabels);
    return '3d';
  }
  renderCanvas();
  return 'canvas';
}
