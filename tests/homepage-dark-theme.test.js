import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('homepage declares a dark color scheme before external stylesheets load', () => {
  assert.match(html, /<meta name="color-scheme" content="dark">/);
  assert.match(html, /<style>html,body\{min-height:100%;background-color:#040507;color:#e7edf7;color-scheme:dark\}<\/style>/);
});

test('homepage stylesheets use versioned URLs to avoid stale in-app browser CSS caches', () => {
  for (const stylesheet of ['design-tokens.css', 'portal.css', 'shared-components.css']) {
    assert.match(html, new RegExp(`styles/${stylesheet}\\?v=20270102-dark-theme`));
  }
});
