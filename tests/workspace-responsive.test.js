import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const pages = ['../explore/index.html', '../solar-system/index.html', '../kepler/index.html', '../newton/orbital-speed/index.html'];

test('all simulation workspaces load the shared responsive stylesheet before shared component overrides', () => {
  for (const path of pages) {
    const html = read(path);
    const responsive = html.indexOf('workspace-responsive.css');
    const shared = html.indexOf('shared-components.css');
    assert.ok(responsive >= 0, `Missing responsive stylesheet in ${path}`);
    assert.ok(shared > responsive, `Shared component styles must remain last in ${path}`);
  }
});

test('responsive styles cover phone, narrow-phone, and landscape layouts', () => {
  const css = read('../src/styles/workspace-responsive.css');
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /@media\s*\(max-width:\s*420px\)/);
  assert.match(css, /@media\s*\(max-height:\s*520px\).*orientation:\s*landscape/s);
  assert.match(css, /height:\s*clamp\(/);
  assert.match(css, /grid-template-columns:\s*minmax\(0,1fr\)/);
  assert.match(css, /flex:\s*0 0 100%/);
});

test('responsive rules preserve canvas and control usability without fixed page widths', () => {
  const css = read('../src/styles/workspace-responsive.css');
  assert.match(css, /\.view-actions\s*\{[^}]*flex-wrap:\s*wrap/s);
  assert.match(css, /\.speed-control\s*\{[^}]*min-width:\s*0/s);
  assert.match(css, /\.canvas-wrap\s*\{[^}]*min-height:\s*0/s);
  assert.doesNotMatch(css, /^\s*(?:min-width|width):\s*\d{3,}px\s*(?:;|$)/m);
});
