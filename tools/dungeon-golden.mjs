// Records what generateDungeon builds for many seeds and option sets, so a refactor of the generator
// can prove it changed nothing: a saved game rebuilds its dungeon from its seed, so the same seed must
// keep giving the same dungeon.
//   node tools/dungeon-golden.mjs --out before.json    (on the code as it is)
//   node tools/dungeon-golden.mjs --compare before.json
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { existsSync } from "node:fs";
import { ROOT as OWN_ROOT, specLoadOrder } from "./sync-html.mjs";

// --root <folder> runs it on another copy of the project (for example the code before a refactor). A copy
// without load-order.json is read from its index.html.
const rootFlag = process.argv.indexOf("--root");
const ROOT = rootFlag >= 0 ? process.argv[rootFlag + 1] : OWN_ROOT;
function gameScripts() {
  if (existsSync(`${ROOT}/load-order.json`)) return specLoadOrder().filter((f) => !f.startsWith("spec/"));
  const html = readFileSync(`${ROOT}/index.html`, "utf8");
  return [...html.matchAll(/<script src="((?:p5\.js|src)[^"]*)"/g)].map((m) => m[1]).filter((f) => f !== "src/sketch.js" && f !== "src/editor-screen.js");
}
const dom = new JSDOM("<!doctype html>", { runScripts: "outside-only" });
const context = dom.getInternalVMContext();
for (const file of gameScripts()) {
  new vm.Script(readFileSync(`${ROOT}/${file}`, "utf8"), { filename: file }).runInContext(context);
}

const code = `
(function () {
  const summarize = (dungeon) => ({
    seed: dungeon.seed,
    rooms: dungeon.rooms.map((r) => ({
      id: r.id, role: r.role, name: r.template.name, col: r.worldCol, row: r.worldRow, cave: r.isCave,
      cols: r.template.cols, rows: r.template.rows, layout: JSON.stringify(r.template).length + ":" + JSON.stringify(r.template).split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7),
      exits: r.exits.map((e) => [e.side, e.toId, e.doorIndex, e.toDoor]),
      enemies: (r.enemies || []).length, health: r.healthScale, density: r.enemyDensity, tint: r.tileTint
    }))
  });
  const results = {};
  const variants = {
    default: {},
    small: { roomCount: 5 },
    big: { roomCount: 14 },
    straight: { branchiness: 0, loopChance: 0 },
    bushy: { branchiness: 1, loopChance: 1 },
    locked: { lockedRooms: 3, roomCount: 12 },
    caves: { caveChance: 0.6, maxCaves: 2, roomCount: 12 },
    scaled: { healthScale: 1.5, enemyDensity: 0.5, tileTint: [10, 20, 30], screenX: 320, screenY: 160 }
  };
  for (const [name, options] of Object.entries(variants)) {
    for (let seed = 1; seed <= 15; seed++) {
      try { results[name + "#" + seed] = summarize(generateDungeon({ ...options, seed })); }
      catch (e) { results[name + "#" + seed] = "error: " + e.message; }
    }
  }
  for (let stage = 0; stage < DUNGEON_DEFINITIONS.length; stage++) {
    for (let seed = 100; seed < 112; seed++) {
      try { results["stage" + stage + "#" + seed] = summarize(generateDungeonFor(stage, { screenX: 320, screenY: 160, seed })); }
      catch (e) { results["stage" + stage + "#" + seed] = "error: " + e.message; }
    }
  }
  return JSON.stringify(results);
})()`;
const text = new vm.Script(code).runInContext(context);
const results = JSON.parse(text);
const digest = createHash("md5").update(text).digest("hex");
const errors = Object.entries(results).filter(([, v]) => typeof v === "string").length;
const args = process.argv.slice(2);
const flag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
if (flag("--out")) writeFileSync(flag("--out"), text);
if (flag("--compare")) {
  const before = JSON.parse(readFileSync(flag("--compare"), "utf8"));
  const changed = Object.keys({ ...before, ...results }).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(results[k]));
  console.log(`${Object.keys(results).length} dungeons, ${changed.length} different`, changed.slice(0, 5));
  process.exit(changed.length ? 1 : 0);
}
console.log(`${Object.keys(results).length} dungeons (${errors} that throw), digest ${digest}`);
