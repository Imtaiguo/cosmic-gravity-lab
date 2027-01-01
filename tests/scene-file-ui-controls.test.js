import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindSceneFileControls } from '../src/ui/scene-file-controls.js';

function setup() {
  const elements = new Map();
  const $ = id => {
    if (!elements.has(id)) elements.set(id, {
      clickCount: 0, showCount: 0, closeCount: 0,
      click() { this.clickCount++; },
      showModal() { this.showCount++; },
      close() { this.closeCount++; }
    });
    return elements.get(id);
  };
  const calls = [];
  const actions = Object.fromEntries(
    ['saveScene', 'exportScene', 'importScene'].map(name => [name, (...args) => calls.push([name, ...args])])
  );
  bindSceneFileControls({ $, actions });
  return { $, calls };
}

test('save and export buttons delegate to application actions', () => {
  const { $, calls } = setup();
  $('save-scene').onclick();
  $('export-scene').onclick();
  assert.deepEqual(calls, [['saveScene'], ['exportScene']]);
});

test('import button opens the file picker and file changes delegate to importer', () => {
  const { $, calls } = setup();
  const event = { target: { files: [{ name: 'scene.json' }] } };
  $('import-scene').onclick();
  $('file-input').onchange(event);
  assert.equal($('file-input').clickCount, 1);
  assert.deepEqual(calls, [['importScene', event]]);
});

test('help controls open and close the dialog', () => {
  const { $ } = setup();
  $('help-btn').onclick();
  $('close-help').onclick();
  assert.equal($('help-dialog').showCount, 1);
  assert.equal($('help-dialog').closeCount, 1);
});

test('main delegates scene file and help control binding to the UI module', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /import \{ bindSceneFileControls \} from '\.\/ui\/scene-file-controls\.js'/);
  assert.match(source, /bindSceneFileControls\(\{\s*\$,\s*actions:/);
  assert.doesNotMatch(source, /\$\('save-scene'\)\.onclick/);
  assert.doesNotMatch(source, /\$\('file-input'\)\.onchange/);
  assert.doesNotMatch(source, /\$\('help-btn'\)\.onclick/);
});
