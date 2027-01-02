import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/eras/newton-gravity/index.html", import.meta.url), "utf8");

test("Newton exhibition is a complete sixth-era historical story", () => {
  assert.match(page, /THROUGH THE AGES · 06 \/ 10/);
  assert.match(page, /<h1>牛顿与万有引力<\/h1>/);
  for (const chapter of [
    "地上的物体会下落，天上的星体会运行",
    "牛顿不是从零开始",
    "牛顿：把数学、实验与自然哲学连在一起",
    "先理解运动：物体为什么会改变速度和方向",
    "万有引力：任何两个有质量的物体都相互吸引",
    "月球为什么没有掉下来？它其实一直在“下落”",
    "哈雷的一次拜访，推动一本改变科学史的著作问世",
    "从行星到彗星：同一套规律解释更多天空现象",
    "宇宙有了统一的力学"
  ]) assert.ok(page.includes(chapter), `missing chapter: ${chapter}`);
});

test("Newton exhibition preserves the ten-era navigation sequence", () => {
  assert.match(page, /href="\.\.\/kepler-orbits\/"[^>]*>[\s\S]*?回到上一时代：开普勒与行星运动/);
  assert.match(page, /href="\.\.\/stellar-astrophysics\/"[^>]*>[\s\S]*?探索下一时代：星光的秘密：天体物理学的诞生/);
  assert.match(page, /href="\.\.\/\.\.\/#timeline"/);
  assert.match(page, /回到历史长河/);
});

test("Newton exhibition accurately distinguishes the historical contributions", () => {
  assert.match(page, /伽利略/);
  assert.match(page, /开普勒/);
  assert.match(page, /胡克/);
  assert.match(page, /雷恩/);
  assert.match(page, /哈雷/);
  assert.match(page, /1687年出版/);
  // Match the historical claim, not one exact connective phrase.
  assert.match(page, /苹果落地.*不等于他在苹果落地的一刻就完成了万有引力定律/);
  assert.match(page, /Newton Project/);
  assert.match(page, /Stanford Encyclopedia of Philosophy/);
});

test("Newton exhibition uses browser-native accessible formula markup", () => {
  assert.match(page, /F = G/);
  assert.match(page, /formula-symbol/);
  assert.match(page, /aria-label="合外力矢量等于质量乘以加速度矢量"/);
  assert.ok(page.includes("m<sub>1</sub>m<sub>2</sub>"));
  assert.ok(page.includes("r<sup>2</sup>"));
  assert.ok(!page.includes(String.raw`\\(`));
  assert.ok(!page.includes(String.raw`\\)`));
  assert.match(page, /作用与反作用/);
  assert.match(page, /球对称天体/);
  assert.match(page, /现代SI制常见写法/);
  assert.match(page, /没有给出一个令所有同时代哲学家满意的引力机制解释/);
});
