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

test("homepage presents two distinct exploration paths instead of six parallel platform sections", () => {
  assert.match(homepage, /aria-label="两条探索路径"/);
  assert.match(homepage, /href="#history-path-title">认识宇宙/);
  assert.match(homepage, /href="#systems-title">探索宇宙/);
  assert.match(homepage, /class="history-path"/);
  assert.match(homepage, /class="system-grid"/);
  assert.doesNotMatch(homepage, /class="platform-directory"/);
  assert.doesNotMatch(homepage, /href="(?:universe|laboratories|learning|playground|copilot)\//);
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

test("the homepage keeps its original direct links to the existing workspaces and history", () => {
  for (const href of ["astronomy-history/", "explore/", "solar-system/", "kepler/", "newton/"]) {
    assert.ok(homepage.includes(`href="${href}"`), `legacy homepage entry disappeared: ${href}`);
  }
  assert.match(homepage, /class="history-path"/);
  assert.match(homepage, /class="system-grid"/);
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
