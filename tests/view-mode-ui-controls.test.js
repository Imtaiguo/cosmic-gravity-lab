import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindViewModeControls } from '../src/ui/view-mode-controls.js';

function setup() {
  const elements = new Map();
  const $ = id => {
    if (!elements.has(id)) elements.set(id, {});
    return elements.get(id);
  };
  const calls = [];
  const actions = Object.fromEntries(
    ['toggleViewMode', 'orbitSelected', 'enterFreeCamera'].map(name => [name, (...args) => calls.push([name, ...args])])
  );
  bindViewModeControls({ $, actions });
  return { $, calls };
}

test('view mode and camera buttons delegate to application actions', () => {
  const { $, calls } = setup();
  $('view-mode').onclick();
  $('orbit-selected').onclick();
  $('free-camera').onclick();
  assert.deepEqual(calls, [
    ['toggleViewMode'], ['orbitSelected'], ['enterFreeCamera']
  ]);
});

test('main delegates view mode control registration to the UI module', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /import \{ bindViewModeControls \} from '\.\/ui\/view-mode-controls\.js'/);
  assert.match(source, /bindViewModeControls\(\{\s*\$,\s*actions:/);
  assert.doesNotMatch(source, /\$\('view-mode'\)\.onclick/);
  assert.doesNotMatch(source, /\$\('orbit-selected'\)\.onclick/);
  assert.doesNotMatch(source, /\$\('free-camera'\)\.onclick/);
});
