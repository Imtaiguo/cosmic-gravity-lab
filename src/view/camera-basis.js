/** Calculate the camera's orthonormal view basis from its orbit angles. */
export function calculateCameraBasis(orbit) {
  const yaw = orbit.yaw;
  const pitch = orbit.pitch;
  const sp = Math.sin(pitch);
  const cp = Math.cos(pitch);
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  return {
    right: { x: -cy, y: -sy, z: 0 },
    forward: { x: -sy * cp, y: cy * cp, z: -sp },
    up: { x: -sy * sp, y: cy * sp, z: cp }
  };
}
