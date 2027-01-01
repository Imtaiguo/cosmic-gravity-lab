/**
 * Own requestAnimationFrame scheduling and frame-delta clamping.
 * Simulation, metrics, camera movement, and rendering remain injected app concerns.
 */
export function createAnimationLoop({ requestFrame, maxFrameSeconds = 0.05, onFrame }) {
  if (typeof requestFrame !== 'function') throw new TypeError('requestFrame must be a function');
  if (typeof onFrame !== 'function') throw new TypeError('onFrame must be a function');
  if (!Number.isFinite(maxFrameSeconds) || maxFrameSeconds <= 0) {
    throw new RangeError('maxFrameSeconds must be a positive finite number');
  }

  let running = false;
  let lastFrame = 0;

  function tick(now) {
    if (!running) return;
    requestFrame(tick);
    if (!lastFrame) lastFrame = now;
    const elapsed = Math.min((now - lastFrame) / 1000, maxFrameSeconds);
    lastFrame = now;
    onFrame(now, elapsed);
  }

  return {
    start() {
      if (running) return false;
      running = true;
      lastFrame = 0;
      requestFrame(tick);
      return true;
    },
    stop() {
      if (!running) return false;
      running = false;
      lastFrame = 0;
      return true;
    },
    get running() {
      return running;
    }
  };
}
