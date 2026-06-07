import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const dataSource = readFileSync(new URL("../src/dataService.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("home supports week month and year range selector", () => {
  assert.ok(source.includes("homeRange"));
  assert.ok(source.includes("本周"));
  assert.ok(source.includes("本月"));
  assert.ok(source.includes("本年"));
  assert.ok(source.includes("showHomeRangePicker"));
  assert.ok(source.includes("renderHomeRangePicker"));
  assert.ok(source.includes("data-open-home-range"));
  assert.ok(source.includes("data-confirm-home-range"));
});

test("home right calendar uses confirmable two-column month picker", () => {
  assert.ok(source.includes("showHomeCalendarPicker"));
  assert.ok(source.includes("renderHomeCalendarPicker"));
  assert.ok(source.includes("data-home-calendar"));
  assert.ok(source.includes("picker-sheet"));
  assert.ok(source.includes("选择月份"));
  assert.ok(source.includes("data-cancel-home-picker"));
  assert.ok(source.includes("data-confirm-home-picker"));
  assert.ok(source.includes("tempHomePickerYear"));
  assert.ok(source.includes("tempHomePickerMonth"));
  assert.ok(source.includes("picker-column"));
});

test("home month picker supports real wheel scrolling", () => {
  assert.ok(source.includes("data-home-wheel"));
  assert.ok(source.includes("bindHomeWheel"));
  assert.ok(source.includes("moveHomeWheelBy"));
  assert.ok(source.includes("touchstart"));
  assert.ok(source.includes("touchend"));
  assert.ok(source.includes("wheel"));
  assert.ok(source.includes("Math.sign"));
  assert.equal(source.includes("getPickerWindow(tempHomePickerYear"), false);
});

test("home picker overlay sits above bottom navigation", () => {
  assert.ok(styles.includes("z-index: 30"));
  assert.ok(styles.includes("z-index: 31"));
  assert.ok(styles.includes("touch-action: none"));
  assert.ok(source.includes("renderGlobalOverlays"));
  assert.ok(source.includes("${renderScreen()}${renderNav()}${renderGlobalOverlays()}"));
  assert.equal(source.includes("${showHomeCalendarPicker ? renderHomeCalendarPicker(year, month) : \"\"}"), false);
});

test("home month picker sheet keeps wheel compact without a large blank gap", () => {
  assert.ok(styles.includes("height: 156px"));
  assert.ok(styles.includes("margin: 14px auto 12px"));
  assert.ok(styles.includes("padding: 0"));
  assert.equal(styles.includes("height: 172px"), false);
  assert.equal(styles.includes("height: 132px"), false);
  assert.equal(styles.includes("margin: 18px auto 8px"), false);
  assert.equal(styles.includes("margin: 8px auto 6px"), false);
  assert.equal(styles.includes("padding: 64px 0"), false);
});

test("home month picker uses short per-column selection lines", () => {
  assert.ok(styles.includes(".picker-column::before"));
  assert.ok(styles.includes(".picker-column::after"));
  assert.ok(styles.includes("width: 96px"));
  assert.ok(styles.includes("height: 2px"));
  assert.ok(styles.includes("top: 52px"));
  assert.ok(styles.includes("top: 104px"));
  assert.equal(styles.includes(".picker-wheel::before"), false);
  assert.equal(styles.includes(".picker-wheel::after"), false);
});

test("home month picker uses mobile-friendly touch row size", () => {
  assert.ok(styles.includes("height: 52px"));
  assert.ok(styles.includes("line-height: 52px"));
  assert.ok(styles.includes("font-size: 24px"));
  assert.ok(styles.includes("font-size: 21px"));
});

test("home displays concrete selected range instead of generic current-period text", () => {
  assert.ok(source.includes("homeRangeTitle"));
  assert.equal(source.includes("${homeRangeLabel()}支出"), false);
});

test("home shows return-current action for non-current range", () => {
  assert.ok(source.includes("isViewingCurrentRange"));
  assert.ok(source.includes("isViewingCurrentMonth"));
  assert.ok(source.includes("returnCurrentLabel"));
  assert.ok(source.includes("data-return-current"));
});

test("home header range control avoids duplicate concrete year month text", () => {
  assert.ok(source.includes("renderHomeRangeControl"));
  assert.equal(source.includes("<div class=\"home-range-title\">${homeRangeTitle()}</div>"), false);
  assert.equal(source.includes("<div class=\"home-range-subtitle\">${homeRangeLabel()}</div>"), false);
});

test("home can hide and show amounts with an eye button", () => {
  assert.ok(source.includes("amountVisible"));
  assert.ok(source.includes("data-toggle-amount"));
  assert.ok(source.includes("eye"));
});

test("home trend chart uses dynamic y axis ticks without compression copy", () => {
  assert.ok(source.includes("getYAxisTicks"));
  assert.ok(source.includes("formatAxisTick"));
  assert.equal(source.includes("金额跨度超过100倍，已启用压缩显示"), false);
});

