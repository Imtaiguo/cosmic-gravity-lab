import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/styles/portal.css", import.meta.url), "utf8");
const platformCss = readFileSync(new URL("../src/styles/platform-architecture.css", import.meta.url), "utf8");

test("portal presents the six platform sections in the agreed architecture", () => {
  const sectionIds = ["section-history","section-learning","section-universe","section-laboratories","section-playground","section-copilot"];
  const positions = sectionIds.map(id => html.indexOf(`id="${id}"`));
  assert.ok(positions.every(position => position >= 0), "all six platform sections must be present");
  assert.ok(positions.every((position, index) => index === 0 || position > positions[index - 1]), "sections must follow the agreed order");
  assert.match(html, /SIX SECTIONS · ONE UNIVERSE/);
  for (const href of ["astronomy-history/","universe/","laboratories/","learning/","playground/","copilot/"]) {
    assert.ok(html.includes(`href="${href}"`), `missing section destination: ${href}`);
  }
  assert.match(html, /PART I/);
  assert.match(html, /PART II/);
});

test("the six homepage section cards identify their destinations and current status", () => {
  const cards = [
    ["section-history", "astronomy-history/", "已开放"],
    ["section-learning", "learning/", "课程体系建设中"],
    ["section-universe", "universe/", "已开放"],
    ["section-laboratories", "laboratories/", "已开放"],
    ["section-playground", "playground/", "规划中"],
    ["section-copilot", "copilot/", "规划中"]
  ];
  for (const [id, href, status] of cards) {
    const idPosition = html.indexOf(`id="${id}"`);
    assert.ok(idPosition >= 0, `missing ${id}`);
    const start = html.lastIndexOf('<a ', idPosition);
    const card = html.slice(start, html.indexOf("</a>", start));
    assert.ok(card.includes(`href="${href}"`), `${id} has the wrong destination`);
    assert.ok(card.includes(status), `${id} has no current status`);
  }
});

test("history is represented as the first independent section of the six-section overview", () => {
  const history = html.indexOf('id="section-history"');
  const universe = html.indexOf('id="section-universe"');
  assert.ok(history >= 0 && universe > history);
  assert.match(html, /<h4>天文学历史博物馆<\/h4>/);
  assert.match(html, /沿着天文学发展的历史长河/);
  assert.match(platformCss, /\.platform-directory-card\s*\{/);
  assert.match(platformCss, /\.platform-directory-grid\s*\{/);
});

test("homepage hero has layered deep-space atmosphere without replacing its gravity illustration", () => {
  assert.match(css, /\.hero::before\s*\{/);
  assert.match(css, /\.hero::after\s*\{/);
  assert.match(css, /radial-gradient\(1\.2px 1\.2px at/);
  assert.match(css, /\.hero-gravity-art\s*\{/);
  assert.match(css, /prefers-reduced-motion/);
});


test("homepage hero uses a near-black starfield with distinct stellar highlights", () => {
  assert.match(css, /linear-gradient\(112deg,#050506 0%,#080809 48%,#060607 100%\)/);
  assert.match(css, /radial-gradient\(2\.4px 2\.4px at/);
  assert.match(css, /rgba\(255,250,239,\.98\)/);
  assert.match(css, /linear-gradient\(90deg,transparent .*rgba\(255,244,220,\.18\)/);
  assert.match(css, /prefers-reduced-motion/);
});


test("portal renders a full-viewport three-layer starfield with scroll parallax", () => {
  assert.match(html, /<canvas class="deep-space-canvas" aria-hidden="true">/);
  assert.match(html, /speed:\.018/);
  assert.match(html, /speed:\.052/);
  assert.match(html, /speed:\.105/);
  assert.match(html, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.deep-space-canvas\{position:fixed;inset:0/);
  assert.match(css, /\.portal::before\{content:"";position:fixed/);
  assert.match(css, /\.celestial-grid\{position:fixed;inset:0/);
});

test("hero gravity artwork spans the viewport above the six-section overview", () => {
  assert.match(html, /class="gravity-field" preserveAspectRatio="xMidYMid slice"/);
  assert.match(css, /\.hero-gravity-art\{position:absolute;z-index:1;top:-28px;left:50%;width:100vw/);
  assert.match(html, /id="platform-directory-title"/);
  assert.match(html, /id="section-history"/);
  assert.doesNotMatch(html, /history-orbit history-orbit-a/);
});

test("portal feature cards are translucent and no longer use opaque boxed panels", () => {
  assert.match(css, /\.history-path\{background:linear-gradient\(112deg,rgba\(13,15,17,\.48\)/);
  assert.match(css, /\.system-card,\.system-card\.featured\{background:linear-gradient\(155deg,rgba\(16,19,22,\.48\)/);
  assert.match(css, /border-top:1px solid rgba\(177,190,199,\.2\)/);
});


test("homepage hero keeps its title clear and gives the central star a more natural finish", () => {
  assert.doesNotMatch(html, /EXPLORE THE LAB/);
  assert.match(css, /\.hero-copy::before\s*\{/);
  assert.match(html, /transform="translate\(22 14\)"/);
  assert.match(html, /gravity-star-texture/);
  assert.match(html, /gravity-star-atmosphere/);
  assert.match(html, /count:Math\.round\(320\*density\)/);
  assert.match(html, /count:Math\.round\(150\*density\)/);
  assert.match(html, /count:Math\.round\(44\*density\)/);
});


test("homepage groups the six sections into two card-first parts with a cross-cutting copilot", () => {
  assert.match(html, /id="part-one"/);
  assert.match(html, /id="part-two"/);
  assert.match(html, /class="platform-part-grid platform-part-grid-two"/);
  assert.match(html, /class="platform-part-grid platform-part-grid-three"/);
  assert.match(html, /class="[^"]*\bplatform-copilot-grid\b[^"]*"/);
  assert.match(platformCss, /\.platform-part-grid-two/);
  assert.match(platformCss, /\.platform-part-grid-three/);
  assert.match(platformCss, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(platformCss, /border-radius:18px/);
  assert.match(platformCss, /min-height:250px/);
  assert.doesNotMatch(html, /platform-journey-stage|platform-journey-connector/);
});