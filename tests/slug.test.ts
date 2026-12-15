import test from "node:test";
import assert from "node:assert/strict";

import { fold } from "../src/translit.ts";
import { SlugPool, slugify, withSuffix } from "../src/slug.ts";
import { parseArgs } from "../src/cli.ts";

test("folds latin diacritics", () => {
  assert.equal(slugify("Caf\u00e9 R\u00e9sum\u00e9"), "cafe-resume");
});

test("folds letters that do not decompose", () => {
  assert.equal(fold("Stra\u00dfe"), "Strasse");
  assert.equal(slugify("Stra\u00dfe \u00d8re"), "strasse-ore");
});

test("expands symbols into words", () => {
  assert.equal(slugify("Rust & Go"), "rust-and-go");
});

test("drops punctuation and collapses runs", () => {
  assert.equal(slugify("  Hello,   World!! "), "hello-world");
});

test("cuts on a word boundary", () => {
  const slug = slugify("Hello World From The Slug Maker", { maxLength: 20 });
  assert.equal(slug, "hello-world-from-the");
  assert.ok(slug.length <= 20);
});

test("hard cuts a single long word", () => {
  assert.equal(slugify("Supercalifragilistic", { maxLength: 8 }), "supercal");
});

test("honours a custom separator", () => {
  assert.equal(slugify("Hello World", { separator: "_" }), "hello_world");
});

test("keeps case when asked", () => {
  assert.equal(slugify("Hello World", { lowercase: false }), "Hello-World");
});

test("returns empty string for empty input", () => {
  assert.equal(slugify("   !!!  "), "");
});

test("rejects out of range options", () => {
  assert.throws(() => slugify("Hello", { maxLength: 4 }), RangeError);
  assert.throws(() => slugify("Hello", { separator: "/" }), RangeError);
});

test("adds collision suffixes inside the pool", () => {
  const pool = new SlugPool();
  assert.equal(pool.take("Hello World"), "hello-world");
  assert.equal(pool.take("Hello World"), "hello-world-2");
  assert.equal(pool.take("hello   world"), "hello-world-3");
  assert.equal(pool.size, 3);
  assert.ok(pool.has("hello-world-3"));
});

test("suffixes respect the length cap", () => {
  const slug = withSuffix("hello-world", 12, { maxLength: 14 });
  assert.ok(slug.length <= 14);
  assert.ok(slug.endsWith("-12"));
});

test("parses flags with and without equals", () => {
  const options = parseArgs(["Hello World", "--max=40", "--sep", "_", "--json"]);
  assert.deepEqual(options.titles, ["Hello World"]);
  assert.equal(options.maxLength, 40);
  assert.equal(options.separator, "_");
  assert.equal(options.json, true);
});

test("rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--nope"]), /unknown flag/);
});
