import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const landing = readFileSync(new URL("../astronomy-history/index.html", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles/astronomy-history.css", import.meta.url), "utf8");

test("history landing navigation includes a working Newton laboratory entry", () => {
  assert.match(landing, /<a href="\.\.\/newton\/">牛顿引力实验室<\/a>/);
});

test("history landing page presents ten distinct chronological eras", () => {
  for (const title of ["仰望星空的文明", "地心宇宙的秩序", "哥白尼与日心说革命", "伽利略与望远镜", "开普勒与行星运动", "牛顿与万有引力", "星光的秘密：天体物理学的诞生", "时空革命：相对论与膨胀宇宙", "走出地球：空间时代与黑洞探索", "多信使宇宙：现代天文学"]) {
    assert.ok(landing.includes(title), `missing era: ${title}`);
  }
  assert.equal((landing.match(/class="era-card /g) || []).length, 10);
  assert.equal((landing.match(/class="era-link"/g) || []).length, 10);
  assert.equal((landing.match(/>探索这一时代 <span>/g) || []).length, 10);
});

test("people stories are a separate second part, not a duplicate exhibition grid", () => {
  assert.match(landing, /PART II · THE PEOPLE BEHIND THE STARS/);
  for (const person of ["托勒密", "哥白尼", "第谷·布拉赫", "伽利略", "开普勒", "牛顿", "阿尔伯特·爱因斯坦", "埃德温·哈勃", "史蒂芬·霍金", "薇拉·鲁宾"]) {
    assert.ok(landing.includes(person), `missing historical figure: ${person}`);
  }
  assert.match(landing, /id="people"/);
  assert.doesNotMatch(landing, /从一个问题，走进一段历史/);
  assert.doesNotMatch(landing, /exhibition-grid|exhibition-card/);
});

test("retired first-draft exhibition is removed and its styles remain responsive", () => {
  assert.equal(existsSync(new URL("../astronomy-history/ancient-sky/index.html", import.meta.url)), false);
  assert.equal(existsSync(new URL("../src/ancient-sky.js", import.meta.url)), false);
  assert.match(styles, /\.people-book/);
  assert.match(styles, /@media\(max-width:760px\)/);
});

test("history timeline filters retain all historical and modern controls with accessible state", () => {
  for (const filter of ['data-filter="all"', 'data-filter="ancient"', 'data-filter="revolution"', 'data-filter="mechanics"', 'data-filter="modern"']) {
    assert.ok(landing.includes(filter), `missing timeline filter: ${filter}`);
  }
  assert.match(landing, /id="filter-empty"/);
});


test("people gallery includes ten historically sourced portraits with attribution", () => {
  assert.equal((landing.match(/class="person-portrait-card"/g) || []).length, 10);
  assert.equal((landing.match(/<img src="https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\//g) || []).length, 10);
  assert.equal((landing.match(/肖像来源 ↗/g) || []).length, 10);
  assert.match(landing, /非本人时代画像/);
  assert.match(styles, /\.people-portrait-grid/);
  assert.match(styles, /\.person-portrait-card:hover/);
});


test("each historical portrait has a distinct story entrance and a real destination page", () => {
  const people = ["ptolemy", "copernicus", "tycho-brahe", "galileo", "kepler", "newton", "einstein", "edwin-hubble", "stephen-hawking", "vera-rubin"];
  assert.equal((landing.match(/class="person-story-link"/g) || []).length, 10);
  for (const slug of people) {
    const page = new URL("../astronomy-history/people/" + slug + "/index.html", import.meta.url);
    assert.equal(existsSync(page), true, "missing story doorway for " + slug);
    assert.ok(landing.includes('href="./people/' + slug + '/"'), "missing landing link for " + slug);
  }
  assert.match(styles, /\.person-story-link/);
  assert.match(styles, /\.person-room-cover/);
});


test("people story introduction sits above the portrait grid and all ten story links are explicit", () => {
  const introIndex = landing.indexOf('class="book-intro"');
  const galleryIndex = landing.indexOf('class="people-book"');
  assert.ok(introIndex >= 0 && galleryIndex > introIndex, "story introduction must precede portrait gallery");
  assert.equal((landing.match(/走进(?:他|她)的故事 <span aria-hidden="true">↗<\/span>/g) || []).length, 10);
  assert.match(styles, /\.people-section \.book-intro\{[\s\S]*?margin:30px auto 24px/);
  assert.match(styles, /\.people-section \.person-portrait\{height:176px\}/);
  assert.match(styles, /\.people-section \.person-portrait-copy>a\.person-story-link/);
});


test("the four modern eras have individual exhibition destinations", () => {
  const eras = ["stellar-astrophysics", "relativity-expanding-universe", "space-age-black-holes", "multimessenger-astronomy"];
  for (const slug of eras) {
    const page = new URL("../astronomy-history/eras/" + slug + "/index.html", import.meta.url);
    assert.equal(existsSync(page), true, "missing era room for " + slug);
    assert.ok(landing.includes('href="./eras/' + slug + '/"'), "missing era link for " + slug);
  }
  assert.match(landing, /data-filter="modern"/);
});


test("the four modern era cards display real, attributed images", () => {
  const modernStart = landing.indexOf('<article class="era-card era-modern"');
  const modernCards = landing.slice(modernStart, landing.indexOf("</section>", modernStart));
  const imageSources = [
    "fraunhofer2.jpg",
    "hubble-lrg3757-potw1151a-med.jpg",
    "hubble-space-telescope-hst.jpg",
    "NSIllustration-01_0.jpg"
  ];
  for (const source of imageSources) {
    assert.ok(modernCards.includes(source), "missing modern-era image " + source);
  }
  assert.equal((modernCards.match(/class="era-art era-image-art"/g) || []).length, 4);
  assert.equal((modernCards.match(/<figcaption>/g) || []).length, 4);
  assert.equal((modernCards.match(/loading="lazy"/g) || []).length, 4);
  assert.match(styles, /\.era-image-art img\{display:block;width:100%;height:100%;object-fit:cover/);
});

test("the first ancient-sky era has a complete independent exhibition and sequential navigation", () => {
  const firstRoom = new URL("../astronomy-history/eras/first-sky/index.html", import.meta.url);
  const nextRoom = new URL("../astronomy-history/eras/geocentric-order/index.html", import.meta.url);
  assert.equal(existsSync(firstRoom), true, "missing first era exhibition");
  assert.equal(existsSync(nextRoom), true, "the next-era navigation must not point to a missing page");
  const page = readFileSync(firstRoom, "utf8");
  for (const chapter of ["那时的夜空，比今天更近", "把天空写在泥板上", "星辰、尼罗河与时间", "把异常天象留在史册中", "古希腊的追问", "他们的宇宙有边界，但他们的努力没有"]) {
    assert.ok(page.includes(chapter), "missing first-era story section: " + chapter);
  }
  assert.match(page, /href="\.\.\/geocentric-order\/"[\s\S]*?探索下一时代/);
  assert.match(page, /href="\.\.\/\.\.\/#timeline"/);
  assert.doesNotMatch(page, /回到上一时代/);
  assert.match(page, /UNESCO Astronomy Heritage/);
  assert.match(page, /The Metropolitan Museum of Art/);
  assert.match(page, /Library of Congress/);
  const next = readFileSync(nextRoom, "utf8");
  assert.match(next, /回到上一时代/);
  assert.match(next, /回到历史长河/);
});


test("the second geocentric exhibition tells the full historical development and has three-way navigation", () => {
  const secondRoom = new URL("../astronomy-history/eras/geocentric-order/index.html", import.meta.url);
  const thirdRoom = new URL("../astronomy-history/eras/heliocentric-revolution/index.html", import.meta.url);
  assert.equal(existsSync(secondRoom), true, "missing second era exhibition");
  assert.equal(existsSync(thirdRoom), true, "the next-era navigation must not point to a missing page");
  const page = readFileSync(secondRoom, "utf8");
  for (const chapter of ["如果每天都是天空在转", "从球形天穹", "行星为什么有时会“倒着走”", "《天文学大成》", "托勒密之后，天文学并没有停止", "一个成功模型的边界"]) {
    assert.ok(page.includes(chapter), "missing second-era story section: " + chapter);
  }
  assert.match(page, /href="\.\.\/first-sky\/"[\s\S]*?回到上一时代/);
  assert.match(page, /href="\.\.\/heliocentric-revolution\/"[\s\S]*?探索下一时代/);
  assert.match(page, /href="\.\.\/\.\.\/#timeline"/);
  assert.match(page, /Islamic Astronomy/);
  assert.match(page, /Ptolemy’s Planetary Model/);
  assert.match(page, /geocentric-diagram/);
  const third = readFileSync(thirdRoom, "utf8");
  assert.match(third, /回到上一时代/);
  assert.match(third, /回到历史长河/);
  assert.match(landing, /href="\.\/eras\/geocentric-order\/" class="era-link"/);
  assert.match(landing, /href="\.\/eras\/heliocentric-revolution\/" class="era-link"/);
});


test("all ten era rooms follow the sequential previous/next/return navigation rule", () => {
  const rooms = [
    ["first-sky", "next"],
    ["geocentric-order", "middle"],
    ["heliocentric-revolution", "middle"],
    ["galileo-telescope", "middle"],
    ["kepler-orbits", "middle"],
    ["newton-gravity", "middle"],
    ["stellar-astrophysics", "middle"],
    ["relativity-expanding-universe", "middle"],
    ["space-age-black-holes", "middle"],
    ["multimessenger-astronomy", "last"]
  ];
  for (const [slug, position] of rooms) {
    const file = new URL("../astronomy-history/eras/" + slug + "/index.html", import.meta.url);
    assert.equal(existsSync(file), true, "missing era room: " + slug);
    const page = readFileSync(file, "utf8");
    assert.match(page, /class="era-nav-return"[^>]*href="\.\.\/\.\.\/#timeline"/, "missing history return: " + slug);
    if (position === "next") {
      assert.doesNotMatch(page, /class="era-nav-link era-nav-previous"/, "first room must not have a previous-era link");
      assert.match(page, /class="era-nav-link era-nav-next"/, "first room needs next-era navigation");
    } else if (position === "middle") {
      assert.match(page, /class="era-nav-link era-nav-previous"/, "middle room needs previous-era navigation: " + slug);
      assert.match(page, /class="era-nav-link era-nav-next"/, "middle room needs next-era navigation: " + slug);
    } else {
      assert.match(page, /class="era-nav-link era-nav-previous"/, "last room needs previous-era navigation");
      assert.doesNotMatch(page, /class="era-nav-link era-nav-next"/, "last room must not have a next-era link");
    }
  }
  for (const slug of ["heliocentric-revolution", "galileo-telescope", "kepler-orbits", "newton-gravity"]) {
    assert.ok(landing.includes('href="./eras/' + slug + '/" class="era-link"'), "missing timeline destination: " + slug);
  }
});


test("completed history timeline does not display obsolete in-progress messaging", () => {
  assert.doesNotMatch(landing, /THE EXHIBITIONS ARE BEING REWRITTEN/);
  assert.doesNotMatch(landing, /这些展厅正在重新编写/);
  assert.equal((landing.match(/class="era-card /g) || []).length, 10);
  assert.equal((landing.match(/class="era-link"/g) || []).length, 10);
});

test("the first two historical exhibitions include contextual archival images with attribution", () => {
  const first = readFileSync(new URL("../astronomy-history/eras/first-sky/index.html", import.meta.url), "utf8");
  const second = readFileSync(new URL("../astronomy-history/eras/geocentric-order/index.html", import.meta.url), "utf8");
  for (const [page, assets] of [
    [first, ["British_Museum%2C_Babylon_Astronomical_Diary", "RPM_%C3%84gypten_159", "Dunhuang_star_map.jpg", "Antikythera-mekanismen.JPG"]],
    [second, ["Tusi_couple.jpg", "MHS_44141_Astrolabe.jpg", "Maragheh_observatory.JPG"]]
  ]) {
    for (const asset of assets) assert.ok(page.includes(asset), "missing historical image: " + asset);
    assert.ok((page.match(/class="history-evidence-figure"/g) || []).length >= assets.length);
    assert.ok((page.match(/查看原始图像与授权信息/g) || []).length >= assets.length);
    assert.ok((page.match(/loading="lazy" decoding="async"/g) || []).length >= assets.length);
  }
  assert.match(styles, /\.history-evidence-figure img/);
  assert.match(styles, /@media\(max-width:700px\)[\s\S]*?\.history-evidence-figure/);
});


test("Ptolemy has a complete standalone biography and correct first-person navigation", () => {
  const file = new URL("../astronomy-history/people/ptolemy/index.html", import.meta.url);
  const next = new URL("../astronomy-history/people/copernicus/index.html", import.meta.url);
  assert.equal(existsSync(file), true);
  assert.equal(existsSync(next), true, "the next explorer destination must exist");
  const page = readFileSync(file, "utf8");
  for (const chapter of [
    "一个留下著作，却很少留下私生活的人",
    "天空并不总按最简单的方式运行",
    "《天文学大成》：把天空写成数学",
    "他研究的，不止是行星",
    "托勒密之后，知识继续旅行",
    "一个成功的模型，也可能不是宇宙的真实结构"
  ]) assert.ok(page.includes(chapter), "missing Ptolemy chapter: " + chapter);
  assert.match(page, /href="\.\.\/copernicus\/"[\s\S]*?认识下一位星空探索者/);
  assert.match(page, /href="\.\.\/\.\.\/"[\s\S]*?回到天文学历史首页/);
  assert.doesNotMatch(page, /认识上一位星空探索者/);
  assert.match(page, /非托勒密生前画像/);
  assert.match(page, /美国国会图书馆/);
  assert.match(page, /图西等学者/);
  assert.match(styles, /\.person-story-navigation/);
  assert.match(styles, /\.ptolemy-concept-grid/);
});


test("Ptolemy's next-person and history-home navigation use exhibition-style cards", () => {
  const page = readFileSync(new URL("../astronomy-history/people/ptolemy/index.html", import.meta.url), "utf8");
  assert.match(page, /<nav class="person-story-navigation era-chapter-navigation"/);
  assert.match(page, /class="era-nav-link era-nav-next" href="\.\.\/copernicus\//);
  assert.match(page, /class="era-nav-link person-story-home-card" href="\.\.\/\.\.\/"[\s\S]*?回到天文学历史首页/);
  assert.equal((page.match(/class="era-nav-link/g) || []).length, 2, "first person should have exactly two navigation cards");
  assert.doesNotMatch(page, /认识上一位星空探索者/);
  assert.match(styles, /\.person-story-navigation\{[\s\S]*?grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(styles, /\.person-story-navigation \.era-nav-link/);
});
