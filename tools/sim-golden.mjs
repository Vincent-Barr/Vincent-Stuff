// Records what the game model does over time, so a refactor of gameplay code can prove it changed
// nothing. For every enemy type it builds a real Run, puts the enemy in the start room, and plays 900
// frames of scripted input (walking, shooting, melee) with a stun, a freeze, a burn and a shove
// thrown in; every 20 frames it records the positions, health and states of everything.
//   node tools/sim-golden.mjs --out before.json     (on the code as it is)
//   node tools/sim-golden.mjs --compare before.json
// The random numbers are seeded, so the same code gives the same record every time.
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { existsSync } from "node:fs";
import { ROOT as OWN_ROOT, specLoadOrder } from "./sync-html.mjs";

// --root <folder> runs the same scenarios on another copy of the project (for example the code before a
// refactor), so the two can be compared directly. A copy without load-order.json is read from its index.html.
const rootFlag = process.argv.indexOf("--root");
const ROOT = rootFlag >= 0 ? process.argv[rootFlag + 1] : OWN_ROOT;
function gameScripts() {
  if (existsSync(`${ROOT}/load-order.json`)) {
    return specLoadOrder().filter((f) => !f.startsWith("spec/")).map((f) => (ROOT === OWN_ROOT ? f : f));
  }
  const html = readFileSync(`${ROOT}/index.html`, "utf8");
  const files = [...html.matchAll(/<script src="((?:p5\.js|src)[^"]*)"/g)].map((m) => m[1]);
  return files.filter((f) => f !== "src/sketch.js" && f !== "src/editor-screen.js");
}
const dom = new JSDOM("<!doctype html>", { runScripts: "outside-only" });
const context = dom.getInternalVMContext();
for (const file of gameScripts()) {
  new vm.Script(readFileSync(`${ROOT}/${file}`, "utf8"), { filename: file }).runInContext(context);
}

