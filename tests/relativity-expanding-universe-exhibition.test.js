import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/eras/relativity-expanding-universe/index.html", import.meta.url), "utf8");

test("relativity exhibition tells a complete eighth-era story", () => {
  assert.match(page, /THROUGH THE AGES · 08 \/ 10/);
  assert.match(page, /<h1 id="era-title">时空革命：相对论与膨胀宇宙<\/h1>/);
  for (const chapter of [
    "宇宙的舞台，也许并不是永远不变的",
    "1905年：时间不再是所有人的同一只钟",
    "1915年：引力不再只是隔空拉扯",
    "1919年日食：一次观测，令相对论走进公众视野",
    "弗里德曼与勒梅特：方程允许宇宙膨胀",
    "先要知道星系有多远，才能知道它们如何运动",
    "膨胀的不是星系在空旷房间里互相逃跑",
    "宇宙有了历史：它可以演化，也留下可检验的线索"
  ]) assert.ok(page.includes(chapter), `missing chapter: ${chapter}`);
});

test("relativity history distinguishes special relativity, general relativity, and the 1919 eclipse", () => {
  for (const term of ["1905", "1915", "1916", "狭义相对论", "广义相对论", "洛伦兹", "庞加莱", "闵可夫斯基", "爱丁顿", "普林西比", "索布拉尔"]) {
    assert.ok(page.includes(term), `missing historical detail: ${term}`);
  }
  assert.match(page, /不能把它讲成一次毫无不确定性的终局实验/);
  assert.match(page, /二维类比/);
});

test("expanding-universe account credits theory, distance scale, and redshift observations", () => {
  for (const term of ["1917", "1922", "1927", "1929", "弗里德曼", "勒梅特", "哈勃", "斯里弗", "勒维特", "哈马森", "造父变星"]) {
    assert.ok(page.includes(term), `missing cosmology contributor or date: ${term}`);
  }
  assert.match(page, /不是某一位科学家独自完成/);
  assert.match(page, /红移/);
  assert.match(page, /空间的尺度因子/);
  assert.match(page, /没有一个特殊的中心/);
});

test("scientific explanations preserve scale and model distinctions", () => {
  assert.match(page, /不同惯性参考系/);
  assert.match(page, /物质与能量影响时空几何/);
  assert.match(page, /不能简单等同于一辆汽车/);
  assert.match(page, /引力束缚的系统/);
  assert.match(page, /宇宙微波背景/);
});

test("eighth exhibition links to the real seventh and ninth exhibitions and timeline", () => {
  assert.ok(page.includes('href="../stellar-astrophysics/"'), "previous exhibition link should target exhibition seven");
  assert.ok(page.includes('href="../space-age-black-holes/"'), "next exhibition link should target exhibition nine");
  assert.ok(page.includes('href="../../#timeline"'), "history timeline link should point to the parent history page");
  assert.match(page, /回到上一时代/);
  assert.match(page, /探索下一时代/);
  assert.match(page, /American Institute of Physics/);
  assert.match(page, /OpenStax/);
  assert.match(page, /NASA/);
});
