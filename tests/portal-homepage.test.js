import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('homepage presents all three independent workspaces with valid entry links', () => {
  const html = read('../index.html');
  for (const [label, href] of [
    ['自由探索', 'explore/'],
    ['太阳系探索', 'solar-system/'],
    ['开普勒定律实验室', 'kepler/']
  ]) {
    assert.ok(html.includes(`href="${href}"`), `Missing homepage entry for ${label}`);
    assert.ok(html.includes(label), `Missing workspace name: ${label}`);
  }
});

test('homepage introduces two open exploration paths without imposing a three-step sequence', () => {
  const html = read('../index.html');
  assert.match(html, /id="journey-title"/);
  assert.match(html, /TWO PATHS · ONE UNIVERSE/);
  assert.match(html, /两条路径，走近宇宙/);
  assert.match(html, /没有固定的起点/);
  assert.doesNotMatch(html, /<ol class="journey-steps">/);
  assert.doesNotMatch(html, /操作与观察|发现运动规律/);
});

test('homepage describes platform capabilities without fabricated usage metrics', () => {
  const html = read('../index.html');
  assert.match(html, /物理驱动/);
  assert.match(html, /交互观察/);
  assert.match(html, /实验探索/);
  assert.doesNotMatch(html, /\d+[万千]?用户|累计访问|在线实验人数/);
});

test('homepage responsive styles adapt the two-path introduction and feature sections', () => {
  const css = read('../src/styles/portal.css');
  assert.match(css, /\.journey-heading\s*\{[^}]*max-width:\s*760px/s);
  assert.match(css, /\.journey-heading p\s*\{[^}]*max-width:\s*700px/s);
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /\.journey\s*\{[^}]*padding:\s*34px 0/s);
  assert.match(css, /\.platform-principles\s*\{[^}]*grid-template-columns:\s*1fr/s);
});

test('homepage hero uses a restrained gravitational field composition and a quiet outlined entry', () => {
  const html = read('../index.html');
  const css = read('../src/styles/portal.css');
  const hero = html.slice(html.indexOf('<section class="hero">'), html.indexOf('</section>', html.indexOf('<section class="hero">')));
  assert.match(hero, /天体运动 · 引力模拟实验/);
  assert.match(hero, /让引力，<em>看得见。<\/em>/);
  assert.match(hero, /hero-gravity-art/);
  assert.match(hero, /gravity-contours/);
  assert.match(hero, /gravity-star-core/);
  assert.match(hero, /开始自由探索/);
  assert.match(hero, /无需预备知识 · 选择一个空间即可开始/);
  assert.doesNotMatch(hero, /EXPLORE · EXPERIMENT · UNDERSTAND|hero-orbit|planet-b/);
  assert.match(css, /\.primary-link\s*\{[^}]*border-radius:\s*3px/s);
  assert.match(css, /\.hero-gravity-art\s*\{[^}]*margin-right:\s*-100px/s);
  assert.match(css, /\.gravity-contours\s*\{[^}]*stroke-opacity:\s*\.12/s);
});
