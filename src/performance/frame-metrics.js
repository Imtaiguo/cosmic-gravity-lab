export class RollingFrameMetrics {
  constructor(maxSamples = 120) {
    this.maxSamples = Math.max(2, Math.floor(maxSamples));
    this.samples = [];
    this.previousTimestamp = null;
  }

  add(timestamp) {
    if (!Number.isFinite(timestamp)) return;
    if (this.previousTimestamp !== null) {
      const delta = timestamp - this.previousTimestamp;
      if (delta > 0 && delta <= 1000) {
        this.samples.push(delta);
        if (this.samples.length > this.maxSamples) this.samples.shift();
      }
    }
    this.previousTimestamp = timestamp;
  }

  summary() {
    if (!this.samples.length) return { fps: 0, averageFrameMs: 0, p95FrameMs: 0, sampleCount: 0 };
    const sorted = [...this.samples].sort((a, b) => a - b);
    const averageFrameMs = this.samples.reduce((sum, value) => sum + value, 0) / this.samples.length;
    const p95Index = Math.max(0, Math.ceil(sorted.length * 0.95) - 1);
    return {
      fps: 1000 / averageFrameMs,
      averageFrameMs,
      p95FrameMs: sorted[p95Index],
      sampleCount: this.samples.length
    };
  }

  reset() {
    this.samples.length = 0;
    this.previousTimestamp = null;
  }
}
