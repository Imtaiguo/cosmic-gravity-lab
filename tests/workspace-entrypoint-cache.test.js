import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const entrypoints = [
  'solar-system/index.html',
  'explore/index.html',
  'kepler/index.html'
];

test('workspace entrypoints version the shared module URL to avoid stale cached code', () => {
  for (const path of entrypoints) {
    const html = readFileSync(path, 'utf8');
    assert.match(html, /<script type="module" src="\.\.\/src\/main\\.js\\?v=[^"&]+"><\\/script>/, path);
  }
});
