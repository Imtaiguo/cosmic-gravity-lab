import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/eras/kepler-orbits/index.html", import.meta.url), "utf8");

test("Kepler exhibition is a complete fifth-era historical story", () => {
  assert.match(page, /THROUGH THE AGES · 05 \/ 10/);
  assert.match(page, /<h1>开普勒与行星运动<\/h1>/);
  for (const chapter of [
    "看见更多，并不等于已经知道行星怎样运动",
    "第谷：在望远镜之前，把天空测量到极致",
    "第谷与开普勒：合作并不意味着没有摩擦",
    "火星不肯服从圆：一场持续多年的计算之战",
    "从速度变化到椭圆：行星运动不再是完美圆周",
    "第三定律：行星之间存在一条共同的数学关系",
    "鲁道夫星表：规律还要能够准确预测天空",
    "行星怎样运动已经清楚，为什么这样运动仍待解释"
  ]) assert.ok(page.includes(chapter), `missing chapter: ${chapter}`);
});

test("Kepler exhibition preserves the ten-era navigation sequence", () => {
  assert.match(page, /href="\.\.\/galileo-telescope\/"[^>]*>[\s\S]*?回到上一时代：伽利略与望远镜/);
  assert.match(page, /href="\.\.\/newton-gravity\/"[^>]*>[\s\S]*?探索下一时代：牛顿与万有引力/);
  assert.match(page, /href="\.\.\/\.\.\/#timeline"/);
  assert.match(page, /回到历史长河/);
});

test("Kepler exhibition distinguishes the discovery and publication chronology", () => {
  assert.match(page, /先形成了关于行星速度变化的面积规律，再逐步确定火星轨道是椭圆/);
  assert.match(page, /1609年出版的《新天文学》/);
  assert.match(page, /1619年出版《世界的和谐》/);
  assert.match(page, /第一、第二定律发表于1609年/);
  assert.match(page, /第三定律发表于1619年/);
});

test("Kepler exhibition keeps historical and scientific nuance", () => {
  assert.match(page, /第谷提出了自己的地心—日心混合体系/);
  assert.match(page, /第谷起初并未把全部记录交给他/);
  assert.match(page, /八角分/);
  assert.match(page, /开普勒当时并没有给出今天牛顿式的万有引力定律/);
  assert.match(page, /T² ∝ a³/);
  assert.match(page, /Stanford Encyclopedia of Philosophy/);
  assert.match(page, /NASA Earth Observatory/);
  assert.match(page, /Library of Congress/);
});
