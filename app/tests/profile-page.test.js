import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("profile page removes backup restore and annual bill entries", () => {
  assert.equal(source.includes("data-export"), false);
  assert.equal(source.includes("data-import"), false);
  assert.equal(source.includes("年度账单"), false);
});

test("profile page has crafted app header and author signature", () => {
  assert.ok(source.includes("profile-header"));
  assert.ok(source.includes("profile-cover"));
  assert.ok(source.includes("profile-signature"));
  assert.ok(source.includes("profile-mark"));
  assert.ok(source.includes("第七墨"));
  assert.ok(source.includes("本地专属个人账本"));
  assert.ok(source.includes("by 第七墨"));
  assert.equal(source.includes("第七墨出品"), false);
  assert.equal(source.includes("由第七墨设计与打磨"), false);
  assert.equal(source.includes("清爽私密的个人账本"), false);
  assert.equal(source.includes("本地优先的个人记账工具"), false);
  assert.ok(styles.includes(".profile-header"));
  assert.ok(styles.includes(".craft-signature"));
});

test("profile layout is compact and mobile settings-like", () => {
  assert.ok(styles.includes(".profile-screen"));
  assert.ok(styles.includes("align-content: start"));
  assert.ok(styles.includes("min-height: 72px"));
  assert.ok(styles.includes(".profile-menu"));
  assert.ok(styles.includes("min-height: var(--touch-list)"));
  assert.ok(styles.includes(".profile-setting-row .setting-icon"));
});

test("profile main page uses one compact menu with visible status cues", () => {
  assert.ok(source.includes("profile-menu"));
  assert.ok(source.includes("支出/收入分类维护"));
  assert.ok(source.includes("金额显示、首页、保存去向"));
  assert.ok(source.includes('state.settings.passwordEnabled ? "已开启" : "未开启"'));
  assert.ok(source.includes("版本、理念与作者"));
  assert.equal(source.includes("profile-section-title"), false);
});

test("profile page exposes real category preference password and about actions", () => {
  assert.ok(source.includes("renderCategoryManager"));
  assert.ok(source.includes("renderPreferencePanel"));
  assert.ok(source.includes("renderAboutPanel"));
  assert.ok(source.includes("renderPasswordPanel"));
  assert.ok(source.includes('data-profile-view="categories"'));
  assert.ok(source.includes('data-profile-view="preferences"'));
  assert.ok(source.includes('data-profile-view="password"'));
  assert.ok(source.includes('data-profile-view="about"'));
});

test("category manager can add and delete subcategories", () => {
  assert.ok(source.includes("data-add-subcategory"));
  assert.ok(source.includes("data-delete-category"));
  assert.ok(source.includes("categoryDraftName"));
  assert.ok(source.includes("addSubCategory"));
  assert.ok(source.includes("deleteSubCategory"));
});

test("password lock uses a four digit password flow", () => {
  assert.ok(source.includes("passwordDraft"));
  assert.ok(source.includes("passwordConfirmDraft"));
  assert.ok(source.includes("data-password-digit"));
  assert.ok(source.includes("data-password-save"));
  assert.ok(source.includes("renderLockScreen"));
  assert.ok(source.includes("pin.length === 4"));
  assert.ok(styles.includes(".lock-pad button"));
  assert.ok(styles.includes("min-height: 58px"));
  assert.ok(styles.includes(".password-form-stack"));
  assert.ok(styles.includes(".password-panel .pin-pad"));
  assert.ok(styles.includes("margin-top: 14px"));
});

test("preferences include amount visibility default page and after-save behavior", () => {
  assert.ok(source.includes("defaultAmountVisible"));
  assert.ok(source.includes("defaultPage"));
  assert.ok(source.includes("afterSaveAction"));
  assert.ok(source.includes("data-pref-amount"));
  assert.ok(source.includes("data-pref-page"));
  assert.ok(source.includes("data-pref-after-save"));
});
