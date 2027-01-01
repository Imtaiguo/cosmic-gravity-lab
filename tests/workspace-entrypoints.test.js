import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');

test('platform home links to all three primary workspaces', () => {
  const home = read('index.html');
  assert.match(home, /href="explore\//);
  assert.match(home, /href="solar-system\//);
  assert.match(home, /href="kepler\//);
});

test('existing simulator is preserved under the free exploration workspace', () => {
  const explore = read('explore/index.html');
  assert.match(explore, /href="\.\.\/src\/styles\/main\.css"/);
  assert.match(explore, /src="\.\.\/src\/main\.js"/);
  assert.match(explore, /id="universe"/);
  assert.match(explore, /id="body-list"/);
});

test('solar system entry opens the existing solar simulation directly', () => {
  const page = read('solar-system/index.html');
  assert.match(page, /\.\.\/explore\/\?scene=solar/);
});

test('Kepler laboratory exposes first and second law experiments separately', () => {
  const page = read('kepler/index.html');
  assert.match(page, /\.\.\/explore\/\?scene=kepler/);
  assert.match(page, /\.\.\/explore\/\?scene=kepler2/);
  assert.match(page, /KEPLER III/);
});

test('exploration startup honors explicit scene links and ignores incompatible saved workspaces', () => {
  const source = read('src/main.js');
  assert.match(source, /new URLSearchParams\(window\.location\.search\)\.get\('scene'\)/);
  assert.match(source, /requestedScene\?null:parseSavedScene/);
  assert.match(source, /\['binary','three','cluster'\]/);
  assert.match(source, /filter\(\(\[key\]\)=>!\['solar','kepler','kepler2'\]\.includes\(key\)\)/);
});


test('free exploration keeps its own navigation and hides solar-system and Kepler-only controls', () => {
  const explore = read('explore/index.html');
  assert.match(explore, /workspace-home-link/);
  assert.match(explore, /src\/styles\/explore\.css/);
  assert.match(explore, /class="panel-section solar-system-only"/);
  const workspaceCss = read('src/styles/explore.css');
  assert.match(workspaceCss, /solar-system-only/);
  assert.match(workspaceCss, /kepler-lab-panel/);
  assert.match(workspaceCss, /ephemeris-date/);
});
