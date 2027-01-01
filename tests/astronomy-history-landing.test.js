import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const landing = readFileSync(new URL("../astronomy-history/index.html", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles/astronomy-history.css", import.meta.url), "utf8");

test("history landing page presents six distinct chronological eras", () => {
  for (const title of ["仰望星空的文明", "地心宇宙的秩序", "哥白尼与日心说革命", "伽利略与望远镜", "开普勒与行星运动", "牛顿与万有引力"]) {
    assert.ok(landing.includes(title), `missing era: ${title}`);
  }
  assert.equal((landing.match(/class="era-card /g) || []).length, 6);
  assert.equal((landing.match(/class="era-link"/g) || []).length, 6);
  assert.equal((landing.match(/>探索这一时代 <span>/g) || []).length, 6);
});

test("people stories are a separate second part, not a duplicate exhibition grid", () => {
  assert.match(landing, /PART II · THE PEOPLE BEHIND THE STARS/);
  for (const person of ["托勒密", "哥白尼", "第谷·布拉赫", "伽利略", "开普勒", "牛顿"]) {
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

test("history timeline filters retain all required controls and accessible state", () => {
  for (const filter of ['data-filter="all"', 'data-filter="ancient"', 'data-filter="revolution"', 'data-filter="mechanics"']) {
    assert.ok(landing.includes(filter), `missing timeline filter: ${filter}`);
  }
  assert.match(landing, /id="filter-empty"/);
});


test("people gallery includes six historically sourced portraits with attribution", () => {
  assert.equal((landing.match(/class="person-portrait-card"/g) || []).length, 6);
  assert.equal((landing.match(/<img src="https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\//g) || []).length, 6);
  assert.equal((landing.match(/肖像来源 ↗/g) || []).length, 6);
  assert.match(landing, /非本人时代画像/);
  assert.match(styles, /\.people-portrait-grid/);
  assert.match(styles, /\.person-portrait-card:hover/);
});


test("each historical portrait has a distinct story entrance and a real destination page", () => {
  const people = ["ptolemy", "copernicus", "tycho-brahe", "galileo", "kepler", "newton"];
  assert.equal((landing.match(/class="person-story-link"/g) || []).length, 6);
  for (const slug of people) {
    const page = new URL("../astronomy-history/people/" + slug + "/index.html", import.meta.url);
    assert.equal(existsSync(page), true, "missing story doorway for " + slug);
    assert.ok(landing.includes('href="./people/' + slug + '/"'), "missing landing link for " + slug);
  }
  assert.match(styles, /\.person-story-link/);
  assert.match(styles, /\.person-room-cover/);
});


test("people story introduction sits above the portrait grid and all six story links are explicit", () => {
  const introIndex = landing.indexOf('class="book-intro"');
  const galleryIndex = landing.indexOf('class="people-book"');
  assert.ok(introIndex >= 0 && galleryIndex > introIndex, "story introduction must precede portrait gallery");
  assert.equal((landing.match(/走进他的故事 <span aria-hidden="true">↗<\/span>/g) || []).length, 6);
  assert.match(styles, /\.people-section \.book-intro\{[\s\S]*?margin:30px auto 24px/);
  assert.match(styles, /\.people-section \.person-portrait\{height:176px\}/);
  assert.match(styles, /\.people-section \.person-portrait-copy>a\.person-story-link/);
});
