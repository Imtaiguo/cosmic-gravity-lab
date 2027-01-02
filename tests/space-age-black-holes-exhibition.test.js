import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/eras/space-age-black-holes/index.html", import.meta.url), "utf8");

test("space age exhibition tells a complete ninth-era story", () => {
  assert.match(page, /THROUGH THE AGES · 09 \/ 10/);
  assert.match(page, /<h1 id="era-title">走出地球：空间时代与黑洞探索<\/h1>/);
  for (const chapter of [
    "我们仰望同一片天空，却并没有看到全部宇宙",
    "从火箭到卫星：把望远镜送出大气层",
    "1962年：一枚探空火箭，发现了看不见的X射线天空",
    "黑洞：从方程中的可能性，到宇宙中的候选者",
    "天鹅座X-1：看不见的伴星，留下了引力的证据",
    "哈勃：把人类的视线安放在大气层之外",
    "从恒星级到超大质量：黑洞不只存在于双星系统",
    "2019年：人类第一次获得黑洞阴影图像",
    "太空时代留下的，不只是一批望远镜"
  ]) assert.ok(page.includes(chapter), `missing chapter: ${chapter}`);
});

test("space astronomy history preserves key dates and contributors", () => {
  for (const term of [
    "莱曼·斯皮策", "斯普特尼克1号", "探索者1号", "里卡尔多·贾科尼",
    "天蝎座X-1", "Uhuru", "钱德拉塞卡", "奥本海默", "斯奈德",
    "彭罗斯", "霍金", "1990年4月24日", "1993年", "1999 ·", "2019年4月10日"
  ]) assert.ok(page.includes(term), `missing historical detail: ${term}`);
});

test("black hole evidence is explained without confusing observation and inference", () => {
  for (const term of ["吸积盘", "X射线", "天鹅座X-1", "双星系统", "轨道动力学", "事件视界", "黑洞阴影", "M87"]) {
    assert.ok(page.includes(term), `missing scientific concept: ${term}`);
  }
  assert.match(page, /并不是“看见黑洞内部”/);
  assert.match(page, /霍金辐射/);
  assert.match(page, /理论预言/);
  assert.match(page, /不是M87\*真实图像/);
  assert.match(page, /不是事件视界表面发光/);
});

test("space telescope and multi-wavelength explanations retain scientific distinctions", () => {
  assert.match(page, /大气层/);
  assert.match(page, /紫外线、X射线和伽马射线/);
  assert.match(page, /地面天文学互相补充/);
  assert.match(page, /主镜存在球面像差/);
  assert.match(page, /校正光学系统/);
  assert.match(page, /不是第一台空间望远镜/);
});

test("ninth exhibition has sources and correct adjacent-era navigation", () => {
  assert.ok(page.includes('href="../relativity-expanding-universe/"'));
  assert.ok(page.includes('href="../multimessenger-astronomy/"'));
  assert.ok(page.includes('href="../../#timeline"'));
  assert.match(page, /回到上一时代：时空革命：相对论与膨胀宇宙/);
  assert.match(page, /探索下一时代：多信使宇宙：现代天文学/);
  assert.match(page, /NASA Goddard/);
  assert.match(page, /事件视界望远镜合作组/);
  assert.match(page, /哈佛-史密森天体物理中心/);
});
