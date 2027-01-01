import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderCanvas2D } from '../src/render/canvas-2d.js';

function createContext() {
  const calls = [];
  const ctx = new Proxy({ calls, createRadialGradient: (...args) => ({ addColorStop: (...stop) => calls.push(['colorStop', ...stop]), args }) }, {
    set(target, key, value) { target[key] = value; return true; },
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => calls.push([key, ...args]);
    }
  });
  return ctx;
}

function baseOptions(overrides = {}) {
  const body = { id: 'earth', name: 'Earth', x: 1, y: 2, z: 0, vx: .1, vy: .2, vz: 0, radius: 2, color: '#55aaff' };
  return {
    canvas: { width: 120, height: 80 },
    ctx: createContext(),
    bodies: [body],
    stars: [{ x: .25, y: .5, r: 1, a: .7 }],
    viewMode: '2d',
    worldToScreen: (x, y) => ({ x: x + 10, y: y + 20, visible: true, focal: 100, depth: 10 }),
    bodySizeScale: 1,
    selectedId: 'earth',
    sortBodiesByDepth: bodies => bodies,
    sceneKey: 'binary',
    trails: new Map(),
    pixelRatio: 2,
    showGravity: false,
    showTrails: false,
    showVectors: false,
    showLabels: false,
    drawKeplerConicGuide: () => {},
    drawKeplerPreviewGuide: () => {},
    drawKeplerSectors: () => {},
    ...overrides
  };
}

test('does not draw when the canvas has no drawable area', () => {
  const ctx = createContext();
  renderCanvas2D(baseOptions({ canvas: { width: 0, height: 80 }, ctx }));
  assert.deepEqual(ctx.calls, []);
});

test('draws the background, stars, bodies, and selection marker', () => {
  const options = baseOptions();
  renderCanvas2D(options);
  const names = options.ctx.calls.map(call => call[0]);
  assert.ok(names.includes('clearRect'));
  assert.ok(names.includes('fillRect'));
  assert.ok(names.includes('arc'));
  assert.ok(names.includes('setLineDash'));
  assert.equal(options.ctx.globalAlpha, 1);
});

test('keeps Kepler overlays and only draws the first-law experiment body trail', () => {
  const options = baseOptions({
    bodies: [
      { id: 'central-star', name: 'Star', x: 0, y: 0, z: 0, vx: 0, vy: 0, radius: 4, color: '#ffffff' },
      { id: 'test-planet', name: 'Planet', x: 2, y: 0, z: 0, vx: 0, vy: 1, radius: 1, color: '#55aaff' }
    ],
    sceneKey: 'kepler',
    showTrails: true,
    trails: new Map([
      ['central-star', [{ x: 0, y: 0, z: 0 }]],
      ['test-planet', [{ x: 1, y: 0, z: 0 }]]
    ])
  });
  const overlays = [];
  options.drawKeplerConicGuide = () => overlays.push('conic');
  options.drawKeplerPreviewGuide = () => overlays.push('preview');
  options.drawKeplerSectors = () => overlays.push('sectors');
  renderCanvas2D(options);
  assert.deepEqual(overlays, ['conic', 'preview', 'sectors']);
  assert.ok(options.ctx.calls.some(call => call[0] === 'lineTo' && call[1] === 12 && call[2] === 20));
  assert.ok(options.ctx.calls.some(call => call[0] === 'save'));
});

test('main entry point delegates canvas rendering to the extracted renderer', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /import \{ renderCanvas2D \} from '\.\/render\/canvas-2d\.js'/);
  assert.match(source, /function drawCanvasScene\(\)\{renderCanvas2D\(/);
  assert.doesNotMatch(source, /function drawCanvasScene\(\)[\s\S]*?ctx\.createRadialGradient/);
});
