import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pages = [
  ["explore/index.html", "universe"],
  ["solar-system/index.html", "universe"],
  ["kepler/index.html", "labs"],
  ["newton/index.html", "labs"],
  ["newton/cavendish/index.html", "labs"],
  ["newton/energy-conservation/index.html", "labs"],
  ["newton/gravity-assist/index.html", "labs"],
  ["newton/inverse-square/index.html", "labs"],
  ["newton/lagrange-points/index.html", "labs"],
  ["newton/orbital-speed/index.html", "labs"],
  ["newton/shell-theorem/index.html", "labs"],
  ["newton/tidal-forces/index.html", "labs"]
];

const readPage = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const expectedLabels = ["历史博物馆", "宇宙探索", "科学实验室", "知识学习", "宇宙游乐场", "Cosmic Copilot"];

test("legacy workspaces use the exact six-section navigation in the required order", () => {
  for (const [path, active] of pages) {
    const page = readPage(path);
    const nav = page.match(/<nav class="platform-top-nav"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(nav, path + " is missing the platform navigation");
    assert.equal((nav.match(/<a\s/g) || []).length, 6, path + " should expose six global destinations");
    const labels = [...nav.matchAll(/<a\b[^>]*>([^<]+)<\/a>/g)].map((match) => match[1]);
    assert.deepEqual(labels, expectedLabels, path + " navigation labels or order are incorrect");
    assert.match(nav, active === "universe" ? /aria-current="page">宇宙探索/ : /aria-current="page">科学实验室/);
    assert.doesNotMatch(nav, /自由探索|太阳系探索|开普勒实验室|牛顿引力实验室|天文学历史/);
  }
});

test("simulation state and simulation time live together in the canvas status toolbar", () => {
  for (const path of ["explore/index.html", "solar-system/index.html", "kepler/index.html", "newton/orbital-speed/index.html"]) {
    const page = readPage(path);
    const start = page.indexOf('<div class="stage-toolbar">');
    const end = page.indexOf('<div class="canvas-wrap"', start);
    const toolbar = page.slice(start, end);
    const header = page.slice(page.indexOf("<header"), page.indexOf("</header>"));
    assert.ok(toolbar.includes('id="run-state"'), path + " status must be in the toolbar");
    assert.ok(toolbar.includes('id="sim-clock"'), path + " simulation time must be in the toolbar");
    assert.ok(toolbar.includes('id="help-btn"'), path + " help button must be in canvas controls");
    assert.doesNotMatch(header, /run-state|help-btn|模拟已暂停/);
    const overlay = page.match(/<div class="canvas-overlay">([\s\S]*?)<\/div>/)?.[1] || "";
    assert.doesNotMatch(overlay, /sim-clock/);
  }
});

test("workspace breadcrumbs follow the Newton laboratory hierarchy", () => {
  for (const path of ["explore/index.html", "solar-system/index.html", "kepler/index.html", "newton/orbital-speed/index.html"]) {
    const page = readPage(path);
    const toolbar = page.slice(page.indexOf('<div class="stage-toolbar">'), page.indexOf('<div class="canvas-wrap"'));
    assert.match(toolbar, /id="reset-scene"[\s\S]*?id="help-btn"/);
  }
  assert.match(readPage("kepler/index.html"), /class="workspace-back-link" href="\.\.\/laboratories\/">← 返回科学实验室/);

  const newtonExperiments = [
    "newton/cavendish/index.html",
    "newton/energy-conservation/index.html",
    "newton/gravity-assist/index.html",
    "newton/inverse-square/index.html",
    "newton/lagrange-points/index.html",
    "newton/orbital-speed/index.html",
    "newton/shell-theorem/index.html",
    "newton/tidal-forces/index.html"
  ];
  for (const path of newtonExperiments) {
    assert.match(readPage(path), /class="[^"]*workspace-back-link" href="\.\.\/">← 返回牛顿引力实验室</, path + " must return to the Newton laboratory hub");
  }
  assert.match(readPage("newton/index.html"), /class="workspace-back-link" href="\.\.\/laboratories\/">← 返回科学实验室/, "Newton hub must return to Science Laboratories");
});
test("workspace navigation styling is explicit, self-contained, and responsive", () => {
  const css = readFileSync(new URL("../src/styles/shared-components.css", import.meta.url), "utf8");
  assert.match(css, /\.workspace-platform-header \.platform-top-nav\s*\{/);
  assert.match(css, /aria-current="page"/);
  assert.match(css, /rgba\(226,232,240,\.72\)/);
  assert.match(css, /text-decoration:none!important/);
  assert.match(css, /gap:20px!important/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /\.workspace-back-link[\s\S]*?border:0!important/);
  for (const [path] of pages) {
    const page = readPage(path);
    assert.match(page, /id="workspace-platform-navigation-critical"/, path + " must include critical inline navigation CSS");
    assert.ok(page.includes('href="../learning/"') || page.includes('href="../../learning/"'), path + " is missing Knowledge Learning destination");
  }
});
