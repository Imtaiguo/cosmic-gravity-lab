/** Sort bodies for a 2D view looking from positive Z toward the XY plane. */
export function sortBodiesByDepth(bodies) {
  return [...bodies].sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
}
