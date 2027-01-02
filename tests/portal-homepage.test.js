import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('homepage links to all six platform sections with valid destinations', () => {
  const html = read('../index.html');
  for (const [label, href] of [
    ['天文学历史博物馆', 'astronomy-history/'],
    ['宇宙探索', 'universe/'],
    ['科学实验室', 'laboratories/'],
    ['系统化知识学习', 'learning/'],
    ['宇宙游乐场', 'playground/'],
    ['Cosmic Copilot', 'copilot/']
  ]) {
    assert.ok(html.includes(`href="${href}"`), `Missing homepage section for ${label}`);
    assert.ok(html.includes(label), `Missing section name: ${label}`);
  }
});

test('homepage introduces the six-section platform architecture', () => {
  const html = read('../index.html');
  assert.match(html, /id="platform-directory-title"/);
  assert.match(html, /SIX SECTIONS · ONE UNIVERSE/);
  assert.match(html, /六大板块，一段完整的宇宙探索旅程/);
  assert.doesNotMatch(html, /TWO PATHS · ONE UNIVERSE|两条路径，走近宇宙/);
});

test('homepage closes with the platform science principle without fabricated usage metrics', () => {
  const html = read('../index.html');
  assert.match(html, /科学决定宇宙如何运动/);
  assert.match(html, /探索决定我们如何观察和参与/);
  assert.match(html, /视觉让复杂的物理变得直观/);
  assert.doesNotMatch(html, /\d+[万千]?用户|累计访问|在线实验人数/);
});

test('six-section homepage overview has responsive directory layout', () => {
  const css = read('../src/styles/platform-architecture.css');
  assert.match(css, /\.platform-directory-heading\s*\{/);
  assert.match(css, /\.platform-directory-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,minmax\(0,1fr\)\)/s);
  assert.match(css, /@media\s*\(max-width:\s*900px\)/);
  assert.match(css, /@media\s*\(max-width:\s*620px\)/);
  assert.match(css, /\.platform-directory-grid,\.platform-card-grid,\.platform-topic-grid\s*\{grid-template-columns:1fr\}/);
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