test("category donut is generated from all actual breakdown percentages", () => {
  assert.ok(source.includes("donutGradient"));
  assert.ok(source.includes("item.percent"));
  assert.equal(source.includes("items.slice(0, 5)"), false);
  assert.equal(source.includes("TOP4"), false);
  assert.equal(source.includes("conic-gradient(var(--gold) 0 30%"), false);
});

test("trend bars and y-axis ticks use the same dynamic chart domain", () => {
  assert.ok(source.includes("getChartDomain"));
  assert.ok(source.includes("domain.top"));
  assert.ok(source.includes("getYAxisTicks(domain.top)"));
});

test("trend grid lines are rendered from the same y-axis ticks", () => {
  assert.ok(source.includes("renderTrendGrid(ticks, domain)"));
  assert.ok(source.includes("axisPosition(tick, domain)"));
  assert.ok(source.includes("class=\"trend-grid-line\""));
  assert.ok(source.includes("class=\"y-axis-tick\""));
  assert.equal(styles.includes("33.333%"), false);
  assert.equal(styles.includes("66.666%"), false);
});

test("trend bar heights use the same linear y-axis domain as labels", () => {
  assert.ok(source.includes("(value / domain.top) * 100"));
  assert.equal(source.includes("scale.scale(value) / domain.scaledTop"), false);
  assert.equal(source.includes("scaledTop"), false);
});

test("home trend always renders income and expense double bars", () => {
  assert.ok(source.includes('homeTrendMode()'));
  assert.ok(source.includes('return "both"'));
  assert.ok(source.includes('trend-legend'));
  assert.ok(source.includes('bar income'));
  assert.ok(source.includes('bar expense'));
});

test("home trend axis labels show every week and year point", () => {
  assert.ok(source.includes('range === "year"'));
  assert.ok(source.includes('`${item.day}月`'));
  assert.ok(source.includes('range === "week"'));
  assert.ok(source.includes('"周一", "周二", "周三", "周四", "周五", "周六", "周日"'));
  assert.ok(styles.includes(".axis-labels.range-year"));
  assert.ok(styles.includes("transform: rotate(-32deg)"));
});

test("trend income and expense colors are visually distinct", () => {
  assert.ok(styles.includes("--income: #1f8a70"));
  assert.ok(styles.includes("--expense: #d4a13f"));
  assert.equal(styles.includes("background: rgba(53, 50, 45, 0.12);"), false);
});

test("home visual system is quieter and less decorative", () => {
  assert.ok(styles.includes("--surface-solid: #ffffff"));
  assert.ok(styles.includes("--card-radius: 16px"));
  assert.ok(styles.includes("--shadow: 0 8px 22px"));
  assert.ok(styles.includes("background: var(--surface-solid);"));
  assert.equal(styles.includes("background-image:"), false);
  assert.equal(styles.includes("linear-gradient(145deg"), false);
});

test("home dashboard modules have clearer visual hierarchy", () => {
  assert.ok(source.includes("trend-card"));
  assert.ok(source.includes("breakdown-card"));
  assert.ok(source.includes("hero-metric"));
  assert.ok(styles.includes(".trend-card"));
  assert.ok(styles.includes(".breakdown-card"));
  assert.ok(styles.includes(".hero-metric"));
  assert.ok(styles.includes("box-shadow: none;"));
});

test("category breakdown uses shared colors and subtle progress rhythm", () => {
  assert.ok(source.includes("breakdownColor(index)"));
  assert.ok(source.includes("--breakdown-color"));
  assert.ok(source.includes("--breakdown-percent"));
  assert.ok(styles.includes(".breakdown-track"));
  assert.ok(styles.includes("width: var(--breakdown-percent);"));
  assert.equal(styles.includes(".breakdown-row:nth-child(2) .dot"), false);
});

test("category breakdown never displays 0 percent for categories with money", () => {
  assert.ok(dataSource.includes("formatBreakdownPercent"));
  assert.ok(dataSource.includes("displayPercent"));
  assert.ok(dataSource.includes("rawPercent"));
  assert.ok(dataSource.includes("Math.max(0.1"));
  assert.ok(source.includes("formatPercent(item.displayPercent"));
  assert.equal(dataSource.includes("Math.round((amount / totalAmount) * 100)"), false);
});

test("home hero expense card has a brighter premium gold emphasis", () => {
  assert.ok(styles.includes("--gold: #d4a13f"));
  assert.ok(styles.includes("--gold-soft: #f7ead0"));
  assert.ok(styles.includes("background: #fffbf4"));
  assert.ok(styles.includes("box-shadow: 0 14px 34px rgba(114, 80, 26, 0.12)"));
  assert.ok(styles.includes("border-color: rgba(212, 161, 63, 0.24)"));
});
