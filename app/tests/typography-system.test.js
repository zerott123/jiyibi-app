import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("app defines a shared mobile typography scale", () => {
  assert.ok(styles.includes("--type-page: 20px"));
  assert.ok(styles.includes("--type-section: 15px"));
  assert.ok(styles.includes("--type-body: 14px"));
  assert.ok(styles.includes("--type-meta: 12px"));
  assert.ok(styles.includes("--weight-title: 720"));
  assert.ok(styles.includes("--weight-strong: 650"));
});

test("primary pages use consistent title and section hierarchy", () => {
  assert.ok(styles.includes(".page-title,"));
  assert.ok(styles.includes(".profile-header h1,"));
  assert.ok(styles.includes(".lock-card h1"));
  assert.ok(styles.includes("font-size: var(--type-page)"));
  assert.ok(styles.includes(".section-title,"));
  assert.ok(styles.includes(".picker-actionbar strong"));
  assert.ok(styles.includes("font-size: var(--type-section)"));
});

test("rows, secondary pages, and sheets share readable body and meta styles", () => {
  assert.ok(styles.includes(".profile-setting-row strong,"));
  assert.ok(styles.includes(".managed-sub-row span,"));
  assert.ok(styles.includes(".detail-row strong"));
  assert.ok(styles.includes("font-size: var(--type-body)"));
  assert.ok(styles.includes(".profile-setting-row em,"));
  assert.ok(styles.includes(".password-status p,"));
  assert.ok(styles.includes(".about-copy p"));
  assert.ok(styles.includes("font-size: var(--type-meta)"));
});

test("controls keep mobile legibility without decorative letter spacing", () => {
  assert.ok(styles.includes("letter-spacing: 0"));
  assert.ok(styles.includes(".keypad button,"));
  assert.ok(styles.includes(".pin-pad button,"));
  assert.ok(styles.includes(".choice-row button,"));
  assert.ok(styles.includes("font-weight: var(--weight-strong)"));
});

test("interactive controls keep comfortable mobile touch targets", () => {
  assert.ok(styles.includes("--touch-target: 44px"));
  assert.ok(styles.includes("--touch-list: 70px"));
  assert.ok(styles.includes("width: var(--touch-target)"));
  assert.ok(styles.includes("height: var(--touch-target)"));
  assert.ok(styles.includes("min-height: var(--touch-target)"));
  assert.ok(styles.includes("min-height: var(--touch-list)"));
  assert.ok(styles.includes(".segmented button"));
  assert.ok(styles.includes(".picker-tabs button"));
  assert.ok(styles.includes(".month-picker-years button,"));
});
