/** Validate the minimum physical state required to import a scene snapshot. */
export function isValidSceneSnapshot(snapshot) {
  return Boolean(
    snapshot &&
    Array.isArray(snapshot.bodies) &&
    snapshot.bodies.length > 0 &&
    snapshot.bodies.every(body =>
      body &&
      [body.mass, body.x, body.y, body.vx, body.vy].every(Number.isFinite) &&
      body.mass > 0
    )
  );
}
