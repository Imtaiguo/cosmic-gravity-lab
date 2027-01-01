/** Create isolated mutable state for the simulation playback loop. */
export function createPlaybackState() {
  return { running: false, accumulator: 0 };
}
