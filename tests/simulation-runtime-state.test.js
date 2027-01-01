import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlaybackState } from '../src/state/playback-state.js';

test('playback state starts paused with an empty time accumulator', () => {
  assert.deepEqual(createPlaybackState(), { running: false, accumulator: 0 });
});

test('playback state instances do not share mutable values', () => {
  const first = createPlaybackState();
  const second = createPlaybackState();
  first.running = true;
  first.accumulator = 0.25;
  assert.equal(second.running, false);
  assert.equal(second.accumulator, 0);
});
