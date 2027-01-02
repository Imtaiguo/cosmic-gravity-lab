import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/eras/heliocentric-revolution/index.html", import.meta.url), "utf8");

test("Copernican exhibition is a complete third-era story", () => {
  assert.match(page, /THROUGH THE AGES · 03 \/ 10/);
  assert.match(page, /<h1>哥白尼与日心说革命<\/h1>/);
  for (const chapter of [
    "一个成功体系留下的问题",
    "一场革命，生长在长期积累的知识之上",
    "哥白尼重新安排的，不只是太阳和地球的位置",
    "逆行不再是行星真的掉头",
    "如果地球在运动，为什么我们感觉不到？",
    "《天体运行论》：一个新宇宙模型终于印刷出来",
    "新模型出版了，争论却没有结束"
  ]) assert.ok(page.includes(chapter), `missing chapter: ${chapter}`);
});

test("Copernican exhibition preserves chronological navigation", () => {
  assert.match(page, /href="\.\.\/geocentric-order\/"[^>]*>[\s\S]*?回到上一时代：地心宇宙的秩序/);
  assert.match(page, /href="\.\.\/galileo-telescope\/"[^>]*>[\s\S]*?探索下一时代：伽利略与望远镜/);
  assert.match(page, /href="\.\.\/#timeline"|href="\.\.\/#timeline"/);
  assert.match(page, /回到历史长河/);
});

test("exhibition distinguishes Copernicus's model from later evidence", () => {
  assert.match(page, /仍然使用偏心圆和本轮/);
  assert.match(page, /恒星视差/);
  assert.match(page, /不是1543年某一天所有人突然改变信念/);
  assert.match(page, /Stanford Encyclopedia of Philosophy/);
  assert.match(page, /OpenStax Astronomy/);
  assert.match(page, /NASA Earth Observatory/);
});
