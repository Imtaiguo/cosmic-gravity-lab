import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindInspectorControls } from '../src/ui/inspector-controls.js';

function setup() {
  const listeners = {};
  const buttons = new Set();
  const root = {
    addEventListener(type, callback) { listeners[type] = callback; },
    contains(button) { return buttons.has(button); },
    click(button) { listeners.click({ target: { closest: selector => selector === '[data-inspector-action]' ? button : null } }); }
  };
  const calls = [];
  bindInspectorControls({ root, onApply: () => calls.push('apply'), onDelete: () => calls.push('delete') });
  return { root, buttons, calls };
}

test('inspector delegates apply and delete actions', () => {
  const { root, buttons, calls } = setup();
  const apply = { dataset: { inspectorAction: 'apply' } };
  const remove = { dataset: { inspectorAction: 'delete' } };
  buttons.add(apply);
  buttons.add(remove);
  root.click(apply);
  root.click(remove);
  assert.deepEqual(calls, ['apply', 'delete']);
});

test('inspector ignores controls outside its root', () => {
  const { root, calls } = setup();
  root.click({ dataset: { inspectorAction: 'delete' } });
  assert.deepEqual(calls, []);
});

test('main delegates inspector button events to UI module', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /import \{ bindInspectorControls \} from '\.\/ui\/inspector-controls\.js'/);
  assert.match(source, /bindInspectorControls\(\{/);
  assert.doesNotMatch(source, /\$\('apply-edit'\)\.onclick/);
  assert.doesNotMatch(source, /\$\('delete-body'\)\.onclick/);
});
