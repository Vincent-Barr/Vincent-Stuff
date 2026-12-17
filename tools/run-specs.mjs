// Runs every Jasmine spec in Node (jsdom), no browser needed. Usage: npm test [-- "name filter"]
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { JSDOM } from "jsdom";
import { ROOT, specLoadOrder } from "./sync-html.mjs";

const require = createRequire(import.meta.url);
const jasmineDir = join(require.resolve("jasmine-core/package.json"), "..", "lib", "jasmine-core");

const dom = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true });
const context = dom.getInternalVMContext();
// vm.Script in one context shares top-level const/class/let between files, like <script> tags do.
const load = (code, filename) => new vm.Script(code, { filename }).runInContext(context);

load(readFileSync(join(jasmineDir, "jasmine.js"), "utf8"), "jasmine.js");
const w = dom.window;
const jasmine = w.jasmineRequire.core(w.jasmineRequire);
const env = jasmine.getEnv();
Object.assign(w, w.jasmineRequire.interface(jasmine, env));
w.jasmine = jasmine;

// Specs load images by path to check that the files exist (GitHub Pages is case-sensitive, so the capitals
// must match too). jsdom does not fetch images, so answer from the disk instead.
function existsWithExactCase(path) {
  let folder = ROOT;
  for (const part of decodeURIComponent(path).split("/").filter((p) => p !== "" && p !== ".")) {
    if (!existsSync(join(folder, part)) || !readdirSync(folder).includes(part)) return false;
    folder = join(folder, part);
  }
  return true;
}
w.Image = class {
  set src(path) {
    this._src = path;
    setTimeout(() => (existsWithExactCase(path) ? this.onload && this.onload() : this.onerror && this.onerror()), 0);
  }
  get src() { return this._src; }
};

for (const file of specLoadOrder()) load(readFileSync(join(ROOT, file), "utf8"), file);

const filter = process.argv[2];
let total = 0;
let failed = 0;
env.configure({ random: false, specFilter: filter ? (spec) => spec.getFullName().includes(filter) : undefined });
env.addReporter({
  specDone(result) {
    total++;
    if (result.status !== "failed") return;
    failed++;
    console.log(`FAILED: ${result.fullName}`);
    for (const e of result.failedExpectations) console.log(`  ${e.message}`);
  },
  jasmineDone() {
    console.log(`${total} specs, ${failed} failures`);
    process.exit(failed ? 1 : 0);
  },
});
env.execute();
