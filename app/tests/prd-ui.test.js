import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

test("does not render fake phone status bar content", () => {
  assert.equal(source.includes("statusBar()"), false);
  assert.equal(source.includes("9:41"), false);
});

test("home header uses range selector and calendar carries selected year month", () => {
  assert.ok(source.includes("homeRangeLabel()"));
  assert.ok(source.includes("${year}年"));
  assert.ok(source.includes("${item}月"));
});

test("home trend chart uses income and expense daily values", () => {
  assert.ok(source.includes("homeTrendMode()"));
  assert.ok(source.includes("item.income"));
  assert.ok(source.includes("item.expense"));
});

test("uses a shared svg icon system instead of text placeholders", () => {
  assert.ok(source.includes("function icon(name)"));
  assert.ok(source.includes("ui-icon"));
  assert.ok(source.includes('["home", "home", "首页"]'));
  assert.ok(source.includes('profileSettingRow("类目管理"'));
});
