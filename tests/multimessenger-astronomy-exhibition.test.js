import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/eras/multimessenger-astronomy/index.html", import.meta.url), "utf8");

test("tenth exhibition presents a complete multimessenger astronomy story", () => {
  assert.match(page, /THROUGH THE AGES · 10 \/ 10/);
  assert.match(page, /<h1 id="era-title">多信使宇宙：聆听时空，捕捉宇宙粒子<\/h1>/);
  for (const chapter of [
    "如果宇宙不只通过光说话呢？",
    "四种信使，四种不同的宇宙语言",
    "2015年：人类第一次直接探测到引力波",
    "2017年：同一场宇宙爆发，被不同信使共同看见",
    "2017年：一颗中微子，把望远镜指向遥远耀变体",
    "宇宙线：高能粒子留下的谜题",
    "一场宇宙事件，如何召集全球观测网络？",
    "多信使不是多看几张照片，而是回答不同的问题",
    "历史没有终点：我们仍在学习如何聆听宇宙"
  ]) assert.ok(page.includes(chapter), `missing chapter: ${chapter}`);
});

test("exhibition distinguishes the four messenger types and their physics", () => {
  for (const term of ["电磁波：宇宙的光","引力波：时空的涟漪","中微子：穿行宇宙的幽灵粒子","宇宙线：来自太空的高能粒子","洛伦兹力","切伦科夫光","激光干涉仪","4公里"]) {
    assert.ok(page.includes(term), `missing scientific concept: ${term}`);
  }
  assert.match(page, /宇宙线带电/);
  assert.match(page, /中微子电中性/);
  assert.match(page, /不是多看几张照片/);
});

test("GW150914 and GW170817 chronology and scientific significance are accurate", () => {
  for (const term of ["1916年","2015年9月14日","GW150914","2016年2月","2017年8月17日","GW170817","GRB 170817A","1.7秒","Fermi","INTEGRAL","标准汽笛","standard siren","r-process"]) {
    assert.ok(page.includes(term), `missing gravitational-wave detail: ${term}`);
  }
  assert.match(page, /当时并没有对应的电磁波信号被确认/);
  assert.match(page, /不能据此断言宇宙中所有金、铂等重元素都只来自中子星并合/);
});

test("neutrino and cosmic-ray cases distinguish association from proof", () => {
  for (const term of ["IceCube-170922A","TXS 0506+056","2017年9月22日","南极冰层深处","维克托·赫斯","1912年","Pierre Auger Observatory"]) {
    assert.ok(page.includes(term), `missing particle astronomy detail: ${term}`);
  }
  assert.match(page, /不能把一次方向和时间上的关联说成所有高能中微子的起源都已解决/);
  assert.match(page, /宇宙线中的带电粒子会受到洛伦兹力作用/);
});

test("tenth exhibition has credible primary references and terminal-era navigation", () => {
  assert.ok(page.includes('href="../space-age-black-holes/"'));
  assert.ok(page.includes('href="../../#timeline"'));
  assert.match(page, /PREVIOUS EXHIBITION · 09 \/ 10/);
  assert.match(page, /回到上一时代：走出地球：空间时代与黑洞探索/);
  assert.match(page, /LIGO Scientific Collaboration/);
  assert.match(page, /IceCube/);
  assert.match(page, /事件视界望远镜合作组/);
  assert.doesNotMatch(page, /NEXT EXHIBITION/);
});
