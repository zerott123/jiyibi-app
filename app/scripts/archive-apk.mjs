import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { basename, resolve } from "node:path";

const sourceArg = process.argv[2] ?? "android/app/build/outputs/apk/debug/app-debug.apk";
const sourceApk = resolve(sourceArg);
const distDir = resolve("dist");

if (!existsSync(sourceApk)) {
  throw new Error(`APK not found: ${sourceApk}`);
}

mkdirSync(distDir, { recursive: true });

const stamp = new Date()
  .toISOString()
  .replace(/[-:]/g, "")
  .replace(/\..+$/, "")
  .replace("T", "-");
const archivedName = `jiyibi-debug-${stamp}.apk`;
const archivedPath = resolve(distDir, archivedName);
const latestPath = resolve(distDir, "jiyibi-debug-latest.apk");

copyFileSync(sourceApk, archivedPath);
copyFileSync(sourceApk, latestPath);

const size = statSync(archivedPath).size;
console.log(JSON.stringify({
  archived: archivedPath,
  latest: latestPath,
  source: sourceApk,
  sourceName: basename(sourceApk),
  size,
}, null, 2));
