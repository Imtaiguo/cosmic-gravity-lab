import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the portal and all workspaces load the shared design token stylesheet', () => {
  for (const path of [
    '../index.html',
    '../explore/index.html',
    '../solar-system/index.html',
    '../kepler/index.html'
  ]) {
    assert.match(read(path), /styles\/design-tokens\.css/);
  }
});

test('shared design tokens define the platform palette and typography', () => {
  const tokens = read('../src/styles/design-tokens.css');
  for (const token of [
    '--color-bg:',
    '--color-panel:',
    '--color-line:',
    '--color-text:',
    '--color-muted:',
    '--color-accent:',
    '--font-sans:',
    '--font-mono:'
  ]) assert.ok(tokens.includes(token), `Missing design token: ${token}`);
});

test('portal and simulator styles consume shared palette and font tokens', () => {
  const portal = read('../src/styles/portal.css');
  const main = read('../src/styles/main.css');
  assert.match(portal, /--bg:var\(--color-bg\)/);
  assert.match(portal, /font-family:var\(--font-sans\)/);
  assert.match(main, /--bg:var\(--color-bg\)/);
  assert.match(main, /--sans:var\(--font-sans\)/);
  assert.doesNotMatch(main, /^@import url\('https:\/\/fonts\.googleapis\.com/m);
});
