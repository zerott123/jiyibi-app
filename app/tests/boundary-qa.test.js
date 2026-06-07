import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialState,
  addRecord,
  getCategoryBreakdown,
  getDailyTrend,
  getMonthSummary,
  getRecordsByMonth,
  searchRecords,
} from "../src/dataService.js";

function pickCategory(state, type, mainName, subName) {
  const mainCategory = state.categories.find((category) => category.type === type && category.name === mainName);
  const subCategory = state.categories.find((category) => category.parentId === mainCategory.id && category.name === subName);
  return { mainCategory, subCategory };
}

function addExpense(state, amount, day, remark = "") {
  const { mainCategory, subCategory } = pickCategory(state, "expense", "吃喝", "早餐");
  return addRecord(state, {
    type: "expense",
    mainCategoryId: mainCategory.id,
    subCategoryId: subCategory.id,
    amount,
    remark,
    recordTime: `2026-06-${String(day).padStart(2, "0")}T08:00:00.000Z`,
  });
}

test("large amounts stay rounded and summaries remain stable", () => {
  const state = addExpense(createInitialState(), 9999999.999, 6, "大额边界");
  const summary = getMonthSummary(state, 2026, 6);

  assert.equal(state.records[0].amount, 10000000);
  assert.equal(summary.expense, 10000000);
  assert.equal(summary.balance, -10000000);
});

test("long remarks are trimmed and still searchable", () => {
  const remark = `  ${"边界备注".repeat(12)}  `;
  const state = addExpense(createInitialState(), 88.88, 6, remark);

  assert.equal(state.records[0].remark.startsWith(" "), false);
  assert.equal(state.records[0].remark.endsWith(" "), false);
  assert.equal(searchRecords(state, "边界备注").length, 1);
});

test("many same-day records sort newest first without losing rows", () => {
  const base = createInitialState();
  const { mainCategory, subCategory } = pickCategory(base, "expense", "吃喝", "早餐");
  let state = base;

  for (let index = 0; index < 30; index += 1) {
    state = addRecord(state, {
      type: "expense",
      mainCategoryId: mainCategory.id,
      subCategoryId: subCategory.id,
      amount: index + 1,
      remark: `第${index + 1}条`,
      recordTime: `2026-06-06T${String(8 + Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}:00.000Z`,
    });
  }

  const records = getRecordsByMonth(state, 2026, 6);

  assert.equal(records.length, 30);
  assert.ok(new Date(records[0].recordTime) >= new Date(records[records.length - 1].recordTime));
  assert.equal(getMonthSummary(state, 2026, 6).expense, 465);
});

test("tiny nonzero category percentages never display as zero", () => {
  const base = createInitialState();
  const food = pickCategory(base, "expense", "吃喝", "早餐");
  const shopping = pickCategory(base, "expense", "购物", "数码家电");
  let state = addRecord(base, {
    type: "expense",
    mainCategoryId: food.mainCategory.id,
    subCategoryId: food.subCategory.id,
    amount: 100000,
    recordTime: "2026-06-06T08:00:00.000Z",
  });
  state = addRecord(state, {
    type: "expense",
    mainCategoryId: shopping.mainCategory.id,
    subCategoryId: shopping.subCategory.id,
    amount: 1,
    recordTime: "2026-06-06T09:00:00.000Z",
  });

  const breakdown = getCategoryBreakdown(state, state.records, "expense");
  const tiny = breakdown.find((item) => item.amount === 1);

  assert.equal(tiny.displayPercent, 0.1);
});

test("empty trend data returns a safe month-length series", () => {
  const trend = getDailyTrend([], 2026, 6);

  assert.equal(trend.length, 30);
  assert.deepEqual(trend[0], { day: 1, income: 0, expense: 0 });
  assert.deepEqual(trend[29], { day: 30, income: 0, expense: 0 });
});
