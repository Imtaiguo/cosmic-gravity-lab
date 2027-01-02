import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');

test('six-section homepage links to the exploration and laboratory hubs that contain the existing workspaces', () => {
  const home = read('index.html');
  assert.match(home, /href="universe\//);
  assert.match(home, /href="laboratories\//);
  const universe = read('universe/index.html');
  const laboratories = read('laboratories/index.html');
  assert.match(universe, /href="\.\.\/explore\//);
  assert.match(universe, /href="\.\.\/solar-system\//);
  assert.match(laboratories, /href="\.\.\/kepler\//);
  assert.match(laboratories, /href="\.\.\/newton\//);
});

test('existing simulator is preserved under the free exploration workspace', () => {
  const explore = read('explore/index.html');
  assert.match(explore, /href="\.\.\/src\/styles\/main\.css"/);
  assert.match(explore, /src="\.\.\/src\/main\.js(?:\?[^"]*)?"/);
  assert.match(explore, /id="universe"/);
  assert.match(explore, /id="body-list"/);
});

test('solar system is a standalone interactive workspace with the existing simulation controls', () => {
  const page = read('solar-system/index.html');
  assert.match(page, /data-default-scene="solar"/);
  assert.match(page, /data-workspace="solar-system"/);
  assert.match(page, /src\/styles\/main\.css/);
  assert.match(page, /src\/styles\/solar-system\.css/);
  assert.match(page, /id="webgl-stage"/);
  assert.match(page, /id="view-mode"/);
  assert.match(page, /id="ephemeris-date"/);
  assert.match(page, /id="body-info"/);
  assert.match(page, /id="target-follow-ui"/);
  assert.match(page, /src="\.\.\/src\/main\.js(?:\?[^"]*)?"/);
  assert.doesNotMatch(page, /\.\.\/explore\/\?scene=solar/);
});

test('Kepler laboratory opens its own interactive workspace with all three law panels available', () => {
  const page = read('kepler/index.html');
  assert.match(page, /data-default-scene="kepler"/);
  assert.match(page, /data-workspace="kepler"/);
  assert.match(page, /src\/styles\/main\.css/);
  assert.match(page, /src\/styles\/kepler\.css/);
  assert.match(page, /id="kepler-lab-panel"/);
  assert.match(page, /id="kepler-second-law-panel"/);
  assert.match(page, /id="kepler-third-law-panel"/);
  assert.match(page, /id="kepler3-axis"/);
  assert.match(page, /id="kepler3-measured-period"/);
  assert.match(page, /id="kepler3-eccentricity"/);
  assert.match(page, /id="kepler3-central-mass"/);
  assert.match(page, /id="kepler3-comparison"/);
  assert.doesNotMatch(page, /id="escape-velocity-panel"/);
  assert.match(page, /id="kepler-semi-major-input"/);
  assert.match(page, /id="kepler-eccentricity-input"/);
  assert.match(page, /id="kepler-orientation-input"/);
  assert.match(page, /id="kepler-preview-status"/);
  assert.match(page, /id="kepler2-radius"/);
  assert.match(page, /src="\.\.\/src\/main\.js(?:\?[^"]*)?"/);
  assert.doesNotMatch(page, /\.\.\/explore\/\?scene=kepler/);
});

test('Newton laboratory landing page separates its three independent experiment scenes', () => {
  const page = read('newton/index.html');
  assert.match(page, /href="\.\/inverse-square\//);
  assert.match(page, /href="\.\/orbital-speed\//);
  assert.match(page, /href="\.\/energy-conservation\//);
  assert.match(page, /机械能守恒实验/);
  assert.match(page, /万有引力平方反比定律/);
  assert.match(page, /轨道速度与逃逸实验/);
  assert.doesNotMatch(page, /id="inverse-square-panel"|id="circular-orbit-panel"/);
});

test('Newton orbital-speed scene preserves the existing interactive simulator', () => {
  const page = read('newton/orbital-speed/index.html');
  assert.match(page, /data-default-scene="circular"/);
  assert.match(page, /data-workspace="newton"/);
  assert.match(page, /id="circular-orbit-panel"/);
  assert.match(page, /轨道速度与逃逸实验/);
  assert.match(page, /id="circular-central-mass"/);
  assert.match(page, /id="circular-radius"/);
  assert.match(page, /id="circular-speed-ratio"/);
  assert.match(page, /id="circular-escape-ratio-readout"/);
  assert.match(page, /id="circular-energy-state"/);
  assert.doesNotMatch(page, /id="inverse-square-panel"/);
});

test('Newton workspace controls initialize one shared set of orbital experiment parameters', async () => {
  const { initNewtonWorkspace } = await import('../src/workspaces/newton.js');
  const ids = ['circular-central-mass','circular-central-mass-value','circular-radius','circular-radius-value','circular-speed-ratio','circular-speed-ratio-value','circular-apply','orbital-trial-rows','orbital-investigation-analysis','orbital-task-circular','orbital-task-bound','orbital-task-escape','orbital-trial-count','orbital-clear-records'];
  const elements = Object.fromEntries(ids.map(id => [id, { dataset: {}, value: id === 'circular-central-mass' ? '3' : id === 'circular-radius' ? '2' : id === 'circular-speed-ratio' ? '1.1' : '' }]));
  let applied = 0, messages = [];
  initNewtonWorkspace({ $: id => elements[id], loadCircularOrbitVelocity: () => applied++, toast: message => messages.push(message) });
  elements['circular-central-mass'].oninput({ target: { value: '3' } });
  elements['circular-radius'].oninput({ target: { value: '2' } });
  elements['circular-speed-ratio'].oninput({ target: { value: '1.1' } });
  assert.equal(elements['circular-central-mass-value'].textContent, '3.00 M☉');
  assert.equal(elements['circular-radius-value'].textContent, '2.00 AU');
  assert.equal(elements['circular-speed-ratio-value'].textContent, '110.0%');
  elements['circular-apply'].onclick();
  assert.equal(applied, 1);
  assert.equal(messages[0], '已应用轨道速度与逃逸实验条件');
});

test('Kepler simulation inspector remains visible and reports selected-body properties without editing the experiment state', () => {
  const source = read('src/main.js');
  assert.match(source, /root\.className='inspector-readonly'/);
  assert.match(source, /properties=\[\['质量',b\.mass\]/);
  assert.match(source, /请通过上方实验面板调整轨道参数/);
  assert.match(source, /function refreshKeplerPreview\(\)/);
  assert.match(source, /drawKeplerPreviewGuide\(\)/);
  assert.match(source, /当前模拟尚未改变/);
  assert.match(source, /initKeplerWorkspace\(\{/);
  assert.match(source, /\['kepler','kepler2','kepler3','escape','circular'\]\.includes\(sceneRuntime\.activeScene\)/);
});

test('Kepler workspace styles do not suppress the law experiment panels', () => {
  const css = read('src/styles/kepler.css');
  assert.doesNotMatch(css, /#kepler-lab-panel[^}]*display\s*:\s*none/i);
  assert.doesNotMatch(css, /#kepler-second-law-panel[^}]*display\s*:\s*none/i);
  assert.match(css, /\.solar-system-only/);
  assert.match(css, /#view-mode/);
});

test('exploration startup honors explicit scene links and ignores incompatible saved workspaces', () => {
  const source = read('src/main.js');
  assert.match(source, /new URLSearchParams\(window\.location\.search\)\.get\('scene'\)/);
  assert.match(source, /requestedScene\?null:parseSavedScene/);
  assert.match(source, /getFreeExplorationScenes\(scenes\)/);
  assert.match(source, /FREE_EXPLORATION_SCENE_KEYS/);
});


test('free exploration uses the platform navigation and hides solar-system and Kepler-only controls', () => {
  const explore = read('explore/index.html');
  const navStart = explore.indexOf('<nav class="platform-top-nav"');
  const navEnd = explore.indexOf('</nav>', navStart);
  const nav = navStart >= 0 && navEnd >= 0 ? explore.slice(navStart, navEnd + 6) : '';
  assert.ok(nav, 'free exploration is missing platform navigation');
  for (const [label, href] of [
    ['历史博物馆', '../astronomy-history/'],
    ['宇宙探索', '../universe/'],
    ['科学实验室', '../laboratories/'],
    ['知识学习', '../learning/'],
    ['宇宙游乐场', '../playground/'],
    ['Cosmic Copilot', '../copilot/']
  ]) {
    assert.ok(nav.includes('href="' + href + '"'), 'missing platform destination ' + label);
    assert.ok(nav.includes('>' + label + '</a>'), 'missing platform label ' + label);
  }
  assert.ok(nav.includes('href="../universe/" aria-current="page">宇宙探索</a>'));
  assert.doesNotMatch(nav, /自由探索|太阳系探索|开普勒实验室|牛顿引力实验室|天文学历史/);
  assert.ok(explore.includes('src/styles/shared-components.css'));
  assert.ok(explore.includes('src/styles/workspace-navigation.css'));
  assert.ok(explore.includes('src/styles/explore.css'));
  assert.ok(explore.includes('class="panel-section solar-system-only"'));
  const workspaceCss = read('src/styles/explore.css');
  assert.match(workspaceCss, /solar-system-only/);
  assert.match(workspaceCss, /kepler-lab-panel/);
  assert.match(workspaceCss, /ephemeris-date/);
});

test('free exploration scene policy is isolated and only exposes N-body presets', async () => {
  const { FREE_EXPLORATION_SCENE_KEYS, getFreeExplorationScenes, resolveStartupScene } = await import('../src/workspaces/scene-policy.js');
  const registry = {
    binary: { name: 'Binary', bodies: [{ id: 'a' }, { id: 'b' }] },
    solar: { name: 'Solar', bodies: [] },
    three: { name: 'Three', bodies: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] },
    cluster: { name: 'Cluster', bodies: [{ id: 'a' }] },
    kepler: { name: 'Kepler I', bodies: [] },
    kepler2: { name: 'Kepler II', bodies: [] },
    kepler3: { name: 'Kepler III', bodies: [] }
  };
  assert.deepEqual(FREE_EXPLORATION_SCENE_KEYS, ['binary', 'three', 'cluster']);
  assert.deepEqual(getFreeExplorationScenes(registry).map(([key]) => key), ['binary', 'three', 'cluster']);
  assert.equal(resolveStartupScene('solar', registry), 'solar');
  assert.equal(resolveStartupScene('kepler2', registry), 'kepler2');
  assert.equal(resolveStartupScene('kepler3', registry), 'kepler3');
  assert.equal(resolveStartupScene('not-a-scene', registry), 'binary');
  assert.equal(resolveStartupScene(null, registry), 'binary');
});


test('solar-system and Kepler workspaces expose only their own scenes', async () => {
  const { getWorkspaceScenes } = await import('../src/workspaces/scene-policy.js');
  const registry = Object.fromEntries(['binary', 'three', 'cluster', 'solar', 'kepler', 'kepler2', 'kepler3', 'escape', 'circular'].map(key => [key, { name: key }]));
  assert.deepEqual(getWorkspaceScenes('solar-system', registry).map(([key]) => key), ['solar']);
  assert.deepEqual(getWorkspaceScenes('kepler', registry).map(([key]) => key), ['kepler', 'kepler2', 'kepler3']);
  assert.deepEqual(getWorkspaceScenes('newton', registry).map(([key]) => key), ['circular']);
  assert.deepEqual(getWorkspaceScenes('unknown', registry), []);
});

test('scene list is rendered from the active workspace policy', () => {
  const source = read('src/main.js');
  assert.match(source, /workspaceMode==='free-exploration'\?getFreeExplorationScenes\(scenes\):getWorkspaceScenes\(workspaceMode,scenes\)/);
  assert.match(source, /resolveWorkspaceContext\(\{/);
});


test('solar-system WebGL renderer uses the repository-local Three.js module', async () => {
  const renderer = read('src/render/solar-system-3d.js');
  const vendor = read('src/three/three.module.min.js');
  const core = read('src/three/three.core.min.js');
  assert.match(renderer, /from ['"]\.\.\/three\/three\.module\.min\.js['"]/);
  assert.match(vendor, /from\s*['"]\.\/three\.core\.min\.js['"]/);
  assert.match(core, /const t="180"/);
  assert.doesNotMatch(renderer, /cdn\.jsdelivr\.net\/npm\/three|unpkg\.com\/three/);
  assert.match(vendor, /Three\.js Authors/);
  assert.match(core, /Three\.js Authors/);
});


test('Kepler-only form handlers are guarded on shared non-Kepler pages', () => {
  const source = read('src/main.js');
  const explore = read('explore/index.html');
  const solar = read('solar-system/index.html');
  assert.doesNotMatch(explore, /id="kepler-eccentricity-input"/);
  assert.doesNotMatch(solar, /id="kepler-eccentricity-input"/);
  assert.match(source, /if\(workspaceMode==='kepler'\)\{initKeplerWorkspace\(/);
});


test('workspace context resolves explicit scene overrides without coupling workspace pages', async () => {
  const { resolveWorkspaceContext } = await import('../src/workspaces/context.js');

  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'solar',
    declaredWorkspace: 'free-exploration'
  }), {
    workspaceMode: 'solar-system',
    requestedScene: 'solar'
  });
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'kepler2',
    declaredWorkspace: 'solar-system'
  }), {
    workspaceMode: 'kepler',
    requestedScene: 'kepler2'
  });
  assert.deepEqual(resolveWorkspaceContext({ requestedScene: 'kepler3', declaredWorkspace: 'solar-system' }), {
    workspaceMode: 'kepler', requestedScene: 'kepler3'
  });
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: null,
    declaredWorkspace: 'solar-system'
  }), {
    workspaceMode: 'solar-system',
    requestedScene: null
  });
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: null,
    declaredWorkspace: null
  }), {
    workspaceMode: 'free-exploration',
    requestedScene: null
  });
});


test('workspace context resolves explicit scene overrides and page defaults', async () => {
  const { resolveWorkspaceContext } = await import('../src/workspaces/context.js');

  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'solar',
    declaredWorkspace: 'free-exploration'
  }), { workspaceMode: 'solar-system', requestedScene: 'solar' });
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: 'kepler2',
    declaredWorkspace: 'solar-system'
  }), { workspaceMode: 'kepler', requestedScene: 'kepler2' });
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: null,
    declaredWorkspace: 'solar-system'
  }), { workspaceMode: 'solar-system', requestedScene: null });
  assert.deepEqual(resolveWorkspaceContext({
    requestedScene: null,
    declaredWorkspace: null
  }), { workspaceMode: 'free-exploration', requestedScene: null });
});


