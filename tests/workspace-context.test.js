import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveWorkspaceContext } from '../src/workspaces/context.js';

test('valid explicit scene links continue to select their dedicated workspaces', () => {
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'solar',
    declaredWorkspace: 'free-exploration'
  }), { workspaceMode: 'solar-system', requestedScene: 'solar' });

  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'kepler2',
    declaredWorkspace: 'solar-system'
  }), { workspaceMode: 'kepler', requestedScene: 'kepler2' });
});

test('unknown scene overrides fall back to the declared solar-system page default', () => {
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'unknown',
    declaredWorkspace: 'solar-system'
  }), { workspaceMode: 'solar-system', requestedScene: 'solar' });
});

test('unknown scene overrides fall back to the declared Kepler page default', () => {
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'unknown',
    declaredWorkspace: 'kepler'
  }), { workspaceMode: 'kepler', requestedScene: 'kepler' });
});

test('unknown scene overrides fall back to the free-exploration default', () => {
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'unknown',
    declaredWorkspace: 'free-exploration'
  }), { workspaceMode: 'free-exploration', requestedScene: 'binary' });
});

test('missing scene overrides preserve the page default resolution contract', () => {
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: null,
    declaredWorkspace: 'solar-system'
  }), { workspaceMode: 'solar-system', requestedScene: null });

  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: null,
    declaredWorkspace: null
  }), { workspaceMode: 'free-exploration', requestedScene: null });
});

test('escape experiment scene belongs to the Newton workspace', () => {
 assert.deepEqual(resolveWorkspaceContext({requestedScene:'escape',declaredWorkspace:'kepler'}),
  {workspaceMode:'newton',requestedScene:'escape'});
});

test('Newton workspace default keeps the escape experiment on its dedicated page', () => {
 assert.deepEqual(resolveWorkspaceContext({requestedScene:'unknown',declaredWorkspace:'newton'}),
  {workspaceMode:'newton',requestedScene:'escape'});
});

test('circular orbital velocity experiment belongs to the Newton workspace', () => {
 assert.deepEqual(resolveWorkspaceContext({requestedScene:'circular',declaredWorkspace:'kepler'}),
  {workspaceMode:'newton',requestedScene:'circular'});
});
