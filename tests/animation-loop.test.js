import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnimationLoop } from '../src/app/animation-loop.js';

function harness(options = {}) {
  const queue = [];
  const frames = [];
  const loop = createAnimationLoop({
    requestFrame: callback => queue.push(callback),
    onFrame: (now, elapsed) => frames.push({ now, elapsed }),
    ...options
  });
  return { queue, frames, loop, frame: now => queue.shift()(now) };
}

test('animation loop schedules the next frame and reports elapsed seconds', () => {
  const h = harness();
  assert.equal(h.loop.start(), true);
  h.frame(1000);
  assert.equal(h.queue.length, 1);
  h.frame(1016);
  assert.deepEqual(h.frames, [
    { now: 1000, elapsed: 0 },
    { now: 1016, elapsed: 0.016 }
  ]);
});

test('animation loop clamps long frame gaps', () => {
  const h = harness({ maxFrameSeconds: 0.025 });
  h.loop.start();
  h.frame(1000);
  h.frame(1200);
  assert.equal(h.frames[1].elapsed, 0.025);
});

test('start is idempotent and stop prevents further frames', () => {
  const h = harness();
  assert.equal(h.loop.start(), true);
  assert.equal(h.loop.start(), false);
  h.frame(1000);
  assert.equal(h.loop.stop(), true);
  assert.equal(h.loop.stop(), false);
  const scheduled = h.queue.length;
  h.frame(1016);
  assert.equal(h.frames.length, 1);
  assert.equal(h.queue.length, scheduled);
});

test('invalid frame configuration is rejected', () => {
  assert.throws(() => createAnimationLoop({ requestFrame() {}, onFrame() {}, maxFrameSeconds: 0 }), RangeError);
  assert.throws(() => createAnimationLoop({ requestFrame: null, onFrame() {} }), TypeError);
});
