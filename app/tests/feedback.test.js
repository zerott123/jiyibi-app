import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const iconScript = readFileSync(new URL("../scripts/generate-icons.mjs", import.meta.url), "utf8");

test("app has unified touch and sound feedback for mobile interactions", () => {
  assert.ok(source.includes("function bindInteractionFeedback"));
  assert.ok(source.includes("function playTapSound"));
  assert.ok(source.includes("navigator.vibrate"));
  assert.ok(source.includes("AudioContext"));
  assert.ok(source.includes("const isKeypad = node.matches"));
  assert.ok(source.includes("vibrate(isStrong ? [80, 24, 95] : isKeypad ? [55, 18, 70] : isSoft ? 18 : 52)"));
  assert.ok(source.includes("oscillator.type = \"square\""));
  assert.ok(source.includes("gain.gain.setValueAtTime(kind === \"confirm\" ? 0.32 : 0.2"));
  assert.ok(source.includes("data-feedback"));
  assert.ok(source.includes("feedbackTarget"));
  assert.ok(styles.includes("button:active"));
  assert.ok(styles.includes("transform: scale(0.975)"));
});

test("android launcher icons are generated from the uploaded app icon", () => {
  assert.ok(iconScript.includes("ChatGPT Image 2026年6月7日 20_55_27.png"));
  assert.ok(iconScript.includes("Downloads"));
  assert.ok(iconScript.includes("ic_launcher.png"));
  assert.ok(iconScript.includes("ic_launcher_round.png"));
  assert.ok(iconScript.includes("mipmap-xxxhdpi"));
  assert.ok(iconScript.includes("Get-ContentBounds"));
  assert.ok(iconScript.includes("Replace-LightPixels"));
  assert.ok(iconScript.includes("Save-PaddedForegroundPng"));
  assert.ok(iconScript.includes("$ContentScale = 0.6"));
  assert.ok(iconScript.includes("[System.Drawing.Color]::FromArgb(18, 17, 14)"));
  assert.equal(iconScript.includes("Clear([System.Drawing.Color]::White)"), false);
});
