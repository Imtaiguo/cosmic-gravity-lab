import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/eras/galileo-telescope/index.html", import.meta.url), "utf8");

test("Galileo exhibition is a complete fourth-era story", () => {
  assert.match(page, /THROUGH THE AGES · 04 \/ 10/);
  assert.match(page, /<h1>伽利略与望远镜<\/h1>/);
  for (const chapter of [
    "如果眼睛看不清天空，我们能不能造一双新的眼睛？",
    "伽利略改进了望远镜，也改变了它的用途",
    "月球表面并不光滑",
    "木星身边的四颗小星",
    "金星的盈亏",
    "太阳黑子：太阳也会变化",
    "《星际信使》",
    "观测改变了争论，却没有让争论立即结束"
  ]) assert.ok(page.includes(chapter), `missing chapter: ${chapter}`);
});

test("Galileo exhibition preserves chronology and historical navigation", () => {
  assert.match(page, /href="\.\.\/heliocentric-revolution\/"[^>]*>[\s\S]*?回到上一时代：哥白尼与日心说革命/);
  assert.match(page, /href="\.\.\/kepler-orbits\/"[^>]*>[\s\S]*?探索下一时代：开普勒与行星运动/);
  assert.match(page, /href="\.\.\/\.\.\/#timeline"/);
  assert.match(page, /回到历史长河/);
});

test("Galileo exhibition avoids overstating what observations proved", () => {
  assert.match(page, /望远镜并不是伽利略凭空发明的/);
  assert.match(page, /金星相位并不能单独证明地球也绕太阳运行/);
  assert.match(page, /第谷体系也能解释它/);
  assert.match(page, /太阳黑子的观测并非伽利略一人的独立发现/);
  assert.match(page, /Eppur si muove/);
  assert.match(page, /Stanford Encyclopedia of Philosophy/);
  assert.match(page, /Library of Congress/);
  assert.match(page, /NASA Science/);
});
