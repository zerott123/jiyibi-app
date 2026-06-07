import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialState,
  addRecord,
  updateRecord,
  deleteRecord,
  getMonthSummary,
  searchRecords,
  exportBackup,
  getTrendScale,
} from "../src/dataService.js";

test("creates default income and expense categories", () => {
  const state = createInitialState();

  assert.ok(state.categories.some((category) => category.type === "expense" && category.name === "吃喝"));
  assert.ok(state.categories.some((category) => category.type === "expense" && category.name === "家庭"));
  assert.ok(state.categories.some((category) => category.type === "expense" && category.name === "人情"));
  assert.ok(state.categories.some((category) => category.type === "income" && category.name === "工资"));
  assert.ok(state.categories.some((category) => category.type === "income" && category.name === "经营"));
  assert.ok(state.categories.some((category) => category.type === "income" && category.name === "礼金"));
  const food = state.categories.find((category) => category.type === "expense" && category.name === "吃喝");
  const income = state.categories.find((category) => category.type === "income" && category.name === "工资");
  assert.ok(state.categories.some((category) => category.parentId === food.id && category.name === "咖啡茶饮"));
  assert.ok(state.categories.some((category) => category.parentId === income.id && category.name === "补贴"));
});

test("rejects records without a positive amount or selected category", () => {
  const state = createInitialState();

  assert.throws(() => addRecord(state, { type: "expense", amount: 0 }), /金额必须大于0/);
  assert.throws(() => addRecord(state, { type: "expense", amount: 12 }), /请选择分类/);
});

test("adds a valid expense record and calculates monthly summary", () => {
  const state = createInitialState();
  const mainCategory = state.categories.find((category) => category.type === "expense" && category.name === "吃喝");
  const subCategory = state.categories.find((category) => category.parentId === mainCategory.id && category.name === "午餐");

  const updated = addRecord(state, {
    type: "expense",
    mainCategoryId: mainCategory.id,
    subCategoryId: subCategory.id,
    amount: 38,
    remark: "工作餐",
    recordTime: "2026-06-20T12:30:00.000Z",
  });

  const summary = getMonthSummary(updated, 2026, 6);

  assert.equal(updated.records.length, 1);
  assert.equal(summary.income, 0);
  assert.equal(summary.expense, 38);
  assert.equal(summary.balance, -38);
});

test("updates and deletes an existing record", () => {
  const state = createInitialState();
  const mainCategory = state.categories.find((category) => category.type === "expense" && category.name === "吃喝");
  const subCategory = state.categories.find((category) => category.parentId === mainCategory.id && category.name === "午餐");

  const added = addRecord(state, {
    type: "expense",
    mainCategoryId: mainCategory.id,
    subCategoryId: subCategory.id,
    amount: 38,
    remark: "午餐",
    recordTime: "2026-06-06T12:30:00.000Z",
  });
  const edited = updateRecord(added, added.records[0].id, {
    type: "expense",
    mainCategoryId: mainCategory.id,
    subCategoryId: subCategory.id,
    amount: 42.5,
    remark: "加了饮料",
    recordTime: "2026-06-06T13:00:00.000Z",
  });
  const afterEditSummary = getMonthSummary(edited, 2026, 6);
  const deleted = deleteRecord(edited, edited.records[0].id);
  const afterDeleteSummary = getMonthSummary(deleted, 2026, 6);

  assert.equal(edited.records[0].amount, 42.5);
  assert.equal(edited.records[0].remark, "加了饮料");
  assert.equal(afterEditSummary.expense, 42.5);
  assert.equal(deleted.records.length, 0);
  assert.equal(afterDeleteSummary.expense, 0);
});

test("searches records by category and remark", () => {
  const state = createInitialState();
  const mainCategory = state.categories.find((category) => category.type === "expense" && category.name === "吃喝");
  const subCategory = state.categories.find((category) => category.parentId === mainCategory.id && category.name === "咖啡茶饮");
  const updated = addRecord(state, {
    type: "expense",
    mainCategoryId: mainCategory.id,
    subCategoryId: subCategory.id,
    amount: 25,
    remark: "客户会议",
    recordTime: "2026-06-21T09:00:00.000Z",
  });

  assert.equal(searchRecords(updated, "咖啡").length, 1);
  assert.equal(searchRecords(updated, "会议").length, 1);
  assert.equal(searchRecords(updated, "机票").length, 0);
});

test("exports JSON backup with required fields", () => {
  const state = createInitialState();
  const backup = exportBackup(state, "2026-06-20T12:00:00.000Z");

  assert.equal(backup.app, "记一笔");
  assert.equal(backup.version, "1.0.0");
  assert.equal(backup.export_time, "2026-06-20T12:00:00.000Z");
  assert.ok(Array.isArray(backup.categories));
  assert.ok(Array.isArray(backup.records));
  assert.equal(typeof backup.settings, "object");
});

test("compresses chart scale when amount range is over 100x", () => {
  const scale = getTrendScale([15, 20000]);

  assert.equal(scale.compressed, true);
  assert.ok(scale.scale(20000) / scale.scale(15) < 100);
});
