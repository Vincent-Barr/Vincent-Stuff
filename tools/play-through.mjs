// Plays the real game headlessly (jsdom + node-canvas) through a fixed scenario and prints a trace:
// after each step, the screen it is on and a hash of the canvas. Run it before and after a
// refactor of src/sketch.js (or any drawing/input code) and compare:
//   npm run play -- --out before.json     (record, on the code as it is)
//   ...change code...
//   npm run play -- --compare before.json (lists every step whose screen or picture changed)
// Pictures can differ a little between computers (fonts), so record the baseline on your own machine.
// Random numbers are seeded, so two runs of the same code give the same trace.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { JSDOM, ResourceLoader, VirtualConsole } from "jsdom";
import { ROOT } from "./sync-html.mjs";

const KEYS = {
  Enter: [13, "Enter"], Escape: [27, "Escape"], Space: [32, " "], Backspace: [8, "Backspace"],
  Left: [37, "ArrowLeft"], Up: [38, "ArrowUp"], Right: [39, "ArrowRight"], Down: [40, "ArrowDown"],
  Backtick: [192, "`"],
};
function keyInfo(name) {
  if (KEYS[name]) return KEYS[name];
  return [name.toUpperCase().charCodeAt(0), name.toLowerCase()]; // a letter or digit
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Serves http://localhost/<path> from the project folder, so the page has a normal origin
// (localStorage does not work on a file:// page) and its scripts and images still load.
class LocalFiles extends ResourceLoader {
  fetch(url) {
    const path = decodeURIComponent(new URL(url).pathname);
    try {
      return Promise.resolve(readFileSync(ROOT + path));
    } catch (error) {
      return Promise.resolve(null);
    }
  }
}

export async function boot() {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (e) => {
    const text = (e.detail && e.detail.message) || e.message;
    if (!/not implemented/i.test(text)) errors.push(text);
  });
  const dom = new JSDOM(readFileSync(`${ROOT}/index.html`, "utf8"), {
    url: "http://localhost/index.html",
    runScripts: "dangerously", resources: new LocalFiles(), pretendToBeVisual: true, virtualConsole,
    beforeParse(window) {
      window.Math.random = seededRandom(12345);
      window.HTMLMediaElement.prototype.play = () => Promise.resolve();
      window.HTMLMediaElement.prototype.pause = () => {};
      window.HTMLMediaElement.prototype.load = () => {};
    },
  });
  const w = dom.window;
  const started = Date.now();
  while (!w.eval("typeof setupDone !== 'undefined' && setupDone")) {
    if (Date.now() - started > 30000) throw new Error("setup() did not finish");
    await new Promise((r) => setTimeout(r, 50));
  }
  w.eval("noLoop()");
  return { w, errors };
}

