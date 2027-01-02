import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const newtonExperiments = [
  '../newton/inverse-square/index.html',
  '../newton/orbital-speed/index.html',
  '../newton/energy-conservation/index.html',
  '../newton/tidal-forces/index.html',
  '../newton/gravity-assist/index.html',
  '../newton/lagrange-points/index.html',
  '../newton/shell-theorem/index.html',
  '../newton/cavendish/index.html'
];

test('every Newton experiment explains its measurement objective and method', () => {
  for (const path of newtonExperiments) {
    const html = read(path);
    assert.match(html, /class="experiment-brief"/, `Missing measurement guide in ${path}`);
    assert.match(html, /本实验要测量什么？/, `Missing measurement objective in ${path}`);
    assert.match(html, /记录什么/, `Missing recorded quantities in ${path}`);
    assert.match(html, /怎样测量/, `Missing measurement method in ${path}`);
    assert.match(html, /怎样判断/, `Missing interpretation guidance in ${path}`);
    assert.match(html, /experiment-guides\.css/, `Missing shared guide styles in ${path}`);
  }
});

test('each Kepler law has its own measurable learning objective', () => {
  const html = read('../kepler/index.html');
  for (const phrase of ['第一定律：测量轨道形状与焦点位置', '第二定律：测量等时间内扫过的面积', '第三定律：测量周期与轨道尺度的关系']) {
    assert.ok(html.includes(phrase), `Missing Kepler measurement guide: ${phrase}`);
  }
  assert.equal((html.match(/class="experiment-brief experiment-brief-compact"/g) || []).length, 3);
});

test('measurement guides distinguish theoretical values from measured or input values', () => {
  const kepler = read('../kepler/index.html');
  const cavendish = read('../newton/cavendish/index.html');
  assert.match(kepler, /模拟测得周期只有在轨道完成一周后才有效/);
  assert.match(cavendish, /观测转角是实验输入，不是自动生成的真实测量/);
});
