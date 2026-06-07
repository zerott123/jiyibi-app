import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("statistics center time label opens mode-specific picker", () => {
  assert.ok(source.includes("showStatsTimePicker"));
  assert.ok(source.includes("data-open-stats-time"));
  assert.ok(source.includes("renderStatsTimePicker"));
  assert.ok(source.includes("data-stats-wheel"));
  assert.ok(source.includes("bindStatsWheel"));
});

test("statistics custom mode uses date range selector", () => {
  assert.ok(source.includes("statsCustomStart"));
  assert.ok(source.includes("statsCustomEnd"));
  assert.ok(source.includes("data-stats-custom-start"));
  assert.ok(source.includes("data-stats-custom-end"));
  assert.ok(source.includes("getStatsRecords"));
});

test("statistics page renders only required trend as expense line chart", () => {
  assert.ok(source.includes("renderExpenseLineChart"));
  assert.ok(source.includes("stats-line-chart"));
  assert.ok(source.includes("smoothLinePath"));
  assert.ok(source.includes("areaLinePath"));
  assert.ok(source.includes("class=\"expense-area\""));
  assert.ok(source.includes("<path d=\"${areaPath}\""));
  assert.ok(source.includes("renderLinePoint"));
  assert.ok(source.includes("line-tooltip"));
  assert.ok(source.includes("line-tooltip-card"));
  assert.ok(source.includes("line-tooltip-title"));
  assert.ok(source.includes("line-tooltip-amount"));
  assert.ok(source.includes("line-hit-area"));
  assert.ok(source.includes("tabindex=\"0\""));
  assert.ok(styles.includes(".line-point:hover .line-tooltip"));
  assert.ok(styles.includes(".line-point:focus .line-tooltip"));
  assert.ok(styles.includes(".line-tooltip-card"));
  assert.equal(source.includes("${renderTrend(getDailyTrend(records, year, month), \"expense\")}"), false);
  assert.equal(source.includes("收入趋势"), false);
  assert.equal(source.includes("结余趋势"), false);
});

test("statistics page shows expense and income donut breakdowns", () => {
  assert.ok(source.includes("renderStatsDonutBreakdown(expenseBreakdown"));
  assert.ok(source.includes("renderStatsDonutBreakdown(incomeBreakdown"));
  assert.ok(source.includes("stats-donut"));
  assert.ok(styles.includes(".stats-donut"));
});

test("statistics page shows frequency and large amount top five by subcategory", () => {
  assert.ok(source.includes("getTopSubCategories(records, \"frequency\")"));
  assert.ok(source.includes("getTopExpenseRecords(records)"));
  assert.ok(source.includes("records.filter((record) => record.type === \"expense\")"));
  assert.ok(source.includes("item.count"));
  assert.ok(source.includes("displayAmount(item.amount)"));
  assert.ok(source.includes("高频项目 TOP5"));
  assert.ok(source.includes("单次大额项目 TOP5"));
  assert.ok(source.includes("次"));
  assert.ok(source.includes("rank-row top-rank"));
  assert.ok(source.includes("rank-count"));
  assert.ok(source.includes("rank-amount"));
  assert.equal(source.includes("次 ·"), false);
  assert.ok(styles.includes(".rank-row.top-rank"));
  assert.ok(styles.includes(".rank.first"));
  assert.ok(styles.includes(".rank.second"));
  assert.ok(styles.includes(".rank.third"));
  assert.ok(styles.includes("grid-template-columns: 28px minmax(0, 1fr) 54px minmax(72px, auto)"));
});

test("statistics page uses a compact layout when data is sparse", () => {
  assert.ok(source.includes("const isSparseStats"));
  assert.ok(source.includes("stats-screen ${isSparseStats ? \"sparse\" : \"\"}"));
  assert.ok(source.includes("stats-empty-grid"));
  assert.ok(styles.includes(".stats-screen.sparse"));
  assert.ok(styles.includes(".stats-empty-grid"));
});

test("statistics mode tabs avoid the awkward full-width divider line", () => {
  assert.ok(source.includes("stats-mode-tabs"));
  assert.ok(styles.includes(".stats-mode-tabs"));
  assert.ok(styles.includes(".stats-mode-tabs::after"));
  assert.ok(styles.includes("content: none"));
  assert.ok(styles.includes("border-bottom: 0"));
});

test("statistics picker keeps selected edge values centered", () => {
  assert.ok(source.includes("getCenteredWheelOptions"));
  assert.ok(source.includes("wheel-spacer"));
  assert.ok(source.includes("renderStatsWheelOption"));
  assert.ok(styles.includes(".picker-wheel.year-confirm-picker"));
  assert.ok(styles.includes("justify-self: center"));
  assert.ok(styles.includes("grid-template-columns: minmax(0, 180px)"));
});
