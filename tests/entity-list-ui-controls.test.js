import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindEntityListControls } from '../src/ui/entity-list-controls.js';

function root() {
  const listeners = {};
  const children = new Set();
  return {
    listeners, children,
    addEventListener(type, callback) { listeners[type] = callback; },
    contains(item) { return children.has(item); },
    click(item) { listeners.click({ target: { closest: selector => selector === '[data-scene-key]' ? item : selector === '[data-body-id]' ? item : null } }); }
  };
}

test('scene list delegates clicks for rendered scene items only', () => {
  const sceneList = root(), bodyList = root(), calls = [];
  const scene = { dataset: { sceneKey: 'kepler' } };
  const outside = { dataset: { sceneKey: 'solar' } };
  sceneList.children.add(scene);
  bindEntityListControls({ sceneList, bodyList, onSceneSelect: key => calls.push(['scene', key]), onBodySelect: id => calls.push(['body', id]) });
  sceneList.click(scene);
  sceneList.click(outside);
  assert.deepEqual(calls, [['scene', 'kepler']]);
});

test('body list delegates selection using stable body IDs', () => {
  const sceneList = root(), bodyList = root(), calls = [];
  const body = { dataset: { bodyId: 'planet-42' } };
  bodyList.children.add(body);
  bindEntityListControls({ sceneList, bodyList, onSceneSelect: key => calls.push(['scene', key]), onBodySelect: id => calls.push(['body', id]) });
  bodyList.click(body);
  assert.deepEqual(calls, [['body', 'planet-42']]);
});

test('main delegates dynamic scene and body list clicks to UI module', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /import \{ bindEntityListControls \} from '\.\/ui\/entity-list-controls\.js'/);
  assert.match(source, /bindEntityListControls\(\{/);
  assert.doesNotMatch(source, /b\.onclick=\(\)=>loadScene\(key\)/);
  assert.doesNotMatch(source, /el\.onclick=\(\)=>\{selectedId=b\.id/);
});
