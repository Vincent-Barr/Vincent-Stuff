// Rewrites the generated <script> blocks in index.html and SpecRunner.html from load-order.json
// (game scripts) and spec/ (specs). With --check it changes nothing and exits 1 if they are stale.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// These two need a running p5 sketch (createCanvas, draw loop), so the spec page leaves them out.
export const SKETCH_ONLY = ["src/sketch.js", "src/editor-screen.js"];
const BEGIN = "<!-- BEGIN GENERATED SCRIPTS (npm run sync; edit load-order.json instead) -->";
const END = "<!-- END GENERATED SCRIPTS -->";

export function gameScripts() {
  return JSON.parse(readFileSync(join(ROOT, "load-order.json"), "utf8")).scripts;
}

export function specScripts() {
  const files = readdirSync(join(ROOT, "spec")).filter((f) => f.endsWith(".spec.js")).sort();
  return ["spec/helpers.js", ...files.map((f) => `spec/${f}`)];
}

// The files the spec page and the Node runner load, in order (p5 first, then code, then specs).
export function specLoadOrder() {
  const code = gameScripts().filter((f) => !SKETCH_ONLY.includes(f));
  return ["p5.js", ...code, ...specScripts()];
}

function replaceBlocks(text, blocks) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  let i = 0;
  const out = text.replace(new RegExp(`( *)${BEGIN.replace(/[()]/g, "\\$&")}[\\s\\S]*?${END}`, "g"), (_, indent) => {
    const files = blocks[i++];
    const tags = files.map((f) => `${indent}<script src="${f}"></script>`);
    return [`${indent}${BEGIN}`, ...tags, `${indent}${END}`].join(eol);
  });
  if (i !== blocks.length) throw new Error(`expected ${blocks.length} generated blocks, found ${i}`);
  return out;
}

const pages = [
  ["index.html", () => [gameScripts()]],
  ["SpecRunner.html", () => [gameScripts().filter((f) => !SKETCH_ONLY.includes(f)), specScripts()]],
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  let stale = false;
  for (const [name, blocks] of pages) {
    const path = join(ROOT, name);
    const before = readFileSync(path, "utf8");
    const after = replaceBlocks(before, blocks());
    if (before !== after) {
      stale = true;
      if (check) console.error(`${name} is out of date: run npm run sync`);
      else writeFileSync(path, after);
    }
  }
  const files = gameScripts();
  const onDisk = readdirSync(join(ROOT, "src"), { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => `src/${f.replaceAll("\\", "/")}`);
  const unlisted = onDisk.filter((f) => !files.includes(f));
  const missing = files.filter((f) => !onDisk.includes(f));
  if (unlisted.length || missing.length) {
    console.error(`load-order.json mismatch. Not listed: ${unlisted.join(", ") || "none"}. Missing on disk: ${missing.join(", ") || "none"}`);
    process.exit(1);
  }
  if (check && stale) process.exit(1);
  console.log(check ? "HTML pages match load-order.json" : stale ? "Updated script tags" : "Script tags already up to date");
}
