import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindCoreControls } from '../src/ui/core-controls.js';

function setup() {
  const elements = new Map();
  const $ = id => {
    if (!elements.has(id)) elements.set(id, {});
    return elements.get(id);
  };
  const calls = [];
  const actions = Object.fromEntries([
    'toggleRun', 'step', 'jumpToTime', 'jumpToDate', 'reset', 'centerView',
    'clearTrails', 'gravityInput', 'softeningInput', 'collisionChange',
    'trailLengthInput', 'speedInput', 'draw'
  ].map(name => [name, (...args) => calls.push([name, ...args])]));
  bindCoreControls({ $, actions });
  return { $, calls, actions };
}

test('shared simulation buttons delegate to their corresponding actions', () => {
  const { $, calls } = setup();
  for (const [id, action] of [
    ['play-btn', 'toggleRun'], ['step-btn', 'step'],
    ['jump-time', 'jumpToTime'], ['jump-date', 'jumpToDate'],
    ['restart-btn', 'reset'], ['reset-scene', 'reset'],
    ['center-view', 'centerView'], ['clear-trails', 'clearTrails']
  ]) $(id).onclick();
  assert.deepEqual(calls.map(([name]) => name), [
    'toggleRun', 'step', 'jumpToTime', 'jumpToDate',
    'reset', 'reset', 'centerView', 'clearTrails'
  ]);
});

test('shared simulation inputs delegate without transforming their events', () => {
  const { $, calls } = setup();
  const event = { target: { value: '2.5', checked: true } };
  for (const [id, property, action] of [
    ['g-control', 'oninput', 'gravityInput'],
    ['soft-control', 'oninput', 'softeningInput'],
    ['collision-control', 'onchange', 'collisionChange'],
    ['trail-length', 'oninput', 'trailLengthInput'],
    ['speed-control', 'oninput', 'speedInput']
  ]) $(id)[property](event);
  assert.deepEqual(calls, [
    ['gravityInput', event], ['softeningInput', event],
    ['collisionChange', event], ['trailLengthInput', event],
    ['speedInput', event]
  ]);
});

test('visual toggles share the draw action', () => {
  const { $, calls } = setup();
  for (const id of ['trail-control', 'vector-control', 'gravity-control', 'labels-control']) {
    $(id).onchange();
  }
  assert.deepEqual(calls, [['draw'], ['draw'], ['draw'], ['draw']]);
});

test('main delegates shared simulation control binding to the UI module', () => {
  const source = readFileSync('src/main.js', 'utf8');
  assert.match(source, /import \{ bindCoreControls \} from '\.\/ui\/core-controls\.js'/);
  assert.match(source, /bindCoreControls\(\{\s*\$,\s*actions:/);
  assert.doesNotMatch(source, /\$\('play-btn'\)\.onclick/);
  assert.doesNotMatch(source, /\$\('g-control'\)\.oninput/);
});
