import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("initializes selected date before loading persisted state", () => {
  const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

  assert.ok(source.indexOf("let selectedDate = new Date();") < source.indexOf("let state = loadState();"));
});

test("starts new installs with a clean ledger instead of demo records", () => {
  const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

  assert.ok(source.includes("if (!saved) return normalizeState(createInitialState())"));
  assert.equal(source.includes("seedState"), false);
  assert.equal(source.includes("六月工资"), false);
  assert.equal(source.includes("通勤出行"), false);
});

test("normalizes damaged local storage data before rendering", () => {
  const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

  assert.ok(source.includes("records: Array.isArray(nextState.records) ? nextState.records : []"));
  assert.ok(source.includes("categories: Array.isArray(nextState.categories) ? nextState.categories : defaults.categories"));
});

test("upgrades old default category storage to the refined category set", () => {
  const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

  assert.ok(source.includes("hasCurrentDefaultCategories"));
  assert.ok(source.includes('category.name === "家庭"'));
  assert.ok(source.includes('category.name === "经营"'));
});
