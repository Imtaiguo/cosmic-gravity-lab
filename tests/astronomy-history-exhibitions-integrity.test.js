import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const rooms = [
  { slug: "first-sky", previous: null, next: "geocentric-order" },
  { slug: "geocentric-order", previous: "first-sky", next: "heliocentric-revolution" },
  { slug: "heliocentric-revolution", previous: "geocentric-order", next: "galileo-telescope" },
  { slug: "galileo-telescope", previous: "heliocentric-revolution", next: "kepler-orbits" },
  { slug: "kepler-orbits", previous: "galileo-telescope", next: "newton-gravity" },
  { slug: "newton-gravity", previous: "kepler-orbits", next: "stellar-astrophysics" },
  { slug: "stellar-astrophysics", previous: "newton-gravity", next: "relativity-expanding-universe" },
  { slug: "relativity-expanding-universe", previous: "stellar-astrophysics", next: "space-age-black-holes" },
  { slug: "space-age-black-holes", previous: "relativity-expanding-universe", next: "multimessenger-astronomy" },
  { slug: "multimessenger-astronomy", previous: "space-age-black-holes", next: null }
];

function readRoom(slug) {
  const file = resolve(root, "astronomy-history", "eras", slug, "index.html");
  assert.equal(existsSync(file), true, `missing exhibition page: ${slug}`);
  return { file, html: readFileSync(file, "utf8") };
}

function attributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g)].map((match) => [
      match[1].toLowerCase(),
      match[3]
    ])
  );
}

function localTarget(sourceFile, reference) {
  if (!reference || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(reference)) return null;
  const pathname = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
  if (!pathname) return null;

  const candidate = resolve(dirname(sourceFile), pathname);
  const relativePath = relative(root, candidate);
  assert.ok(
    !isAbsolute(relativePath) && relativePath !== ".." && !relativePath.startsWith(`..${sep}`),
    `local reference escapes the repository: ${reference} in ${relative(root, sourceFile)}`
  );

  return pathname.endsWith("/") ? resolve(candidate, "index.html") : candidate;
}

test("all ten exhibition pages resolve every local href and src", () => {
  for (const { slug } of rooms) {
    const { file, html } = readRoom(slug);
    const tags = [...html.matchAll(/<(?:a|img|link|script|source)\b[^>]*>/gi)];

    for (const match of tags) {
      const attrs = attributes(match[0]);
      for (const attribute of ["href", "src"]) {
        const target = localTarget(file, attrs[attribute]);
        if (target) {
          assert.equal(
            existsSync(target),
            true,
            `broken local ${attribute} "${attrs[attribute]}" in ${relative(root, file)}`
          );
        }
      }
    }
  }
});

test("every exhibition has a mobile viewport and accessible image alternatives", () => {
  for (const { slug } of rooms) {
    const { html } = readRoom(slug);
    assert.match(html, /<meta\s+name=["']viewport["']/i, `missing viewport: ${slug}`);

    for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
      const attrs = attributes(match[0]);
      assert.ok(
        Object.hasOwn(attrs, "alt"),
        `image is missing alt text in ${slug}: ${match[0]}`
      );
    }
  }
});

test("external links opened in a new tab declare safe relationship attributes", () => {
  for (const { slug } of rooms) {
    const { html } = readRoom(slug);
    for (const match of html.matchAll(/<a\b[^>]*>/gi)) {
      const attrs = attributes(match[0]);
      if (attrs.target?.toLowerCase() !== "_blank") continue;
      const rel = (attrs.rel ?? "").toLowerCase().split(/\s+/);
      assert.ok(
        rel.includes("noopener") || rel.includes("noreferrer"),
        `target=_blank link lacks noopener/noreferrer in ${slug}: ${match[0]}`
      );
    }
  }
});

test("previous and next navigation points to the exact neighboring exhibition", () => {
  for (const { slug, previous, next } of rooms) {
    const { html } = readRoom(slug);
    const anchors = [...html.matchAll(/<a\b[^>]*>/gi)].map((match) => attributes(match[0]));
    const previousLink = anchors.find((attrs) => attrs.class?.split(/\s+/).includes("era-nav-previous"));
    const nextLink = anchors.find((attrs) => attrs.class?.split(/\s+/).includes("era-nav-next"));
    const returnLink = anchors.find((attrs) => attrs.class?.split(/\s+/).includes("era-nav-return"));

    if (previous) {
      assert.equal(previousLink?.href, `../${previous}/`, `wrong previous-era destination: ${slug}`);
    } else {
      assert.equal(previousLink, undefined, "the first exhibition must not link to a previous era");
    }

    if (next) {
      assert.equal(nextLink?.href, `../${next}/`, `wrong next-era destination: ${slug}`);
    } else {
      assert.equal(nextLink, undefined, "the final exhibition must not link to a next era");
    }

    assert.equal(returnLink?.href, "../../#timeline", `wrong history return destination: ${slug}`);
  }
});