export async function playThrough() {
  const { w, errors } = await boot();
  const trace = [];
  const guard = (fn) => { try { return fn(); } catch (e) { errors.push(String(e && e.message || e)); return undefined; } };
  const ev = (code) => guard(() => w.eval(code));
  const canvas = () => w.document.querySelector("canvas");

  const fire = (type, name) => {
    const [code, key] = keyInfo(name);
    const e = new w.KeyboardEvent(type, { key, keyCode: code, bubbles: true, cancelable: true });
    Object.defineProperty(e, "which", { value: code });
    w.dispatchEvent(e);
  };
  const frames = (n = 1) => { for (let i = 0; i < n; i++) guard(() => w.redraw()); };
  const press = (name, after = 1) => { fire("keydown", name); fire("keyup", name); frames(after); };
  const hold = (name, n) => { fire("keydown", name); frames(n); fire("keyup", name); frames(1); };
  const click = (x, y) => {
    const scale = w.eval("pageScale");
    const at = { clientX: x * scale, clientY: y * scale, bubbles: true };
    canvas().dispatchEvent(new w.MouseEvent("mousemove", at));
    canvas().dispatchEvent(new w.MouseEvent("mousedown", at));
    canvas().dispatchEvent(new w.MouseEvent("mouseup", at));
    frames(1);
  };
  // Moves a menu's highlight to the entry with this label using real Down presses, then confirms it.
  const choose = (menuName, label) => {
    for (let i = 0; i < 12; i++) {
      const current = ev(`${menuName}.items[${menuName}.selected].label`);
      if (current === label) break;
      press("Down");
    }
    press("Enter");
  };
  const snap = (label) => {
    frames(1);
    const info = guard(() => w.eval(`({
      state: game.state,
      room: typeof run !== "undefined" && run && run.room ? (run.room.name || run.room.constructor.name) : null,
      px: typeof run !== "undefined" && run ? Math.round(run.player.pos.x) : null,
      py: typeof run !== "undefined" && run ? Math.round(run.player.pos.y) : null,
      hp: typeof run !== "undefined" && run ? run.player.health : null,
      gold: typeof run !== "undefined" && run ? run.player.inventory.gold : null,
      shop: activeShop.isActive(), training: activeTraining.isActive(), skills: activeSkillChoice.isActive(),
      dialogue: activeDialogue.isActive(), debug: debugMenu.open
    })`));
    const hash = createHash("md5").update(canvas().toDataURL()).digest("hex").slice(0, 12);
    trace.push({ label, ...info, hash });
  };

  // --- title, credits, settings
  snap("title");
  press("Down"); snap("title: cursor moved");
  choose("titleMenu", "Credits"); snap("credits");
  hold("S", 5); hold("W", 2); snap("credits scrolled");
  press("Escape"); snap("back at title");
  choose("titleMenu", "Settings"); snap("settings");
  press("Down"); press("Right"); press("Down"); press("Enter"); snap("settings changed");
  press("Escape"); snap("settings closed");

  // --- character creation
  choose("titleMenu", "New Run"); snap("model select");
  press("D"); snap("model select moved");
  press("Enter"); snap("class menu");
  press("D"); press("Enter"); snap("customize");
  press("S"); press("D"); press("D"); snap("customize changed");
  press("H"); snap("hex entry"); press("F"); press("F"); press("0"); press("0"); press("0"); press("0"); press("Enter"); snap("hex applied");
  press("Enter"); snap("run started");

  // --- playing
  hold("D", 40); snap("walked right");
  hold("S", 30); snap("walked down");
  hold("Right", 20); snap("fired right");
  press("Q"); press("R"); press("E"); snap("weapon and skill keys");
  press("Space", 8); snap("jumped");
  frames(60); snap("60 frames later");

  // --- inventory (with a few items in the bag so clicks and drags have something to act on)
  ev(`["IronHelm", "ApprenticeRobe", "ApprenticeTrousers", "HealthPotion"].forEach((id) => run.player.inventory.add(createCatalogItem(id)))`);
  press("I"); snap("inventory open");
  press("D"); press("S"); snap("inventory cursor");
  press("Enter"); snap("inventory use");
    // where the slots are, from the game's own layout (bag slots first, then equipment)
  const slots = ev(`(() => { const l = inventoryUiLayout(run.player.inventory);
    return [...l.bagSlots, ...l.equipmentSlots].map((s) => ({ x: s.x + s.w / 2, y: s.y + s.h / 2 })); })()`) || [];
  const bag = (i) => slots[i] || { x: 700, y: 300 };
  const helmet = slots[slots.length - 3] || { x: 260, y: 430 };
  click(bag(0).x, bag(0).y); snap("click a slot");
  click(bag(1).x, bag(1).y); snap("click the next slot");
  click(bag(0).x + 20, bag(0).y + 30); snap("click on the item menu");
  const drag = (x0, y0, x1, y1) => {
    const scale = w.eval("pageScale");
    const at = (x, y) => ({ clientX: x * scale, clientY: y * scale, bubbles: true });
    canvas().dispatchEvent(new w.MouseEvent("mousemove", at(x0, y0)));
    canvas().dispatchEvent(new w.MouseEvent("mousedown", at(x0, y0)));
    frames(1);
    canvas().dispatchEvent(new w.MouseEvent("mousemove", at(x1, y1)));
    w.dispatchEvent(new w.MouseEvent("mousemove", at(x1, y1)));
    frames(1);
    canvas().dispatchEvent(new w.MouseEvent("mouseup", at(x1, y1)));
    frames(1);
  };
  drag(bag(0).x, bag(0).y, bag(5).x, bag(5).y); snap("dragged a slot");
  drag(bag(5).x, bag(5).y, helmet.x, helmet.y); snap("dragged onto equipment");
  click(1100, 675); snap("click inventory button closes it");

  // --- debug menu
  press("Backtick"); snap("debug open");
  press("S"); press("S"); press("D"); snap("debug navigated");
  press("Escape"); snap("debug closed");

  // --- pause, settings from pause, resume
  press("Escape"); snap("paused");
  choose("pauseMenu", "Settings"); snap("settings from pause");
  press("Escape"); snap("back to pause");
  press("Escape"); snap("resumed");

  // --- dialogue, shop, training (teleport the player to an NPC of the first overworld, then use real keys)
  const goToNpc = (kind) => ev(`(() => {
    const npc = run.room.npcs.find((n) => n instanceof ${kind});
    if (!npc) return false;
    run.player.pos.x = npc.pos ? npc.pos.x : npc.x; run.player.pos.y = (npc.pos ? npc.pos.y : npc.y) + 8; return true; })()`);
  if (goToNpc("Trainer")) {
    frames(2); press("F");
    for (let i = 0; i < 12; i++) press("F");
    snap("training opened?");
    press("S"); press("Enter"); press("Escape"); snap("training closed");
  } else trace.push({ label: "no trainer found" });
  ev(`(() => {
    const house = overworlds.flatMap((o) => o.houses).find((h) => h.npcs.some((n) => n instanceof Shopkeeper));
    if (house) run.enterHouse(house);
  })()`);
  if (goToNpc("Shopkeeper")) {
    frames(2); press("F"); snap("shop dialogue");
    for (let i = 0; i < 12; i++) press("F");
    snap("shop opened?");
    press("S"); press("Enter"); snap("shop browsed");
    press("Escape"); snap("shop closed");
  } else trace.push({ label: "no shopkeeper found" });
  ev(`(() => { const c = new Chest(0, 0, "red"); c.skillChoices = ["flash", "drill", "basketball"]; c.opened = true; activeSkillChoice.open(c, run.player.profile); })()`);
  snap("skill choice open"); press("S"); press("Enter"); snap("skill chosen"); frames(20); snap("skill choice after");

  // --- death, restart, quit
  ev("run.player.takeDamage(99999, new p5.Vector(1, 0))");
  frames(120); snap("dead");
  press("Enter"); snap("restarted after death");
  ev("run.player.takeDamage(99999, new p5.Vector(1, 0))");
  frames(120); press("Escape"); snap("title after death");

  // --- continue after saving from the pause menu
  choose("titleMenu", "New Run"); press("Enter"); press("Enter"); press("Enter"); snap("second run");
  press("Escape"); choose("pauseMenu", "Save Game"); snap("saved from pause"); press("Escape");
  press("Escape"); choose("pauseMenu", "Quit to Title"); snap("quit to title");
  choose("titleMenu", "Continue"); snap("continued");

  // --- completion screen
  ev("game.completeRun(); completionFrame = 0;");
  frames(30); snap("completion"); press("Enter"); frames(5); snap("completion skipped"); press("Enter"); snap("completion closed");

  // --- room editor
  choose("titleMenu", "Room Editor"); snap("room editor");
  press("D"); press("S"); frames(3); click(300, 300); snap("editor click");
  press("Escape"); snap("editor escape");

  return { trace, errors };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2);
  const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
  const { trace, errors } = await playThrough();
  const result = { trace, errors };
  if (flag("--out")) writeFileSync(flag("--out"), JSON.stringify(result, null, 1));
  const baseline = flag("--compare");
  if (baseline) {
    const before = JSON.parse(readFileSync(baseline, "utf8"));
    const changed = trace.filter((step, i) => JSON.stringify(step) !== JSON.stringify(before.trace[i]));
    console.log(`${trace.length} steps, ${changed.length} different from ${baseline}, ${errors.length} errors`);
    for (const step of changed) {
      const old = before.trace[trace.indexOf(step)] || {};
      console.log(`  ${step.label}: ${old.state}/${old.hash} -> ${step.state}/${step.hash}`);
    }
    for (const e of errors) console.log("  error:", e);
    process.exit(changed.length || errors.length ? 1 : 0);
  }
  if (!flag("--out")) console.log(JSON.stringify(result, null, 1));
  process.exit(0);
}
