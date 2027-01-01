import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/ancient-sky/index.html", import.meta.url), "utf8");
const script = readFileSync(new URL("../src/ancient-sky.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles/ancient-sky.css", import.meta.url), "utf8");

test("ancient sky exhibition includes the historical narrative and model", () => {
  for (const phrase of ["月相与历法", "星辰与季节", "行星的游荡", "托勒密", "均轮", "本轮", "偏心圆", "均衡点", "巴比伦", "古埃及", "中国古代", "古希腊"]) {
    assert.ok(page.includes(phrase), `missing exhibition content: ${phrase}`);
  }
  assert.match(page, /id="epicycle-canvas"/);
  assert.match(page, /id="epicycle-radius"/);
  assert.match(page, /id="epicycle-speed"/);
});

test("interactive model has controls, reduced-motion support and explanatory caveat", () => {
  assert.match(script, /prefers-reduced-motion/);
  assert.match(script, /pointAt/);
  assert.match(script, /setRunning/);
  assert.match(script, /const shouldStart = value && !running/);
  assert.match(script, /model-reset/);
  assert.match(page, /简化几何模型/);
  assert.match(styles, /@media\(max-width:620px\)/);
});

test("history landing page links the first era and featured exhibition to the new room", () => {
  const landing = readFileSync(new URL("../astronomy-history/index.html", import.meta.url), "utf8");
  assert.match(landing, /href="ancient-sky\/"[^>]*>探索这一时代/);
  assert.match(landing, /href="ancient-sky\/"[^>]*>进入展厅/);
});
