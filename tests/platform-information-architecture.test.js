import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const homepage = read("../index.html");
const navTargets = [
  ["历史博物馆", "../astronomy-history/", "../astronomy-history/index.html"],
  ["宇宙探索", "../universe/", "../universe/index.html"],
  ["科学实验室", "../laboratories/", "../laboratories/index.html"],
  ["知识学习", "../learning/", "../learning/index.html"],
  ["宇宙游乐场", "../playground/", "../playground/index.html"],
  ["Cosmic Copilot", "../copilot/", "../copilot/index.html"]
];

test("homepage presents all six platform sections with current descriptions and destinations", () => {
  assert.match(homepage, /aria-label="探索旅程导航"/);
  assert.match(homepage, /SIX SECTIONS · ONE UNIVERSE/);
  const homepageSections = [
    ["section-history", "astronomy-history/", "天文学历史博物馆"],
    ["section-learning", "learning/", "系统化知识学习"],
    ["section-universe", "universe/", "宇宙探索"],
    ["section-laboratories", "laboratories/", "科学实验室"],
    ["section-playground", "playground/", "宇宙游乐场"],
    ["section-copilot", "copilot/", "Cosmic Copilot"]
  ];
  for (const [id, href, label] of homepageSections) {
    assert.match(homepage, new RegExp('id="' + id + '" href="' + href + '"'));
    assert.ok(homepage.includes(label), 'missing homepage section: ' + label);
  }
  assert.match(homepage, /课程体系建设中/);
  assert.match(homepage, /规划中/);
  assert.doesNotMatch(homepage, /TWO PATHS · ONE UNIVERSE|两条路径，走近宇宙|class="history-path"/);
});

test("each platform landing page contains the same six-section navigation", () => {
  const pages = [
    "../astronomy-history/index.html",
    "../universe/index.html",
    "../laboratories/index.html",
    "../learning/index.html",
    "../playground/index.html",
    "../copilot/index.html"
  ];
  for (const path of pages) {
    const html = read(path);
    assert.match(html, /aria-label="六大探索板块"/, `${path}: missing platform navigation`);
    for (const [label, href] of navTargets) {
      const relative = path === "../astronomy-history/index.html" && label === "历史博物馆" ? "./" : href;
      assert.ok(html.includes(`href="${relative}"`), `${path}: missing ${label} navigation link`);
    }
    if (path === "../astronomy-history/index.html") assert.match(html, /class="history-brand" href="\.\.\//);
    else assert.match(html, /class="platform-back" href="\.\.\/"[^>]*>← 返回平台首页/);
  }
});

test("all new section routes resolve to real static entry pages", () => {
  for (const path of [
    "../universe/index.html",
    "../laboratories/index.html",
    "../learning/index.html",
    "../playground/index.html",
    "../copilot/index.html"
  ]) assert.ok(existsSync(new URL(path, import.meta.url)), `missing section page: ${path}`);
});

test("the existing functional URLs remain present and directly linked from their new section hubs", () => {
  for (const path of [
    "../solar-system/index.html",
    "../explore/index.html",
    "../kepler/index.html",
    "../newton/index.html",
    "../astronomy-history/index.html"
  ]) assert.ok(existsSync(new URL(path, import.meta.url)), `existing route was removed: ${path}`);
  const universe = read("../universe/index.html");
  assert.match(universe, /href="\.\.\/solar-system\/">/);
  assert.match(universe, /href="\.\.\/explore\/">/);
  const labs = read("../laboratories/index.html");
  assert.match(labs, /href="\.\.\/kepler\/">/);
  assert.match(labs, /href="\.\.\/newton\/">/);
});

test("the homepage links to the six section hubs while existing workspaces remain linked from their hubs", () => {
  for (const href of ["astronomy-history/", "universe/", "laboratories/", "learning/", "playground/", "copilot/"]) {
    assert.ok(homepage.includes(`href="${href}"`), `homepage section hub disappeared: ${href}`);
  }
  const universe = read("../universe/index.html");
  const labs = read("../laboratories/index.html");
  assert.match(universe, /href="\.\.\/explore\/"/);
  assert.match(universe, /href="\.\.\/solar-system\/"/);
  assert.match(labs, /href="\.\.\/kepler\/"/);
  assert.match(labs, /href="\.\.\/newton\/"/);
});

test("future learning, game, and agent areas are clearly marked as not yet available", () => {
  const learning = read("../learning/index.html");
  const playground = read("../playground/index.html");
  const copilot = read("../copilot/index.html");
  assert.match(learning, /课程建设中/);
  assert.match(playground, /规划中/);
  assert.match(copilot, /Agent 接入方案待确定/);
  assert.doesNotMatch(copilot, /<textarea|<input|发送消息|开始对话/);
});

test("platform section pages use relative assets and preserve the GitHub Pages project path", () => {
  for (const path of [
    "../universe/index.html",
    "../laboratories/index.html",
    "../learning/index.html",
    "../playground/index.html",
    "../copilot/index.html"
  ]) {
    const html = read(path);
    assert.match(html, /href="\.\.\/src\/styles\/design-tokens\.css"/);
    assert.doesNotMatch(html, /href="\/src\/|src="\/src\//);
  }
});


test("homepage presents two clear parts with the original card-first layout and a cross-cutting copilot", () => {
  assert.match(homepage, /PART I/);
  assert.match(homepage, /PART II/);
  assert.match(homepage, /id="part-one"/);
  assert.match(homepage, /id="part-two"/);
  assert.match(homepage, /class="platform-part-grid platform-part-grid-two"/);
  assert.match(homepage, /class="platform-part-grid platform-part-grid-three"/);
  assert.match(homepage, /class="[^"]*\bplatform-copilot-grid\b[^"]*"/);
  assert.match(homepage, /贯穿认识与探索过程的智能伙伴/);
  assert.match(homepage, /连接知识讲解、科学问题分析、实验辅助、数据解读与多步骤探索任务/);
  assert.doesNotMatch(homepage, /platform-journey-stage|platform-journey-connector/);
});