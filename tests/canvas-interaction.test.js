import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindCanvasInteractions } from '../src/view/canvas-interaction.js';

class FakeTarget {
  constructor() { this.listeners = new Map(); this.classList = { toggle() {}, remove() {}, add() {} }; }
  addEventListener(type, callback, options) {
    const entries = this.listeners.get(type) || [];
    entries.push({ callback, options });
    this.listeners.set(type, entries);
  }
  dispatch(type, event = {}) {
    for (const entry of this.listeners.get(type) || []) entry.callback({ preventDefault() {}, ...event });
  }
  setPointerCapture() {}
  querySelector() { return this.lockedCanvas || null; }
}

function setup(viewMode = '2d') {
  const previous = { document: globalThis.document, window: globalThis.window, ratio: globalThis.devicePixelRatio };
  const document = new FakeTarget();
  document.pointerLockElement = null;
  const window = new FakeTarget();
  globalThis.document = document;
  globalThis.window = window;
  globalThis.devicePixelRatio = 1;
  const canvas = new FakeTarget();
  canvas.width = 800; canvas.height = 600;
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  const wrap = new FakeTarget();
  const webglStage = new FakeTarget(); webglStage.lockedCanvas = canvas;
  const state = {
    viewMode, camera: { x: 0, y: 0, scale: 2 },
    camera3d: { targetId: null, target: { x: 0, y: 0, z: 0 }, distance: 10 },
    orbit: { yaw: 0, pitch: 0 }, bodySizeScale: 1,
    followDistance: null, toggles: 0, selections: 0, draws: 0, unlocks: 0, freeFlight: null
  };
  const controller = bindCanvasInteractions({
    canvas, wrap, webglStage, $: () => wrap,
    getViewMode: () => state.viewMode,
    getCamera: () => state.camera,
    getCamera3d: () => state.camera3d,
    getOrbit: () => state.orbit,
    getFreeFlight: () => state.freeFlight,
    getBodies: () => [{ x: 0, y: 0, z: 0 }],
    getBodySizeScale: () => state.bodySizeScale,
    setBodySizeScale: value => { state.bodySizeScale = value; },
    getSolarRenderer: () => ({}),
    cameraTarget: () => state.camera3d.target,
    cameraBasis: () => ({ right: { x: 0, y: 1, z: 0 }, forward: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 0, z: 1 } }),
    selectAt: () => { state.selections++; return false; },
    unlockTargetFollow: () => { state.unlocks++; },
    setTargetFollowDistance: value => { state.followDistance = value; },
    draw: () => { state.draws++; },
    toggleRun: () => { state.toggles++; }, toast: () => {}
  });
  return { document, window, canvas, wrap, state, controller, restore() {
    if (previous.document === undefined) delete globalThis.document; else globalThis.document = previous.document;
    if (previous.window === undefined) delete globalThis.window; else globalThis.window = previous.window;
    if (previous.ratio === undefined) delete globalThis.devicePixelRatio; else globalThis.devicePixelRatio = previous.ratio;
  }};
}

test('2D pointer drag pans the camera without changing the simulation', () => {
  const env = setup();
  try {
    env.wrap.dispatch('pointerdown', { clientX: 50, clientY: 50, pointerId: 1, button: 0 });
    env.wrap.dispatch('pointermove', { clientX: 60, clientY: 70 });
    assert.equal(env.state.camera.x, -5);
    assert.equal(env.state.camera.y, -10);
    assert.equal(env.state.selections, 1);
    assert.ok(env.state.draws > 0);
  } finally { env.restore(); }
});

test('3D keyboard movement and wheel zoom update the camera and target-follow distance', () => {
  const env = setup('3d');
  try {
    env.window.dispatch('keydown', { code: 'KeyW', target: { closest: () => null } });
    env.controller.updateCameraMovement(1);
    assert.ok(env.state.camera3d.target.x > 0);
    assert.equal(env.state.unlocks, 1);
    env.wrap.dispatch('wheel', { deltaY: -1 });
    assert.equal(env.state.camera3d.distance, 8.8);
    assert.equal(env.state.followDistance, 8.8);
  } finally { env.restore(); }
});

test('P toggles playback in 3D and clear releases held movement keys', () => {
  const env = setup('3d');
  try {
    env.window.dispatch('keydown', { code: 'KeyP', target: { closest: () => null } });
    assert.equal(env.state.toggles, 1);
    env.window.dispatch('keydown', { code: 'KeyW', target: { closest: () => null } });
    env.controller.clear();
    const before = { ...env.state.camera3d.target };
    env.controller.updateCameraMovement(1);
    assert.deepEqual(env.state.camera3d.target, before);
  } finally { env.restore(); }
});


test('main entry point delegates pointer and keyboard handling to the interaction controller', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /bindCanvasInteractions\(/);
  assert.match(source, /canvasInteractions\.updateCameraMovement\(elapsed\)/);
  assert.match(source, /canvasInteractions\.clear\(\)/);
  assert.doesNotMatch(source, /addEventListener\('pointerdown'/);
  assert.doesNotMatch(source, /addEventListener\('pointermove'/);
  assert.doesNotMatch(source, /addEventListener\('keydown'/);
});


test('free roam uses pointer-lock mouse look, FPS movement, and wheel speed scaling', () => {
  const env = setup('3d');
  try {
    env.state.freeFlight = {
      active: true, position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
      yaw: 0, pitch: 0, speedMultiplier: 1
    };
    env.document.pointerLockElement = env.canvas;
    env.document.dispatch('pointerlockchange');
    env.document.dispatch('mousemove', { movementX: 20, movementY: -10 });
    assert.ok(env.state.freeFlight.yaw < 0);
    assert.ok(env.state.freeFlight.pitch > 0);
    env.window.dispatch('keydown', { code: 'KeyW', target: { closest: () => null } });
    env.controller.updateCameraMovement(0.05);
    assert.ok(env.state.freeFlight.position.z < 0);
    env.wrap.dispatch('wheel', { deltaY: -1 });
    assert.ok(env.state.freeFlight.speedMultiplier > 1);
    env.document.pointerLockElement = null;
    env.document.dispatch('pointerlockchange');
    assert.deepEqual(env.state.freeFlight.velocity, { x: 0, y: 0, z: 0 });
  } finally { env.restore(); }
});
