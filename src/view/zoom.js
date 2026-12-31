export const MIN_2D_ZOOM = 0.02;
export const MAX_2D_ZOOM = 100;
const ZOOM_FACTOR = 1.2;

export function zoom2DScale(scale, deltaY) {
  const direction = deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR;
  return Math.max(MIN_2D_ZOOM, Math.min(MAX_2D_ZOOM, scale * direction));
}
