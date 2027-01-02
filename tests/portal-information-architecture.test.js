import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/styles/portal.css", import.meta.url), "utf8");

test("portal separates astronomy history into Part 1 and simulation workspaces into Part 2", () => {
  const partOne = html.indexOf('class="history-path"');
  const partTwo = html.indexOf('class="systems"');
  assert.ok(partOne >= 0 && partTwo > partOne, "history must appear as Part 1 before workspaces");
  assert.match(html, /PART 1 · LEARN THE STORY/);
  assert.match(html, /PART 2 · EXPLORE THE UNIVERSE/);
  assert.match(html, /认识宇宙/);
  assert.match(html, /探索宇宙/);
  assert.match(html, /href="astronomy-history\/"/);
});

test("the four simulation workspaces appear as peer cards with local numbering", () => {
  const start = html.indexOf('<div class="system-grid">');
  const end = html.indexOf("</div>", start);
  const grid = html.slice(start, html.indexOf("</section>", start));
  assert.equal((grid.match(/class="system-card/g) || []).length, 4);
  assert.match(grid, /01 \/ CREATE/);
  assert.match(grid, /02 \/ OBSERVE/);
  assert.match(grid, /03 \/ EXPERIMENT/);
  assert.match(grid, /04 \/ INVESTIGATE/);
  assert.doesNotMatch(grid, /astronomy-history|DISCOVER HISTORY|04\s*\//);
  assert.ok(end > start);
});

test("history remains a standalone feature section, separate from the four workspace cards", () => {
  assert.ok(html.includes('<a class="history-path" href="astronomy-history/" aria-labelledby="history-path-title">'));
  assert.ok(html.includes('<span class="history-path-action">走进天文学发展史'));
  assert.match(html, /<span class="history-path-action">走进天文学发展史/);
  assert.doesNotMatch(html, /<a class="history-path-action"/);
  assert.doesNotMatch(html, /class="system-card history-system-card"/);
  assert.match(css, /\.history-path\s*\{/);
  assert.match(css, /\.system-grid\s*\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
});


test("homepage hero has layered deep-space atmosphere without replacing its gravity illustration", () => {
  assert.match(css, /\.hero::before\s*\{/);
  assert.match(css, /\.hero::after\s*\{/);
  assert.match(css, /radial-gradient\(1\.2px 1\.2px at/);
  assert.match(css, /\.hero-gravity-art\s*\{/);
  assert.match(css, /prefers-reduced-motion/);
});


test("homepage hero uses a near-black starfield with distinct stellar highlights", () => {
  assert.match(css, /linear-gradient\(112deg,#050506 0%,#080809 48%,#060607 100%\)/);
  assert.match(css, /radial-gradient\(2\.4px 2\.4px at/);
  assert.match(css, /rgba\(255,250,239,\.98\)/);
  assert.match(css, /linear-gradient\(90deg,transparent .*rgba\(255,244,220,\.18\)/);
  assert.match(css, /prefers-reduced-motion/);
});


test("portal renders a full-viewport three-layer starfield with scroll parallax", () => {
  assert.match(html, /<canvas class="deep-space-canvas" aria-hidden="true">/);
  assert.match(html, /speed:\.018/);
  assert.match(html, /speed:\.052/);
  assert.match(html, /speed:\.105/);
  assert.match(html, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.deep-space-canvas\{position:fixed;inset:0/);
  assert.match(css, /\.portal::before\{content:"";position:fixed/);
  assert.match(css, /\.celestial-grid\{position:fixed;inset:0/);
});

test("hero gravity artwork spans the viewport and history artwork shows a scale-spanning dashed arc", () => {
  assert.match(html, /class="gravity-field" preserveAspectRatio="xMidYMid slice"/);
  assert.match(css, /\.hero-gravity-art\{position:absolute;z-index:1;top:-28px;left:50%;width:100vw/);
  assert.match(html, /class="history-scale-arc"/);
  assert.match(html, /stroke-dasharray="3 8"/);
  assert.doesNotMatch(html, /history-orbit history-orbit-a/);
});

test("portal feature cards are translucent and no longer use opaque boxed panels", () => {
  assert.match(css, /\.history-path\{background:linear-gradient\(112deg,rgba\(13,15,17,\.48\)/);
  assert.match(css, /\.system-card,\.system-card\.featured\{background:linear-gradient\(155deg,rgba\(16,19,22,\.48\)/);
  assert.match(css, /border-top:1px solid rgba\(177,190,199,\.2\)/);
});


test("homepage hero keeps its title clear and gives the central star a more natural finish", () => {
  assert.doesNotMatch(html, /EXPLORE THE LAB/);
  assert.match(css, /\.hero-copy::before\s*\{/);
  assert.match(html, /transform="translate\(22 14\)"/);
  assert.match(html, /gravity-star-texture/);
  assert.match(html, /gravity-star-atmosphere/);
  assert.match(html, /count:Math\.round\(320\*density\)/);
  assert.match(html, /count:Math\.round\(150\*density\)/);
  assert.match(html, /count:Math\.round\(44\*density\)/);
});
