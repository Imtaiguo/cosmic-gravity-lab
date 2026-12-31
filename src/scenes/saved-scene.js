/** Parse versioned local scenes without allowing an old snapshot to replace the real solar-system preset. */
export function parseSavedScene(raw, availableSceneKeys = []) {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const saved = JSON.parse(raw);
    if (saved?.version !== 2) return null;
    if (typeof saved.sceneKey !== 'string' || saved.sceneKey === 'solar') return null;
    if (!availableSceneKeys.includes(saved.sceneKey)) return null;
    if (!Array.isArray(saved.snapshot?.bodies) || saved.snapshot.bodies.length === 0) return null;
    return saved;
  } catch {
    return null;
  }
}
