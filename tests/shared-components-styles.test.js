import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the portal and all workspaces load the shared component stylesheet last', () => {
  const pages = [
    ['../index.html', 'src/styles/shared-components.css'],
    ['../explore/index.html', '../src/styles/shared-components.css'],
    ['../solar-system/index.html', '../src/styles/shared-components.css'],
    ['../kepler/index.html', '../src/styles/shared-components.css']
  ];
  for (const [path, href] of pages) {
    const html = read(path);
    assert.ok(html.includes(href), `${path} does not load shared component styles`);
    const styles = [...html.matchAll(/href="([^"]+\\.css)"/g)].map((match) => match[1]);
    assert.equal(styles.at(-1), href, `${path} should load shared component styles after page styles`);
  }
});

test('shared component styles cover accessible controls and common surfaces', () => {
  const css = read('../src/styles/shared-components.css');
  for (const selector of [
    ':focus-visible',
    '.icon-btn',
    '.mini-btn',
    '.step-btn',
    '.wide-btn',
    '.field input',
    '.field select',
    '.sidebar',
    '.panel-section',
    '.metric-card',
    '.system-card',
    'prefers-reduced-motion'
  ]) assert.ok(css.includes(selector), `Missing shared component treatment: ${selector}`);
});

test('shared component styles use platform design tokens', () => {
  const css = read('../src/styles/shared-components.css');
  assert.match(css, /var\(--color-line\)/);
  assert.match(css, /var\(--color-text\)/);
  assert.match(css, /var\(--color-accent/);
  assert.match(css, /var\(--radius-md\)/);
});
