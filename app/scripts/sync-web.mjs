import { cpSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(".");
const outDir = resolve(root, "www");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

cpSync(resolve(root, "index.html"), resolve(outDir, "index.html"));
cpSync(resolve(root, "src"), resolve(outDir, "src"), { recursive: true });

console.log("Web assets synced to www/");
