import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/eras/stellar-astrophysics/index.html", import.meta.url), "utf8");

test("stellar astrophysics exhibition tells a complete seventh-era story", () => {
  assert.match(page, /THROUGH THE AGES · 07 \/ 10/);
  assert.match(page, /<h1>星光的秘密：天体物理学的诞生<\/h1>/);
  for (const chapter of [
    "我们知道星星在哪里，却不知道它们究竟是什么",
    "第一步：把光展开，发现颜色之间藏着细线",
    "1859年：实验室里的火焰，解释了太阳上的暗线",
    "把光谱仪对准恒星：星星也有自己的“指纹”",
    "星星并非千篇一律：分类让恒星世界显出秩序",
    "一束星光，能告诉我们多少事情？",
    "宇宙不再只是天体的地图"
  ]) assert.ok(page.includes(chapter), `missing chapter: ${chapter}`);
});

test("stellar spectroscopy history distinguishes key contributors and chronology", () => {
  for (const term of [
    "沃拉斯顿", "夫琅禾费", "基尔霍夫", "本生", "威廉·哈金斯",
    "安杰洛·塞基", "威廉敏娜·弗莱明", "安东妮娅·莫里", "安妮·坎农",
    "1802", "1814", "1859", "1868", "1872", "1922"
  ]) assert.ok(page.includes(term), `missing historical detail: ${term}`);
  assert.match(page, /多普勒/);
  assert.match(page, /不能用单一“天才瞬间”概括/);
});

test("stellar spectroscopy concepts are explained without overclaiming", () => {
  assert.match(page, /发射线/);
  assert.match(page, /吸收线/);
  assert.match(page, /实验室/);
  assert.match(page, /视线方向/);
  assert.match(page, /温度/);
  assert.match(page, /电离状态/);
  assert.match(page, /OBAFGKM/);
  assert.match(page, /不是元素组成的排列/);
  assert.match(page, /不直接给出天体在天空平面内的横向速度/);
});

test("stellar exhibition preserves adjacent era navigation and sources", () => {
  assert.match(page, /href="\.\.\/newton-gravity\/"[^>]*>[\s\S]*?回到上一时代：牛顿与万有引力/);
  assert.match(page, /href="\.\.\/relativity-expanding-universe\/"[^>]*>[\s\S]*?探索下一时代：时空革命：相对论与膨胀宇宙/);
  assert.match(page, /href="\.\.\/\.\.\/#timeline"/);
  assert.match(page, /American Institute of Physics/);
  assert.match(page, /Harvard-Smithsonian/);
  assert.match(page, /OpenStax/);
});
