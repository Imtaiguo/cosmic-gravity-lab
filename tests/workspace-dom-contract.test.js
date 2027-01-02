import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setHiddenIfPresent } from '../src/workspaces/dom-helpers.js';

const workspacePages = [
  ['free exploration', new URL('../explore/index.html', import.meta.url)],
  ['solar system', new URL('../solar-system/index.html', import.meta.url)],
  ['Kepler laboratory', new URL('../kepler/index.html', import.meta.url)],
  ['Newton laboratory', new URL('../newton/orbital-speed/index.html', import.meta.url)]
];

const requiredShellIds = [
  'universe',
  'canvas-wrap',
  'scene-list',
  'body-list',
  'play-btn',
  'speed-control',
  'run-state',
  'scene-description',
  'target-time',
  'toast'
];

test('every simulator workspace provides the shared startup DOM contract', () => {
  for (const [name, url] of workspacePages) {
    const html = readFileSync(url, 'utf8');
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
    for (const id of requiredShellIds) {
      assert.ok(ids.has(id), name + ' is missing required startup element #' + id);
    }
    assert.match(html, /<nav class="platform-top-nav"/, name + ' is missing platform navigation');
  }
});

test('optional experiment panels can be hidden when some are absent', () => {
  const elements = new Map([
    ['kepler-lab-panel', { hidden: false }],
    ['kepler-second-law-panel', { hidden: false }]
  ]);
  const getElement = id => elements.get(id) ?? null;

  assert.doesNotThrow(() => setHiddenIfPresent(getElement, [
    'kepler-lab-panel',
    'kepler-second-law-panel',
    'kepler-third-law-panel'
  ]));

  assert.equal(elements.get('kepler-lab-panel').hidden, true);
  assert.equal(elements.get('kepler-second-law-panel').hidden, true);
  assert.equal(elements.has('kepler-third-law-panel'), false);
});

test('optional panel helper can also reveal panels that exist', () => {
  const panel = { hidden: true };
  setHiddenIfPresent(id => id === 'kepler-lab-panel' ? panel : null,
    ['kepler-lab-panel'], false);
  assert.equal(panel.hidden, false);
});

test('shared scene loading uses the tested optional-panel helper', () => {
  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(source,
    /setHiddenIfPresent\(\$,\s*\['kepler-lab-panel','kepler-second-law-panel','kepler-third-law-panel','escape-velocity-panel','circular-orbit-panel'\],\s*true\)/);
});
