import test from 'node:test';
import assert from 'node:assert/strict';
import { createSolarRendererLifecycle } from '../src/render/solar-renderer-lifecycle.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

test('loads the renderer once and reuses the ready instance', async () => {
  const container = {};
  const calls = { loads: 0, creates: 0, progress: 0, ready: 0 };
  class Renderer {
    constructor(target, onProgress) {
      assert.equal(target, container);
      calls.creates++;
      onProgress({ completed: 0, total: 1, failed: [] });
      this.ready = true;
    }
    dispose() {}
  }
  const lifecycle = createSolarRendererLifecycle({
    container,
    loadRenderer: async () => { calls.loads++; return Renderer; },
    onProgress: () => calls.progress++,
    onReady: () => calls.ready++
  });

  const [first, second] = await Promise.all([lifecycle.ensure(), lifecycle.ensure()]);
  assert.equal(first, second);
  assert.equal(await lifecycle.ensure(), first);
  assert.equal(calls.loads, 1);
  assert.equal(calls.creates, 1);
  assert.equal(calls.progress, 1);
  assert.equal(lifecycle.getRenderer(), first);
});

test('does not report readiness after deactivation during lazy loading', async () => {
  const gate = deferred();
  const calls = { ready: 0, deactivated: 0 };
  class Renderer { constructor() { this.ready = true; } dispose() {} }
  const lifecycle = createSolarRendererLifecycle({
    container: {},
    loadRenderer: () => gate.promise,
    onReady: () => calls.ready++,
    onDeactivate: () => calls.deactivated++
  });

  const activation = lifecycle.activate();
  lifecycle.deactivate();
  gate.resolve(Renderer);
  await activation;
  assert.equal(calls.ready, 0);
  assert.equal(calls.deactivated, 1);
  assert.ok(lifecycle.getRenderer());
});

test('can activate again after a pending activation was deactivated', async () => {
  const gate = deferred();
  const calls = { ready: 0 };
  class Renderer { constructor() { this.ready = true; } dispose() {} }
  const lifecycle = createSolarRendererLifecycle({
    container: {},
    loadRenderer: () => gate.promise,
    onReady: () => calls.ready++
  });

  const first = lifecycle.activate();
  lifecycle.deactivate();
  const second = lifecycle.activate();
  gate.resolve(Renderer);
  await Promise.all([first, second]);
  assert.equal(calls.ready, 1);
});

test('reports load errors and permits a later retry', async () => {
  let attempts = 0;
  const errors = [];
  class Renderer { constructor() { this.ready = true; } dispose() {} }
  const lifecycle = createSolarRendererLifecycle({
    container: {},
    loadRenderer: async () => {
      attempts++;
      if (attempts === 1) throw new Error('WebGL unavailable');
      return Renderer;
    },
    onError: error => errors.push(error.message)
  });

  assert.equal(await lifecycle.activate(), null);
  const renderer = await lifecycle.ensure();
  assert.ok(renderer);
  assert.deepEqual(errors, ['WebGL unavailable']);
  assert.equal(attempts, 2);
});

test('disposes the renderer once and invalidates an in-flight import', async () => {
  const gate = deferred();
  const calls = { created: 0, disposed: 0 };
  class Renderer {
    constructor() { calls.created++; this.ready = true; }
    dispose() { calls.disposed++; }
  }
  const lifecycle = createSolarRendererLifecycle({
    container: {},
    loadRenderer: () => gate.promise
  });

  const pending = lifecycle.ensure();
  lifecycle.dispose();
  gate.resolve(Renderer);
  assert.equal(await pending, null);
  assert.equal(calls.created, 0);
  assert.equal(calls.disposed, 0);
  assert.equal(lifecycle.getRenderer(), null);
  await assert.rejects(lifecycle.ensure(), /disposed/);
});

test('main delegates WebGL renderer lifecycle to the controller', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /createSolarRendererLifecycle\(/);
  assert.match(source, /solarRendererLifecycle\.activate\(\)/);
  assert.match(source, /solarRendererLifecycle\.deactivate\(\)/);
  assert.match(source, /solarRendererLifecycle\.getRenderer\(\)/);
  assert.doesNotMatch(source, /solarRendererPromise/);
});
