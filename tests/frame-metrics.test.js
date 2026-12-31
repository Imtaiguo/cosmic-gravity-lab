import test from 'node:test';
import assert from 'node:assert/strict';
import { RollingFrameMetrics } from '../src/performance/frame-metrics.js';

test('reports FPS and P95 frame time from a stable cadence', () => {
  const metrics = new RollingFrameMetrics();
  [0, 16, 32, 48, 64, 80].forEach(time => metrics.add(time));
  const result = metrics.summary();
  assert.equal(result.fps, 62.5);
  assert.equal(result.averageFrameMs, 16);
  assert.equal(result.p95FrameMs, 16);
  assert.equal(result.sampleCount, 5);
});

test('retains only the configured rolling window', () => {
  const metrics = new RollingFrameMetrics(3);
  [0, 10, 20, 30, 40].forEach(time => metrics.add(time));
  assert.equal(metrics.summary().sampleCount, 3);
  assert.equal(metrics.summary().averageFrameMs, 10);
});

test('ignores invalid, non-positive, and background-tab-sized gaps', () => {
  const metrics = new RollingFrameMetrics();
  [0, 16, 16, 32, 5000, 5016].forEach(time => metrics.add(time));
  assert.equal(metrics.summary().sampleCount, 3);
  assert.equal(metrics.summary().averageFrameMs, 16);
});

test('reset clears samples and timestamp history', () => {
  const metrics = new RollingFrameMetrics();
  metrics.add(0);
  metrics.add(16);
  metrics.reset();
  assert.deepEqual(metrics.summary(), { fps: 0, averageFrameMs: 0, p95FrameMs: 0, sampleCount: 0 });
});
