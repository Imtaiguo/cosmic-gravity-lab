import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const people = [
  ["ptolemy", null, "copernicus"],
  ["copernicus", "ptolemy", "tycho-brahe"],
  ["tycho-brahe", "copernicus", "galileo"],
  ["galileo", "tycho-brahe", "kepler"],
  ["kepler", "galileo", "newton"],
  ["newton", "kepler", "einstein"],
  ["einstein", "newton", "edwin-hubble"],
  ["edwin-hubble", "einstein", "stephen-hawking"],
  ["stephen-hawking", "edwin-hubble", "vera-rubin"],
  ["vera-rubin", "stephen-hawking", null]
];

test("every explorer biography has correctly ordered previous and next navigation", () => {
  for (const [slug, previous, next] of people) {
    const page = readFileSync(new URL(`../astronomy-history/people/${slug}/index.html`, import.meta.url), "utf8");
    assert.match(page, /aria-label="星空探索者人物导航"/, `${slug}: missing navigation`);
    if (previous) assert.ok(page.includes(`href="../${previous}/"`), `${slug}: missing previous explorer`);
    else assert.ok(!/class="person-story-card person-story-prev"/.test(page), `${slug}: first explorer must not link backwards`);
    if (next) assert.ok(page.includes(`href="../${next}/"`), `${slug}: missing next explorer`);
    else assert.ok(!/class="person-story-card person-story-next"/.test(page), `${slug}: last explorer must not link forwards`);
  }
});

test("Copernicus long-form story uses exhibition-scale readable typography", () => {
  const page = readFileSync(new URL("../astronomy-history/people/copernicus/index.html", import.meta.url), "utf8");
  assert.match(page, /\.copernicus-story p\{margin:0 0 20px;color:#c7d0dc;font-size:18px;line-height:2\}/);
  assert.match(page, /font-size:16px;line-height:1\.95/);
});