test('Solar System controls are initialized only by the Solar System workspace module', async () => {
  const { initSolarSystemWorkspace } = await import('../src/workspaces/solar-system.js');
  const elements = Object.fromEntries(['ephemeris-date', 'load-ephemeris'].map(id => [id, {}]));
  let loads = 0;
  const $ = id => elements[id];
  initSolarSystemWorkspace({ $, loadOrbitalScene: () => loads++ });
  assert.match(elements['ephemeris-date'].value, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(elements['load-ephemeris'].textContent, '加载太阳系');
  elements['load-ephemeris'].onclick();
  elements['ephemeris-date'].onchange();
  assert.equal(loads, 2);
});

test('Kepler controls are initialized by the Kepler workspace module', async () => {
  const { initKeplerWorkspace } = await import('../src/workspaces/kepler.js');
  const ids = ['kepler2-radius','kepler2-radius-value','kepler2-speed','kepler2-speed-value','kepler2-apply','kepler-eccentricity-input','kepler-periapsis-field','kepler-semi-major-input','kepler-orientation-input','kepler-periapsis-input','kepler-preset','kepler-apply'];
  const elements = Object.fromEntries(ids.map(id => [id, { value: id === 'kepler-preset' ? 'parabolic' : '1' }]));
  let previewCalls = 0, applyCalls = 0, secondLawCalls = 0;
  const $ = id => elements[id];
  initKeplerWorkspace({ $, refreshKeplerPreview: () => previewCalls++, applyKeplerControls: () => applyCalls++, applyKeplerSecondLawControls: () => secondLawCalls++ });
  elements['kepler-preset'].onchange({ target: { value: 'parabolic' } });
  assert.equal(elements['kepler-semi-major-input'].disabled, true);
  assert.equal(elements['kepler-periapsis-field'].hidden, false);
  elements['kepler-eccentricity-input'].oninput({ target: { value: '0.4' } });
  assert.equal(elements['kepler-semi-major-input'].disabled, false);
  assert.equal(previewCalls, 2);
  elements['kepler-apply'].onclick();
  elements['kepler2-apply'].onclick();
  assert.equal(applyCalls, 1);
  assert.equal(secondLawCalls, 1);
});


test('free-exploration controls are initialized only by the free-exploration workspace module', async () => {
  const { initFreeExplorationWorkspace } = await import('../src/workspaces/explore.js');
  const elements = Object.fromEntries(['stress-start', 'stress-restore', 'add-body'].map(id => [id, {}]));
  let starts = 0, restores = 0, additions = 0;
  const $ = id => elements[id];
  initFreeExplorationWorkspace({
    $,
    startStressTest: () => starts++,
    restoreStressTest: () => restores++,
    addBodyAt: () => additions++
  });
  elements['stress-start'].onclick();
  elements['stress-restore'].onclick();
  elements['add-body'].onclick();
  assert.deepEqual([starts, restores, additions], [1, 1, 1]);
});


test('workspace initializer DOM contracts match the controls present on each page', () => {
  const contracts = [
    ['explore', 'src/workspaces/explore.js', 'explore/index.html'],
    ['solar-system', 'src/workspaces/solar-system.js', 'solar-system/index.html'],
    ['kepler', 'src/workspaces/kepler.js', 'kepler/index.html'],
    ['kepler-third-law', 'src/workspaces/kepler-third-law.js', 'kepler/index.html'],
    ['newton', 'src/workspaces/newton.js', 'newton/orbital-speed/index.html']
  ];

  for (const [workspace, modulePath, pagePath] of contracts) {
    const moduleSource = read(modulePath);
    const pageSource = read(pagePath);
    const boundIds = [...moduleSource.matchAll(/\$\('([^']+)'\)/g)].map(([, id]) => id);
    const pageIds = new Set([...pageSource.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id));
    assert.ok(boundIds.length > 0, `${workspace} should declare workspace-owned DOM bindings`);
    for (const id of boundIds) {
      assert.ok(pageIds.has(id), `${workspace} page is missing #${id} used by ${modulePath}`);
    }
  }
});

test('shared entrypoint invokes exactly the initializer belonging to the resolved workspace', () => {
  const source = read('src/main.js');
  assert.match(source, /if\(workspaceMode==='free-exploration'\) initFreeExplorationWorkspace\(/);
  assert.match(source, /if\(workspaceMode==='solar-system'\) initSolarSystemWorkspace\(/);
  assert.match(source, /if\(workspaceMode==='kepler'\)\{initKeplerWorkspace\(/);
  assert.match(source, /initKeplerThirdLawWorkspace\(/);
  assert.match(source, /if\(workspaceMode==='newton'\)\{initNewtonWorkspace\(/);
});


test('scene import validation accepts complete physical snapshots and rejects invalid bodies', async () => {
  const { isValidSceneSnapshot } = await import('../src/workspaces/scene-io.js');
  assert.equal(isValidSceneSnapshot({
    bodies: [{ mass: 1, x: 0, y: 0, vx: 0, vy: 1 }]
  }), true);
  assert.equal(isValidSceneSnapshot({ bodies: [] }), false);
  assert.equal(isValidSceneSnapshot({ bodies: [{ mass: 0, x: 0, y: 0, vx: 0, vy: 1 }] }), false);
  assert.equal(isValidSceneSnapshot({ bodies: [{ mass: 1, x: 0, y: 0, vx: Infinity, vy: 1 }] }), false);
  assert.equal(isValidSceneSnapshot(null), false);
});

test('legacy escape scene links resolve to the unified Newton experiment', () => {
 const page=read('newton/orbital-speed/index.html');
 assert.match(page,/id="circular-orbit-panel"/);
 assert.doesNotMatch(page,/id="escape-velocity-panel"/);
 const policy=read('src/workspaces/scene-policy.js');
 assert.match(policy,/newton: Object.freeze\(\['circular'\]\)/);
 const main=read('src/main.js');
 assert.match(main,/function loadScene\(key\)\{if\(key==='escape'\|\|key==='circular'\)\{loadCircularOrbitVelocity\(\);return;\}/);
 assert.match(main,/circular-escape-ratio-readout/);
 assert.match(main,/circular-energy-state/);
});


test('Newton inverse-square investigation has its own standalone page', () => {
  const page = read('newton/inverse-square/index.html');
  for (const id of ['inverse-square-panel','inverse-mass-a','inverse-mass-b','inverse-distance','inverse-force','inverse-relative-force','inverse-square-chart','inverse-record-button','inverse-investigation-analysis']) {
    assert.match(page, new RegExp('id="' + id + '"'));
  }
  assert.match(page, /initInverseSquareLawWorkspace/);
  assert.match(page, /直接计算牛顿万有引力，不需要运行轨道模拟器/);
});

test('inverse-square force follows mass proportionality and inverse distance squared', async () => {
  const { calculateInverseSquareForce, buildInverseSquareCurve } = await import('../src/workspaces/inverse-square-law.js');
  const f1 = calculateInverseSquareForce({ massA: 1, massB: 1, distanceAu: 1 });
  assert.equal(calculateInverseSquareForce({ massA: 1, massB: 1, distanceAu: 2 }), f1 / 4);
  assert.equal(calculateInverseSquareForce({ massA: 2, massB: 1, distanceAu: 1 }), f1 * 2);
  assert.equal(calculateInverseSquareForce({ massA: 1, massB: 3, distanceAu: 1 }), f1 * 3);
  assert.equal(buildInverseSquareCurve({ samples: 10 }).length, 11);
  assert.throws(() => calculateInverseSquareForce({ massA: 1, massB: 1, distanceAu: 0 }), RangeError);
});

test('inverse-square investigation initializes independently of the simulator entrypoint', () => {
  const source = read('src/main.js');
  const page = read('newton/inverse-square/index.html');
  assert.doesNotMatch(source, /initInverseSquareLawWorkspace/);
  assert.match(page, /import \{ initInverseSquareLawWorkspace \}/);
});
