import { GravitySystem } from '../physics/system.js';

/** Capture the immutable reset baseline for a live simulation system. */
export function captureSceneBaseline(system) {
  if (!system || typeof system.snapshot !== 'function' || typeof system.diagnostics !== 'function') {
    throw new TypeError('A valid simulation system is required');
  }
  return {
    snapshot: system.snapshot(),
    energy: system.diagnostics().total
  };
}

/** Create a fresh scene system and its matching reset baseline. */
export function createSceneRuntime(definition) {
  const system = new GravitySystem(definition);
  return { system, baseline: captureSceneBaseline(system) };
}

/** Restore an imported or saved scene as a new runtime with a fresh baseline. */
export function restoreSceneRuntime(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.bodies)) {
    throw new TypeError('A valid scene snapshot is required');
  }
  const system = GravitySystem.fromSnapshot(snapshot);
  return { system, baseline: captureSceneBaseline(system) };
}

/** Restore a system to an existing baseline without replacing that baseline. */
export function restoreSceneForReset(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.bodies)) {
    throw new TypeError('A valid scene snapshot is required');
  }
  const system = GravitySystem.fromSnapshot(snapshot);
  return { system, energy: system.diagnostics().total };
}
