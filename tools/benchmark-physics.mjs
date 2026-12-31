import os from 'node:os';
import { performance } from 'node:perf_hooks';
import { GravitySystem } from '../src/physics/system.js';
import { buildSolarSystemFromOrbitalElements } from '../src/ephemeris/orbital-elements.js';

const SAMPLE_COUNT = 5;
const WARMUP_STEPS = 6;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function makeSyntheticBodies(count) {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - 2 * (i + 0.5) / count;
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = GOLDEN_ANGLE * i;
    const x = 10 * radial * Math.cos(angle);
    const z = 10 * radial * Math.sin(angle);
    return {
      id: `bench-${i}`,
      name: `Benchmark body ${i}`,
      mass: 1 + (i % 7) * 0.1,
      x,
      y: 10 * y,
      z,
      vx: -z * 0.0005,
      vy: 0,
      vz: x * 0.0005,
      radius: 0.01,
      color: '#ffffff',
      type: 'planet'
    };
  });
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function measure({ name, bodies, G, softening, steps }) {
  const makeSystem = () => new GravitySystem({
    bodies,
    G,
    softening,
    collision: false
  });

  const warmup = makeSystem();
  for (let i = 0; i < WARMUP_STEPS; i++) warmup.step(0.0005);

  const samples = [];
  for (let sample = 0; sample < SAMPLE_COUNT; sample++) {
    const system = makeSystem();
    const start = performance.now();
    for (let i = 0; i < steps; i++) system.step(0.0005);
    samples.push((performance.now() - start) / steps);
  }

  const pairsPerStep = bodies.length * (bodies.length - 1) / 2;
  const medianMs = median(samples);
  const pairEvaluationsPerSecond = pairsPerStep * 2 * 1000 / medianMs;

  return {
    name,
    bodies: bodies.length,
    stepsPerSample: steps,
    medianMsPerStep: medianMs,
    pairEvaluationsPerSecond
  };
}

const solar = buildSolarSystemFromOrbitalElements('2026-12-31');
const cases = [
  {
    name: 'Solar System (Kepler initial state)',
    bodies: solar.bodies,
    G: solar.G,
    softening: solar.softening,
    steps: 3000
  },
  ...[
    { count: 50, steps: 300 },
    { count: 100, steps: 100 },
    { count: 500, steps: 10 },
    { count: 1000, steps: 3 },
    { count: 2000, steps: 2 },
    { count: 3000, steps: 1 }
  ].map(({ count, steps }) => ({
    name: `Synthetic N-body (${count})`,
    bodies: makeSyntheticBodies(count),
    G: 0.001,
    softening: 0.1,
    steps
  }))
];

console.log('Cosmic Gravity Lab · Physics performance baseline');
console.log(`Node ${process.version} · ${os.platform()} ${os.arch()} · ${os.cpus()[0]?.model ?? 'CPU unknown'}`);
console.log(`Warm-up: ${WARMUP_STEPS} steps · Samples: ${SAMPLE_COUNT} · Collision merging: disabled`);
console.log('');
console.log('Scenario'.padEnd(36) + 'Bodies'.padStart(8) + 'Median ms/step'.padStart(18) + 'Pair eval/s'.padStart(18));
console.log('-'.repeat(80));

for (const item of cases) {
  const result = measure(item);
  console.log(
    result.name.padEnd(36) +
    String(result.bodies).padStart(8) +
    result.medianMsPerStep.toFixed(4).padStart(18) +
    (result.pairEvaluationsPerSecond / 1e6).toFixed(3).padStart(15) + ' M'
  );
}

console.log('');
console.log('Note: informational benchmark only; no pass/fail threshold is applied.');
console.log('Compare runs on the same runner class and Node version; do not compare unlike hardware.');