const code = `
(function () {
  let seedState = 1;
  Math.random = () => { seedState = (seedState * 16807) % 2147483647; return seedState / 2147483647; };
  const r = (n) => Math.round(n * 100) / 100;
  const results = {};
  const scenarios = [];
  for (const name of naturalEnemyTypeNames()) for (const cls of ["Fire", "Ice", "Mind"]) scenarios.push([name, cls]);
  for (const [typeName, mageClass] of scenarios) {
    const key = typeName + "/" + mageClass;
    try {
      seedState = 1;
      const dungeon = generateDungeon({ seed: 7, roomCount: 3 });
      const run = new Run(dungeon, mageClass, PLAYER_MODEL_NAMES[0], DEFAULT_APPEARANCE);
      const room = run.room;
      room.enemies.length = 0;
      room.items = [];
      const enemy = createEnemy(typeName, room.x + room.width * 0.62, room.y + room.height * 0.5);
      room.enemies.push(enemy);
      run.player.pos.set(room.x + room.width * 0.3, room.y + room.height * 0.5);
      const dirs = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[0,0]];
      const log = [];
      let deaths = 0;
      for (let f = 0; f < 900; f++) {
        const live = room.enemies[0];
        if (f === 150 && live) live.stun(20);
        if (f === 250 && live && !live.isDead() && live.type.freezes) live.freeze(); // as the game does: only for Ice hits on types that freeze
        if (f === 290 && live && live.isFrozen()) live.pushFrozen(new p5.Vector(1, 0.2));
        if (f === 350 && live) live.statuses.apply("Fire", 90);
        if (f === 450 && live) live.applyKnockback(new p5.Vector(1, 0.3));
        if (f === 700 && live) live.health = Math.min(live.health, 2);
        const d = dirs[Math.floor(f / 60) % dirs.length];
        const toEnemy = live ? new p5.Vector(live.pos.x - run.player.pos.x, live.pos.y - run.player.pos.y) : new p5.Vector(1, 0);
        const shooting = f % 120 < 50 && toEnemy.magSq() > 0;
        const dead = run.update({
          move: new p5.Vector(d[0], d[1]),
          fire: shooting ? toEnemy.copy().normalize() : new p5.Vector(0, 0),
          melee: f % 75 === 0,
          strafe: f % 200 > 150
        });
        deaths += dead.length;
        if (f % 20 === 0) {
          log.push([f, r(run.player.pos.x), r(run.player.pos.y), r(run.player.health),
            room.enemies.map((e) => [e.typeName, r(e.pos.x), r(e.pos.y), r(e.health), e.state, r(e.z || 0), e.isFrozen() ? 1 : 0, e.isDead() ? 1 : 0]),
            run.projectiles.length, run.enemyProjectiles.length, run.sounds.join(",")]);
        }
      }
      results[key] = { deaths, log };
    } catch (e) {
      results[key] = "error: " + e.message + " " + String(e.stack).split("\\n").slice(1, 3).join(" | ");
    }
  }
  // ---- the player's own abilities: charged melee, each skill, the jump and falling into a pit
  const snapPlayer = (p, enemies) => [r(p.pos.x), r(p.pos.y), r(p.health), p.slashFrames, p.slashKind, p.dashFrames,
    p.activeSkill, JSON.stringify(p.skillCooldowns), p.fallFrames, p.airFrames, p.deathFrames, r(p.z || 0),
    p.isDrilling() ? 1 : 0, p.swordCharge, p.invulnFrames, p.stunFrames,
    enemies.map((e) => [e.typeName, r(e.pos.x), r(e.pos.y), r(e.health), e.state, e.stunTimer, e.isDead() ? 1 : 0])];
  const runAbility = (key, mageClass, skill, weaponName, useMelee = true) => {
    try {
      seedState = 1;
      const dungeon = generateDungeon({ seed: 7, roomCount: 3 });
      const run = new Run(dungeon, mageClass, PLAYER_MODEL_NAMES[0], DEFAULT_APPEARANCE);
      const room = run.room;
      room.enemies.length = 0;
      room.enemies.push(createEnemy("Jelly", room.x + room.width * 0.55, room.y + room.height * 0.5));
      room.enemies.push(createEnemy("Skeleton", room.x + room.width * 0.65, room.y + room.height * 0.35));
      const player = run.player;
      player.pos.set(room.x + room.width * 0.35, room.y + room.height * 0.5);
      if (weaponName !== null) { const weapon = createWeapon(weaponName); player.inventory.add(weapon); player.inventory.equip(weapon); }
      if (skill !== "none") {
        for (const id of Object.keys(SKILL_DEFS)) if (!player.profile.unlockedSkills.includes(id)) player.profile.unlockedSkills.push(id);
        player.profile.equipSkill(skill);
      }
      const log = [];
      for (let f = 0; f < 640; f++) {
        if (skill !== "none" && [120, 126, 200, 262, 330].includes(f)) player.useSkill(room);
        if (f === 400) player.switchSkill();
        if (f === 410) player.switchWeapon();
        if (f === 450) player.jump();
        if (f === 500) {
          const c = player.getCenter();
          const col = Math.floor((c.x - room.x) / room.tileSize), row = Math.floor((c.y - room.y) / room.tileSize);
          for (const [dc, dr] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, -1]]) room.setTile(col + dc, row + dr, TILE.PIT);
        }
        const held = (f >= 10 && f < 95) || (f >= 300 && f < 308) || (f >= 560 && f < 640);
        const toward = new p5.Vector(1, 0.2);
        const walking = f >= 100 && f < 450 ? new p5.Vector(f % 90 < 45 ? 1 : -1, 0) : new p5.Vector(0, 0);
        run.update({ move: walking, fire: held ? toward : new p5.Vector(0, 0), melee: held && useMelee, strafe: false });
        if (f % 10 === 0) log.push([f, ...snapPlayer(player, room.enemies), run.projectiles.length]);
      }
      results[key] = { log };
    } catch (e) {
      results[key] = "error: " + e.message + " " + String(e.stack).split("\\n").slice(1, 3).join(" | ");
    }
  };
  for (const mageClass of ["Fire", "Ice", "Mind"]) {
    for (const skill of [...Object.keys(SKILL_DEFS), "none"]) runAbility("ability/" + mageClass + "/" + skill, mageClass, skill, null);
  }
  for (const weaponName of Object.keys(WEAPON_DEFS)) {
    runAbility("weapon/" + weaponName, "Fire", "dash", weaponName);
    runAbility("weapon-ice/" + weaponName, "Ice", "mend", weaponName);
    runAbility("weapon-shoot/" + weaponName, "Mind", "flash", weaponName, false);
    runAbility("weapon-shoot-ice/" + weaponName, "Ice", "basketball", weaponName, false);
  }
  return JSON.stringify(results);
})()`;
const text = new vm.Script(code).runInContext(context);
const results = JSON.parse(text);
const args = process.argv.slice(2);
const flag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
if (flag("--out")) writeFileSync(flag("--out"), text);
const errors = Object.entries(results).filter(([, v]) => typeof v === "string");
if (flag("--compare")) {
  const before = JSON.parse(readFileSync(flag("--compare"), "utf8"));
  const changed = Object.keys({ ...before, ...results }).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(results[k]));
  console.log(`${Object.keys(results).length} scenarios, ${changed.length} different`, changed.slice(0, 8));
  process.exit(changed.length ? 1 : 0);
}
console.log(`${Object.keys(results).length} scenarios, ${errors.length} that throw`, errors.slice(0, 3));
