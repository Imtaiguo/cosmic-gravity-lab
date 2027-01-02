import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const workspaces = [
  { path: '../explore/index.html', heading: '第一次使用？从这里开始', phrases: ['选择一个实验场景', '开始并控制模拟', '添加和研究天体'] },
  { path: '../solar-system/index.html', heading: '第一次探索太阳系？', phrases: ['加载太阳系', '切换观察方式', '开始时间演化'] },
  { path: '../kepler/index.html', heading: '第一次做开普勒实验？', phrases: ['选择要研究的定律', '调整实验初始条件', '运行并比较结果'] },
  { path: '../newton/orbital-speed/index.html', heading: '第一次做牛顿引力实验？', phrases: ['选择牛顿引力实验', '调整实验初始条件', '运行并比较结果'] }
];

test('each workspace has a distinct, collapsible quick-start guide', () => {
  for (const workspace of workspaces) {
    const html = read(workspace.path);
    assert.match(html, /<details class="workspace-guide">/);
    assert.ok(html.includes(workspace.heading), `Missing guide heading in ${workspace.path}`);
    for (const phrase of workspace.phrases) {
      assert.ok(html.includes(phrase), `Missing "${phrase}" in ${workspace.path}`);
    }
  }
});

test('all workspaces load the shared guide stylesheet', () => {
  for (const workspace of workspaces) {
    const html = read(workspace.path);
    assert.ok(html.includes("workspace-guides.css"), `Missing shared guide stylesheet in ${workspace.path}`);
  }
});

test('guide styles support keyboard focus and narrow screens', () => {
  const css = read('../src/styles/workspace-guides.css');
  assert.match(css, /summary:focus-visible/);
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /grid-template-columns:\s*1fr/);
  assert.match(css, /prefers-reduced-motion/);
});
