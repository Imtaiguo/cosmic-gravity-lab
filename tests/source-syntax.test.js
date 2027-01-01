import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

for (const file of ['src/main.js','src/experiments/kepler-third-law.js','src/workspaces/kepler-third-law.js','src/render/solar-system-3d.js','src/view/time-control.js']) {
  test(file + ' parses without syntax errors', () => {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr || result.stdout);
  });
}

test('solar texture downloader parses without syntax errors', () => {
  const result = spawnSync(process.execPath, ['--check', 'tools/download-textures.mjs'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('renderer loads textures from the same-origin project asset directory', () => {
  const source = readFileSync('src/render/solar-system-3d.js', 'utf8');
  assert.match(source, /new URL\('\.\.\/\.\.\/assets\/textures\/solar-system\/', import\.meta\.url\)/);
  assert.doesNotMatch(source, /spaceengine\.solarsystemscope\.com\/textures\/download/);
});
