import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../astronomy-history/people/copernicus/index.html", import.meta.url), "utf8");

test("Copernicus biography tells a complete, sourced human story", () => {
  for (const section of [
    "一个商人家庭的孩子，走进了知识的世界",
    "旧宇宙并非荒唐：它有自己的成功，也有难以统一的部分",
    "哥白尼究竟改变了什么？",
    "他仍然相信圆：哥白尼不是现代太阳系模型的终点",
    "一份手稿，等待了几十年才走向印刷",
    "书出版了，但它并没有立刻让世界改变",
    "走近原始文献，也看看后来的研究"
  ]) assert.ok(page.includes(section), `missing biography section: ${section}`);
});

test("Copernicus biography preserves important historical distinctions", () => {
  for (const term of [
    "1473年2月19日", "1491年", "1503年", "《小评注》",
    "乔治·约阿希姆·雷蒂库斯", "1543年在纽伦堡出版",
    "阿里斯塔克", "偏心圆和本轮", "恒星视差",
    "安德烈亚斯·奥西анд尔", "第谷·布拉赫", "开普勒", "伽利略"
  ]) assert.ok(page.includes(term), `missing historical detail: ${term}`);
  assert.match(page, /不是1543年某一天所有人突然改变信念/);
  assert.match(page, /target="_blank" rel="noopener noreferrer"/);
});

test("Copernicus biography links to sources and the next explorer", () => {
  for (const url of [
    "https://catalogue.museogalileo.it/biography/NicolausCopernicus.html",
    "https://plato.stanford.edu/entries/copernicus/",
    "https://www.loc.gov/collections/finding-our-place-in-the-cosmos-with-carl-sagan/articles-and-essays/modeling-the-cosmos/whose-revolution-copernicus-brahe-and-kepler",
    "https://www.early-astronomy-um.org/western_revolutionibus1.php",
    "../tycho-brahe/"
  ]) assert.ok(page.includes(url), `missing source or navigation: ${url}`);
  assert.match(page, /name="viewport"/);
  assert.match(page, /alt="[^"]+"/);
});
