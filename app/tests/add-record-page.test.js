import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("add record page has a real date picker and no payment method", () => {
  assert.ok(source.includes("showAddDatePicker"));
  assert.ok(source.includes("renderAddDatePicker"));
  assert.ok(source.includes("data-open-add-date"));
  assert.ok(source.includes("data-confirm-add-date"));
  assert.ok(source.includes('data-add-date-wheel="day"'));
  assert.ok(source.includes("add-date-labels"));
  assert.ok(source.includes("getCenteredWheelOptions(tempAddPickerMonth"));
  assert.ok(source.includes("getCenteredWheelOptions(tempAddPickerDay"));
  assert.ok(source.includes("renderWheelOption"));
  assert.equal(source.includes("现金"), false);
});

test("add record page separates main categories from sub categories", () => {
  assert.ok(source.includes("add-main-category-grid"));
  assert.ok(source.includes("add-sub-category-grid"));
  assert.ok(source.includes("category-card"));
  assert.ok(source.includes("sub-category-chip"));
  assert.ok(source.includes("categoryIcon"));
});

test("add record page offers frequent and recent quick records", () => {
  assert.ok(source.includes("renderQuickRecordSuggestions"));
  assert.ok(source.includes("getQuickRecordSuggestions"));
  assert.ok(source.includes("data-quick-record"));
  assert.ok(source.includes("applyQuickRecord"));
  assert.ok(source.includes("常用记录"));
  assert.ok(source.includes("getQuickRecordSuggestions(limit = 3)"));
  assert.ok(source.includes("record.type === addForm.type"));
  assert.ok(styles.includes(".quick-record-panel"));
  assert.ok(styles.includes(".quick-record-chip"));
});

test("add record page emphasizes amount and type switching", () => {
  assert.ok(source.includes("record-type-switch"));
  assert.ok(source.includes("amount-card"));
  assert.ok(source.includes("amount-display"));
  assert.ok(source.includes("amount-currency"));
  assert.ok(styles.includes(".amount-currency"));
  assert.ok(source.includes("支出"));
  assert.ok(source.includes("收入"));
});

test("add record page uses distinct icons for income categories", () => {
  assert.ok(source.includes('"工资": "briefcase"'));
  assert.ok(source.includes('"奖金": "award"'));
  assert.ok(source.includes('"经营": "briefcase"'));
  assert.ok(source.includes('"副业": "layers"'));
  assert.ok(source.includes('"投资": "trend-up"'));
  assert.ok(source.includes('"礼金": "gift"'));
  assert.ok(source.includes("briefcase:"));
  assert.ok(source.includes("award:"));
  assert.ok(source.includes('"trend-up":'));
});

test("add record layout is compact enough for mobile keypad", () => {
  assert.ok(styles.includes(".sheet-screen.compact-add"));
  assert.ok(styles.includes(".add-date-labels"));
  assert.ok(styles.includes(".picker-wheel.add-date-wheel"));
  assert.ok(styles.includes("grid-template-columns: repeat(3, minmax(0, 1fr))"));
  assert.ok(styles.includes("grid-template-columns: 1fr 54px"));
  assert.ok(styles.includes("--keypad-rows: 4"));
  assert.ok(styles.includes("height: calc(var(--keypad-button-height) * var(--keypad-rows) + var(--keypad-gap) * (var(--keypad-rows) - 1))"));
});
