import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("detail page does not include unsupported all-account filter", () => {
  assert.equal(source.includes("全部账户"), false);
});

test("detail month filter opens a real year-month picker", () => {
  assert.ok(source.includes("showDetailMonthPicker"));
  assert.ok(source.includes("renderDetailMonthPicker"));
  assert.ok(source.includes("data-detail-wheel"));
  assert.ok(source.includes("data-confirm-detail-month"));
  assert.ok(source.includes("getCenteredWheelOptions(tempDetailPickerMonth"));
  assert.ok(source.includes("renderWheelOption"));
  assert.equal(source.includes("data-pick-month"), false);
});

test("detail search is opened from the top-right icon", () => {
  assert.ok(source.includes("showDetailSearch"));
  assert.ok(source.includes("data-open-detail-search"));
  assert.ok(source.includes("data-close-detail-search"));
  assert.ok(source.includes("detail-searchbar"));
  assert.ok(source.includes("showDetailSearch ? \"is-open\" : \"is-hidden\""));
  assert.ok(source.includes("type=\"search\""));
  assert.ok(source.includes("enterkeyhint=\"search\""));
  assert.ok(source.includes("focusDetailSearchInput"));
  assert.ok(source.includes("openDetailSearchInput"));
  assert.ok(source.includes("preventScroll"));
  assert.equal(source.includes("<input class=\"search\" data-search"), false);
});

test("detail date groups include weekday text", () => {
  assert.ok(source.includes("weekdayName"));
  assert.ok(source.includes("星期"));
});

test("detail date groups show daily income and expense summaries", () => {
  assert.ok(source.includes("dailyIncome"));
  assert.ok(source.includes("dailyExpense"));
  assert.ok(source.includes("date-summary"));
  assert.ok(source.includes("收入"));
  assert.ok(source.includes("支出"));
});

test("detail monthly summary is an emphasized two-column card", () => {
  assert.ok(source.includes("detail-summary-card"));
  assert.ok(source.includes("detail-summary-item expense"));
  assert.ok(source.includes("detail-summary-item income"));
  assert.ok(source.includes("<small>支出</small>"));
  assert.ok(source.includes("<small>收入</small>"));
  assert.equal(source.includes("renderDetailSummary(summary) {\n  return `\n    <div class=\"card pad metrics-strip\">"), false);
  assert.ok(styles.includes(".detail-summary-card"));
  assert.ok(styles.includes("min-height: 66px"));
  assert.ok(styles.includes(".detail-summary-item.expense strong"));
  assert.ok(styles.includes(".detail-summary-item.income strong"));
});

test("detail page keeps sparse real records in a compact bill flow", () => {
  assert.ok(source.includes("visibleRecords.length === 0 ? \"sparse\" : \"\""));
  assert.equal(source.includes("visibleRecords.length <= 1 ? \"sparse\" : \"\""), false);
  assert.ok(styles.includes(".detail-screen {"));
  assert.ok(styles.includes("--detail-flow-gap: 10px"));
  assert.ok(styles.includes(".detail-screen .detail-summary-card"));
  assert.ok(styles.includes("min-height: 58px"));
});

test("detail empty month uses a dedicated compact empty state", () => {
  assert.ok(source.includes("renderDetailEmptySummary"));
  assert.ok(source.includes("renderDetailEmptyState"));
  assert.ok(source.includes("detail-summary-card empty"));
  assert.ok(source.includes("detail-empty-state"));
  assert.ok(source.includes("记录第一笔后"));
  assert.ok(source.includes("empty-ledger-preview"));
  assert.ok(source.includes("data-tab=\"add\""));
});

test("detail amounts trim trailing zero decimals", () => {
  assert.ok(source.includes("formatSmartMoney"));
  assert.ok(source.includes("minimumFractionDigits: 0"));
  assert.ok(source.includes("maximumFractionDigits: 2"));
  assert.equal(source.includes("minimumFractionDigits: 2"), false);
});

test("production startup does not include demo ledger records", () => {
  assert.equal(source.includes("safeSeedDay"), false);
  assert.equal(source.includes("seedState"), false);
  assert.equal(source.includes("六月工资"), false);
  assert.equal(source.includes("家用补货"), false);
});

test("record icons are derived from category instead of one generic icon", () => {
  assert.ok(source.includes("categoryIcon"));
  assert.ok(source.includes("吃喝"));
  assert.ok(source.includes("购物"));
  assert.ok(source.includes("出行"));
});

test("detail records support tap detail and long press actions", () => {
  assert.ok(source.includes("selectedDetailRecordId"));
  assert.ok(source.includes("activeRecordMenuId"));
  assert.ok(source.includes("data-record-id"));
  assert.ok(source.includes("data-view-record"));
  assert.ok(source.includes("data-edit-record"));
  assert.ok(source.includes("data-delete-record"));
  assert.ok(source.includes("contextmenu"));
  assert.ok(source.includes("touchstart"));
});

test("record actions include edit save and delete confirmation", () => {
  assert.ok(source.includes("editRecordId"));
  assert.ok(source.includes("confirmDeleteRecordId"));
  assert.ok(source.includes("renderRecordDetailSheet"));
  assert.ok(source.includes("renderDeleteConfirm"));
  assert.ok(source.includes("updateRecord"));
  assert.ok(source.includes("deleteRecord"));
  assert.ok(source.includes("编辑记录"));
});

test("record detail sheet includes a delete action", () => {
  assert.ok(source.includes("record-detail-actions"));
  assert.ok(source.includes("data-detail-delete-record"));
  assert.ok(source.includes("confirmDeleteRecordId = Number(button.dataset.detailDeleteRecord)"));
});
