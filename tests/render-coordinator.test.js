import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderFrame } from '../src/view/render-coordinator.js';

test('3D mode delegates to the Solar System renderer when it is ready', () => {
  const calls = [];
  const renderer = { render: (...args) => calls.push(args) };
  const state = { bodies: [{ id: 'earth' }], camera: { distance: 10 }, orbit: { yaw: .2 }, selectedId: 'earth', trails: new Map() };
  const result = renderFrame({
    viewMode: '3d', solarRenderer: renderer, ...state,
    showTrails: true, showLabels: false,
    renderCanvas: () => assert.fail('Canvas renderer should not run in ready 3D mode')
  });
  assert.equal(result, '3d');
  assert.deepEqual(calls, [[state.bodies, state.camera, state.orbit, 'earth', state.trails, true, false]]);
});

test('2D mode delegates to the canvas renderer', () => {
  let calls = 0;
  const result = renderFrame({ viewMode: '2d', solarRenderer: null, bodies: [], camera: {}, orbit: {}, selectedId: null, trails: new Map(), showTrails: false, showLabels: true, renderCanvas: () => calls++ });
  assert.equal(result, 'canvas');
  assert.equal(calls, 1);
});

test('3D mode retains the canvas fallback while the WebGL renderer is unavailable', () => {
  let calls = 0;
  const result = renderFrame({ viewMode: '3d', solarRenderer: null, bodies: [], camera: {}, orbit: {}, selectedId: null, trails: new Map(), showTrails: false, showLabels: true, renderCanvas: () => calls++ });
  assert.equal(result, 'canvas');
  assert.equal(calls, 1);
});

test('main entry point delegates renderer selection to the coordinator', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /import \{ renderFrame \} from '\.\/view\/render-coordinator\.js'/);
  assert.match(source, /function drawCanvasScene\(\)/);
  assert.match(source, /function draw\(\)\{renderFrame\(/);
  assert.doesNotMatch(source, /solarRenderer\.render\(system\.bodies/);
});
