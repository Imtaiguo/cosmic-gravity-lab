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
  querySelector() { return null; }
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
  webglStage.querySelector = () => canvas;
  canvas.requestPointerLock = () => { document.pointerLockElement = canvas; document.dispatch('pointerlockchange'); return Promise.resolve(); };
  document.exitPointerLock = () => { document.pointerLockElement = null; document.dispatch('pointerlockchange'); };
  const state = {
    viewMode, camera: { x: 0, y: 0, scale: 2 },
    camera3d: { targetId: null, target: { x: 0, y: 0, z: 0 }, distance: 10 },
    orbit: { yaw: 0, pitch: 0 }, bodySizeScale: 1,
    followDistance: null, toggles: 0, selections: 0, draws: 0, unlocks: 0, freeFlight: null, hint: '', multiplier: 1
  };
  const controller = bindCanvasInteractions({
    canvas, wrap, webglStage, $: () => wrap,
    getViewMode: () => state.viewMode,
    getCamera: () => state.camera,
    getCamera3d: () => state.camera3d,
    getOrbit: () => state.orbit,
    getFreeFlight: () => state.freeFlight,
    getBodies: () => [{ x: 0, y: 0, z: 0 }],
    onFreeFlightHint: message => { state.hint = message; },
    onFreeFlightSpeed: value => { state.multiplier = value; },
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


test('ordinary 3D orbit observation does not request pointer lock or use locked mouse deltas', () => {
  const env = setup('3d');
  try {
    env.wrap.dispatch('pointerdown', { clientX: 100, clientY: 100, pointerId: 1, button: 0 });
    assert.equal(env.document.pointerLockElement, null);
    assert.equal(env.state.selections, 1);

    env.wrap.dispatch('pointermove', {
      clientX: 110, clientY: 90, movementX: 500, movementY: 500
    });
    assert.equal(env.state.orbit.yaw, -0.08);
    assert.equal(env.state.orbit.pitch, 0.08);

    // Even if a lock is present externally, movementX/movementY must not drive orbit.
    env.document.pointerLockElement = env.canvas;
    const orbit = { ...env.state.orbit };
    env.wrap.dispatch('pointermove', {
      clientX: 110, clientY: 90, movementX: 80, movementY: -60
    });
    assert.deepEqual(env.state.orbit, orbit);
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


test('FPS mouse look is pointer-locked and leaves the camera position fixed', () => {
  const env = setup('3d');
  try {
    env.state.freeFlight = {
      active: true, position: { x: 1, y: 2, z: 3 }, velocity: { x: 0, y: 0, z: 0 },
      yaw: 0, pitch: 0, speedMultiplier: 1
    };
    const start = { ...env.state.freeFlight.position };
    const originalTarget = { ...env.state.camera3d.target };
    env.wrap.dispatch('pointerdown', { clientX: 100, clientY: 100, pointerId: 1, button: 0 });
    assert.equal(env.document.pointerLockElement, env.canvas);
    env.document.dispatch('mousemove', { movementX: -35, movementY: 12 });
    assert.notEqual(env.state.freeFlight.yaw, 0);
    assert.notEqual(env.state.freeFlight.pitch, 0);
    assert.deepEqual(env.state.freeFlight.position, start);
    assert.deepEqual(env.state.camera3d.target, originalTarget);
    assert.match(env.state.hint, /WASD 飞行/);

    // A frame with no movement keys must not move the camera or rewrite orbit target.
    env.controller.updateCameraMovement(.05);
    assert.deepEqual(env.state.freeFlight.position, start);
    assert.deepEqual(env.state.camera3d.target, originalTarget);

    env.window.dispatch('keydown', { code: 'KeyW', target: { closest: () => null } });
    env.controller.updateCameraMovement(.05);
    assert.ok(env.state.freeFlight.position.y < start.y);
    assert.deepEqual(env.state.camera3d.target, originalTarget);
  } finally { env.restore(); }
});

test('FPS unlock clears keys and inertia; wheel changes flight speed, not orbit distance', () => {
  const env = setup('3d');
  try {
    env.state.freeFlight = {
      active: true, position: { x: 0, y: 0, z: 0 }, velocity: { x: 2, y: 1, z: 0 },
      yaw: 0, pitch: 0, speedMultiplier: 1
    };
    env.document.pointerLockElement = env.canvas;
    env.document.dispatch('pointerlockchange');
    env.window.dispatch('keydown', { code: 'KeyW', target: { closest: () => null } });
    env.wrap.dispatch('wheel', { deltaY: -1 });
    assert.ok(env.state.multiplier > 1);
    assert.equal(env.state.camera3d.distance, 10);
    env.document.exitPointerLock();
    assert.deepEqual(env.state.freeFlight.velocity, { x: 0, y: 0, z: 0 });
    assert.equal(env.state.hint, '点击画布继续控制视角');
    env.window.dispatch('blur');
    env.controller.updateCameraMovement(.05);
    assert.deepEqual(env.state.freeFlight.velocity, { x: 0, y: 0, z: 0 });
  } finally { env.restore(); }
});


test('FPS render path bypasses orbit targeting and exposes a camera-pose diagnostic', () => {
  const renderer = readFileSync('src/render/solar-system-3d.js', 'utf8');
  const main = readFileSync('src/main.js', 'utf8');
  const interaction = readFileSync('src/view/canvas-interaction.js', 'utf8');
  const flightBranchStart = renderer.indexOf('if(flight?.active){');
  const flightBranch = renderer.slice(flightBranchStart, renderer.indexOf('}else{', flightBranchStart));
  assert.match(flightBranch, /rotation\.order='YXZ'/);
  assert.match(flightBranch, /rotation\.set\(flight\.pitch,flight\.yaw,0,'YXZ'\)/);
  assert.doesNotMatch(flightBranch, /lookAt\s*\(/);
  assert.match(flightBranch, /console\.log\('\[FPS Free Flight\] camera pose'/);
  assert.match(main, /function updateTargetFollow\(elapsed\)\{if\(freeFlight\.active\|\|!targetFollow\.activeTargetId\)return;/);
  assert.doesNotMatch(interaction, /getCamera3d\(\)\.target\s*=\s*\{\s*\.\.\.flight\.position\s*\}/);
});


test('FPS pointer-lock rejection falls back to left-button look without orbit or target mutation', async () => {
  const env = setup('3d');
  try {
    env.state.freeFlight = {
      active: true, position: { x: 4, y: 5, z: 6 }, velocity: { x: 0, y: 0, z: 0 },
      yaw: 0, pitch: 0, speedMultiplier: 1
    };
    const position = { ...env.state.freeFlight.position };
    const target = { ...env.state.camera3d.target };
    env.canvas.requestPointerLock = () => Promise.reject(new Error('not permitted'));
    env.wrap.dispatch('pointerdown', { clientX: 100, clientY: 100, pointerId: 7, button: 0 });
    await Promise.resolve();
    env.wrap.dispatch('pointermove', {
      clientX: 115, clientY: 90, pointerId: 7, buttons: 1, movementX: -24, movementY: 12
    });
    assert.notEqual(env.state.freeFlight.yaw, 0);
    assert.notEqual(env.state.freeFlight.pitch, 0);
    assert.deepEqual(env.state.freeFlight.position, position);
    assert.deepEqual(env.state.camera3d.target, target);
    assert.deepEqual(env.state.orbit, { yaw: 0, pitch: 0 });
    assert.ok(env.state.draws > 0);
  } finally { env.restore(); }
});

test('active FPS pointerdown never creates an orbit-rotate drag, even without Pointer Lock support', () => {
  const env = setup('3d');
  try {
    env.state.freeFlight = {
      active: true, position: { x: 1, y: 2, z: 3 }, velocity: { x: 0, y: 0, z: 0 },
      yaw: 0, pitch: 0, speedMultiplier: 1
    };
    env.canvas.requestPointerLock = undefined;
    env.wrap.dispatch('pointerdown', { clientX: 100, clientY: 100, pointerId: 8, button: 0 });
    env.wrap.dispatch('pointermove', { clientX: 110, clientY: 100, pointerId: 8, buttons: 1, movementX: 10, movementY: 0 });
    assert.notEqual(env.state.freeFlight.yaw, 0);
    assert.deepEqual(env.state.orbit, { yaw: 0, pitch: 0 });
    assert.deepEqual(env.state.camera3d.target, { x: 0, y: 0, z: 0 });
  } finally { env.restore(); }
});

test('main keeps the solar-system FPS entry active through view switching and view resets', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /enterFreeCamera:\(\)=>enterFreeCamera\(\)/);
  const controls = readFileSync('src/ui/view-mode-controls.js', 'utf8');
  assert.match(controls, /\$\('free-camera'\)\.onclick = actions\.enterFreeCamera/);
  assert.match(source, /if\(sceneRuntime\.activeScene==='solar'\)enterFreeCamera\(\)/);
  assert.match(source, /function loadOrbitalScene[\s\S]*?enterFreeCamera\(\)/);
  assert.match(source, /function resetFreeFlightPose\(/);
  assert.match(source, /if\(keepFreeFlight\)resetFreeFlightPose/);
  const center = source.slice(source.indexOf('centerView:()=>'), source.indexOf('clearTrails:()=>'));
  assert.match(center, /if\(freeFlight\.active\)resetFreeFlightPose/);
  assert.doesNotMatch(center, /exitFreeCamera\(\)/);
});
