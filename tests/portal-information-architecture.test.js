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

test("only the three simulation workspaces appear as peer cards with local numbering", () => {
  const start = html.indexOf('<div class="system-grid">');
  const end = html.indexOf("</div>", start);
  const grid = html.slice(start, html.indexOf("</section>", start));
  assert.equal((grid.match(/class="system-card/g) || []).length, 3);
  assert.match(grid, /01 \/ CREATE/);
  assert.match(grid, /02 \/ OBSERVE/);
  assert.match(grid, /03 \/ EXPERIMENT/);
  assert.doesNotMatch(grid, /astronomy-history|DISCOVER HISTORY|04\s*\//);
  assert.ok(end > start);
});

test("history is a standalone feature section, not a fourth workspace card", () => {
  assert.ok(html.includes('<a class="history-path" href="astronomy-history/" aria-labelledby="history-path-title">'));
  assert.ok(html.includes('<span class="history-path-action">走进天文学发展史'));
  assert.match(html, /<span class="history-path-action">走进天文学发展史/);
  assert.doesNotMatch(html, /<a class="history-path-action"/);
  assert.doesNotMatch(html, /class="system-card history-system-card"/);
  assert.match(css, /\.history-path\s*\{/);
  assert.match(css, /\.system-grid\s*\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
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
