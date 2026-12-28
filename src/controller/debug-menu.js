// The debug menu: F3 or F4 (or `) opens a list of things to spawn or do, for testing. The sketch
// freezes the player while it is open, but the room keeps running, so spawned enemies act and money
// falls.
// This file is the menu's logic only (no drawing, see view/debug-menu-view.js), so Jasmine can test it.
// Load it after debug-tools.js. To add a thing to the menu, add an entry to a category in
// buildDebugCategories(): { label, run(ctx) }, where label is text or a function giving text, ctx is
// { run, dialogue } and run returns the message to show.

const DEBUG_SPAWN_DISTANCE = 72; // pixels from the player's middle to the first spot tried
const DEBUG_SHOWER_GOLD = 500; // the gold in the "gold shower"

// What a key does in the menu: { type: "row" | "tab" | "activate" | "close", step? }, or null.
// W and S or Up and Down pick an entry, A and D or Left and Right change category, PageUp and PageDown
// jump 8 entries, Enter or Space does it, Escape, F3, F4 and ` close.
function getDebugMenuAction(key, keyCode) {
  const lower = typeof key === "string" ? key.toLowerCase() : "";
  if (isMenuKey("up", keyCode, lower)) {
    return { type: "row", step: -1 };
  }
  if (isMenuKey("down", keyCode, lower)) {
    return { type: "row", step: 1 };
  }
  if (isMenuKey("pageUp", keyCode, lower)) {
    return { type: "row", step: -8 };
  }
  if (isMenuKey("pageDown", keyCode, lower)) {
    return { type: "row", step: 8 };
  }
  if (isMenuKey("left", keyCode, lower)) {
    return { type: "tab", step: -1 };
  }
  if (isMenuKey("right", keyCode, lower)) {
    return { type: "tab", step: 1 };
  }
  if (isMenuKey("confirm", keyCode, lower)) {
    return { type: "activate" };
  }
  if (isMenuKey("cancel", keyCode, lower) || isDebugMenuToggleKey(key, keyCode)) {
    return { type: "close" };
  }
  return null;
}

// F3 (114), F4 (115) or the ` key opens and closes the menu.
function isDebugMenuToggleKey(key, keyCode) {
  return keyCode === KEY.F3 || keyCode === KEY.F4 || key === "`";
}

// The text of an entry, which may be a string or a function (for entries that show an on/off state).
function debugEntryLabel(entry) {
  return typeof entry.label === "function" ? entry.label() : entry.label;
}

class DebugMenu {
  constructor(categories = buildDebugCategories()) {
    this.categories = categories;
    this.open = false;
    this.tab = 0;
    this.rows = categories.map(() => 0); // each category remembers which entry was picked
    this.message = ""; // what the last entry said it did
  }

  toggle() {
    this.open = !this.open;
  }

  close() {
    this.open = false;
  }

  get entries() {
    return this.categories[this.tab].entries;
  }

  get row() {
    return this.rows[this.tab];
  }

  get selected() {
    return this.entries[this.row];
  }

  // Moves the pick up or down, wrapping round the ends.
  moveRow(step) {
    const count = this.entries.length;
    this.rows[this.tab] = (((this.row + step) % count) + count) % count;
  }

  // Moves to the next or previous category, wrapping round the ends.
  moveTab(step) {
    const count = this.categories.length;
    this.tab = (((this.tab + step) % count) + count) % count;
  }

  // Does the picked entry. Returns its message, which the menu also keeps to show.
  activate(ctx) {
    this.message = this.selected.run(ctx);
    return this.message;
  }
}

// A free spot near the player for a w by h thing: the way the player faces first, then round the
// compass, near then far. Returns the top left corner as { x, y }, or null when nothing is free.
// Skips walls, pits and other enemies.
function findDebugSpawnSpot(run, w, h, distance = DEBUG_SPAWN_DISTANCE) {
  const room = run.room;
  const center = run.player.getCenter();
  const facing = run.player.facingVector();
  const first = Math.atan2(facing.y, facing.x);
  const turns = [0, 1, -1, 2, -2, 3, -3, 4];
  for (const reach of [distance, distance * 1.6, distance * 0.6]) {
    for (const turn of turns) {
      const angle = first + (turn * Math.PI) / 4;
      const box = {
        x: center.x + Math.cos(angle) * reach - w / 2,
        y: center.y + Math.sin(angle) * reach - h / 2,
        w,
        h
      };
      const free = !room.collidesWithWall(box)
        && !room.overlapsPit(box)
        && !room.enemies.some((enemy) => !enemy.isDead() && rectsOverlap(enemy.getBounds(), box));
      if (free) {
        return { x: box.x, y: box.y };
      }
    }
  }
  return null;
}

function debugSpawnEnemy(ctx, typeName) {
  const type = ENEMY_TYPES[typeName];
  const spot = findDebugSpawnSpot(ctx.run, type.length, type.width, Math.max(DEBUG_SPAWN_DISTANCE, type.length));
  if (spot === null) {
    return "No free spot near the player for " + enemyDisplayName(typeName);
  }
  ctx.run.room.enemies.push(createEnemy(typeName, spot.x, spot.y, true));
  ctx.run.room.cleared = false;
  return "Spawned " + enemyDisplayName(typeName);
}

// Drops one piece of money, falling onto a spot near the player.
function debugDropMoney(ctx, moneyId) {
  const spot = findDebugSpawnSpot(ctx.run, 16, 16);
  if (spot === null) {
    return "No free spot near the player";
  }
  ctx.run.room.items.push(...tossMoney([moneyId], spot.x + 8, spot.y + 8));
  return "Dropped a " + MONEY_TYPES[moneyId].name + " (" + MONEY_TYPES[moneyId].value + " gold)";
}

// Drops a pile of money worth `gold`, tossed out round a spot near the player.
function debugGoldShower(ctx, gold) {
  const spot = findDebugSpawnSpot(ctx.run, 16, 16, DEBUG_SPAWN_DISTANCE * 1.5);
  if (spot === null) {
    return "No free spot near the player";
  }
  const pieces = makeChange(gold);
  ctx.run.room.items.push(...tossMoney(pieces, spot.x + 8, spot.y + 8));
  return "Dropped " + pieces.length + " pieces worth " + gold + " gold";
}

// Puts an item in the player's bag, or on the floor near them when the bag cannot take it.
function debugGiveItem(ctx, item, quantity, label) {
  const inventory = ctx.run.player.inventory;
  if (inventory.canAdd(item, quantity)) {
    inventory.add(item, quantity);
    return "Gave " + label;
  }
  const spot = findDebugSpawnSpot(ctx.run, ITEM_DROP_SIZE, ITEM_DROP_SIZE);
  if (spot === null) {
    return "Bag full and no free spot for " + label;
  }
  ctx.run.room.items.push(new ItemDrop(spot.x, spot.y, item, quantity));
  return "Bag full: dropped " + label + " on the floor";
}

// Stands a locked chest of this color on a free spot near the player.
function debugSpawnLockedChest(ctx, color) {
  const spot = findDebugSpawnSpot(ctx.run, CHEST_SIZE, CHEST_SIZE);
  if (spot === null) {
    return "No free spot near the player";
  }
  ctx.run.room.chests.push(new Chest(spot.x, spot.y, color));
  return "Spawned a " + color + " locked chest";
}

// Armor and potions for the menu, from the item catalog (model/items/item-catalog.js). make() builds a
// fresh item each time it is used.
const DEBUG_ITEMS = Object.freeze([
  { label: "Heart Berry Juice", quantity: 1, make: () => createCatalogItem("HealthPotion") },
  { label: "Heart Berry Juice x5", quantity: 5, make: () => createCatalogItem("HealthPotion") },
  { label: "Large Heart Berry Juice", quantity: 1, make: () => createCatalogItem("NormalPotion") },
  { label: "Large Heart Berry Juice x5", quantity: 5, make: () => createCatalogItem("NormalPotion") },
  { label: "Apprentice Hood", quantity: 1, make: () => createCatalogItem("ApprenticeHood") },
  { label: "Apprentice Robe", quantity: 1, make: () => createCatalogItem("ApprenticeRobe") },
  { label: "Apprentice Trousers", quantity: 1, make: () => createCatalogItem("ApprenticeTrousers") },
  { label: "Iron Helm", quantity: 1, make: () => createCatalogItem("IronHelm") },
  { label: "Iron Chestplate", quantity: 1, make: () => createCatalogItem("IronChestplate") },
  { label: "Iron Greaves", quantity: 1, make: () => createCatalogItem("IronGreaves") }
]);

// New rooms to try out from the debug menu: the room's name in room-templates.js, and the dungeon
// (0, 1 or 2) whose enemy health and tint it gets.
const DEBUG_TEST_ROOMS = Object.freeze([
  { name: "trapdoor-test", stage: 0 },
  { name: "mountain-test", stage: 0 },
  { name: "elevation-course", stage: 1 },
  { name: "crypt-wake", stage: 1 },
  { name: "bandage-pits", stage: 1 },
  { name: "embalming-hall", stage: 2 },
  { name: "tomb-crossfire", stage: 2 }
]);

// Raised ground to try from the debug menu: a stepped mountain and two plateaus, with stairs.
const DEBUG_MOUNTAIN = Object.freeze({
  name: "mountain-test",
  role: "normal",
  rows: [
    "##############++##############",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "+............................+",
    "+............................+",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "#............................#",
    "##############++##############"
  ],
  heights: [
    "000000000000000000000000000000",
    "000000000000000000000000000000",
    "000111111111111000000000000000",
    "000122222222221000022222220000",
    "000123333333321000022222220000",
    "000123444444321000022222220000",
    "000123444444321000022222220000",
    "00012344dd44321000022222220000",
    "000123333333321000022222220000",
    "00012333cc33321000000bb0000000",
    "000122222222221000000aa0000000",
    "000122222222221000000000000000",
    "00012222bb22221000000000000000",
    "000111111111111001133333330000",
    "000111111111111001133333330000",
    "00011111aa11111001133333330000",
    "000000000000000001133333330000",
    "000000000000000000000000000000",
    "000000000000000000000000000000",
    "000000000000000000000000000000"
  ]
});

// A bare room with a trapdoor down to the sidescroller treasure room.
const DEBUG_TRAPDOOR = Object.freeze({ ...DEBUG_MOUNTAIN, name: "trapdoor-test", heights: undefined });

// Puts the player in one room template on its own, as Play Test in the room editor does, with the
// health scale, enemy density and tint of the dungeon it belongs to. The doors stay shut: "Clear
// room (open doors)" and "Kill all enemies" work as usual.
function debugEnterTestRoom(ctx, templateName, stage) {
  const template = [DEBUG_MOUNTAIN, DEBUG_TRAPDOOR, ...ROOM_TEMPLATES].find((t) => t.name === templateName);
  if (!template) {
    return "No room named " + templateName;
  }
  const run = ctx.run;
  const definition = DUNGEON_DEFINITIONS[stage];
  const room = buildEditorTestRoom(
    template,
    typeof ROOM_X === "number" ? ROOM_X : 0, // the screen's room position, which sketch.js sets (specs have none)
    typeof ROOM_Y === "number" ? ROOM_Y : 0
  );
  room.healthScale = definition.healthScale;
  room.enemyDensity = 1; // every enemy the room draws, so it can be seen whole
  room.tileTint = definition.tileTint;
  room.tileset = definition.tileset || definition.name;
  if (templateName === DEBUG_TRAPDOOR.name) room.trapdoor = { col: 14, row: 8 };
  run.side = null;
  run.stage = stage;
  if (run.overworlds[stage]) run.overworld = run.overworlds[stage];
  run.dungeon = { start: room, rooms: [room], entryPoint: () => room.getPlayerSpawn(), name: definition.name, stage };
  run.enterRoom(room);
  run.placePlayer(room.getPlayerSpawn());
  return "Entered " + templateName;
}

// Makes a fresh copy of a dungeon (by its place in DUNGEON_DEFINITIONS) and puts the player at its
// start, as if they had just walked in. Each use rolls a new layout.
function debugEnterDungeon(ctx, index) {
  const run = ctx.run;
  const dungeon = generateDungeonFor(index);
  run.stage = dungeon.stage;
  if (run.overworlds[dungeon.stage]) run.overworld = run.overworlds[dungeon.stage];
  run.overworldReturn = null; // leaving comes out at the overworld's own spawn spot
  run.dungeon = dungeon;
  run.enterRoom(dungeon.start);
  run.placePlayer(dungeon.start.getOverworldExitEntry() || dungeon.start.getPlayerSpawn());
  return "Entered the " + dungeon.name;
}

// The categories and entries. Enemies, money and weapons come from their own tables (ENEMY_TYPES,
// MONEY_TYPES, WEAPON_DEFS), so a new one shows up here by itself.
function buildDebugCategories() {
  const enemies = ENEMY_TYPE_NAMES.map((name) => ({
    label: enemyDisplayName(name),
    run: (ctx) => debugSpawnEnemy(ctx, name)
  }));

  const moneyIdsSmallestFirst = [...MONEY_IDS].reverse();
  const money = moneyIdsSmallestFirst.map((id) => ({
    label: MONEY_TYPES[id].name + " (" + MONEY_TYPES[id].value + ")",
    run: (ctx) => debugDropMoney(ctx, id)
  }));
  money.push({
    label: "Gold shower (" + DEBUG_SHOWER_GOLD + ")",
    run: (ctx) => debugGoldShower(ctx, DEBUG_SHOWER_GOLD)
  });

  const items = [
    ...Object.keys(WEAPON_DEFS).map((name) => ({
      label: WEAPON_DEFS[name].options.name,
      run: (ctx) => debugGiveItem(ctx, createWeapon(name), 1, WEAPON_DEFS[name].options.name)
    })),
    ...DEBUG_ITEMS.map((spec) => ({
      label: spec.label,
      run: (ctx) => debugGiveItem(ctx, spec.make(), spec.quantity, spec.label)
    })),
    ...LOCK_COLORS.map((color) => ({
      label: LOCK_TYPES[color].keyName,
      run: (ctx) => debugGiveItem(ctx, createKey(color), 1, LOCK_TYPES[color].keyName)
    }))
  ];

  const playerAndRoom = [
    {
      label: "Heal to full",
      run: (ctx) => {
        ctx.run.player.health = ctx.run.player.maxHealth;
        return "Health is full";
      }
    },
    {
      label: "Add 100 gold",
      run: (ctx) => {
        ctx.run.player.inventory.add(new Gold(), 100);
        return "Added 100 gold";
      }
    },
    {
      label: "Add 1000 gold",
      run: (ctx) => {
        ctx.run.player.inventory.add(new Gold(), 1000);
        return "Added 1000 gold";
      }
    },
    {
      label: () => "Invincible: " + (debugTools.invincible ? "ON" : "OFF"),
      run: () => {
        debugTools.invincible = !debugTools.invincible;
        return debugTools.invincible ? "Invincible on" : "Invincible off";
      }
    },
    {
      label: "Add 500 XP",
      run: (ctx) => {
        ctx.run.player.gainXp(500);
        return "Added 500 XP";
      }
    },
    ...SKILL_IDS.map((id) => ({
      label: "Learn " + SKILL_DEFS[id].name,
      run: (ctx) => {
        return learnSkill(ctx.run.player.profile, id) ? "Learned " + SKILL_DEFS[id].name : "Already know " + SKILL_DEFS[id].name;
      }
    })),
    {
      label: "Forget all skills",
      run: (ctx) => {
        const profile = ctx.run.player.profile;
        profile.unlockedSkills.splice(0);
        profile.equipSkill(null);
        return "Forgot every skill";
      }
    },
    ...LOCK_COLORS.map((color) => ({
      label: "Spawn " + LOCK_TYPES[color].name + " locked chest",
      run: (ctx) => debugSpawnLockedChest(ctx, color)
    })),
    {
      label: "Kill all enemies",
      run: (ctx) => {
        const alive = ctx.run.room.enemies.filter((enemy) => !enemy.isDead());
        for (const enemy of alive) {
          enemy.kill(); // the next frame removes it and drops its money
        }
        return "Killed " + alive.length + (alive.length === 1 ? " enemy" : " enemies");
      }
    },
    {
      label: "Clear room (open doors)",
      run: (ctx) => {
        ctx.run.room.onClear();
        return "Room cleared";
      }
    },
    {
      label: "Test Brass Widow (Fire Dungeon)",
      run: (ctx) => {
        const run = ctx.run;
        const dungeon = generateDungeonFor(2, { bossPool: [
          { type: "BrassWidow", rooms: ["boss-brass-widow"] }
        ] });
        run.stage = 2;
        if (run.overworlds[2]) run.overworld = run.overworlds[2];
        run.dungeon = dungeon;
        run.enterRoom(dungeon.boss);
        const room = dungeon.boss;
        run.placePlayer({ x: room.x + room.width / 2, y: room.y + room.height - 44 });
        return "Entered Brass Widow test arena";
      }
    },
    {
      label: "Test Moss Wyrm (Mossy Dungeon)",
      run: (ctx) => {
        const run = ctx.run;
        const dungeon = generateDungeonFor(0, { bossPool: [
          { type: "MossWyrm", rooms: ["boss-wyrm"] }
        ] });
        run.stage = 0;
        if (run.overworlds[0]) run.overworld = run.overworlds[0];
        run.dungeon = dungeon;
        run.enterRoom(dungeon.boss);
        const room = dungeon.boss;
        run.placePlayer({ x: room.x + room.width / 2, y: room.y + room.height - 44 });
        return "Entered Moss Wyrm test arena";
      }
    },
    ...DEBUG_TEST_ROOMS.map((entry) => ({
      label: "Test room: " + entry.name + " (" + DUNGEON_DEFINITIONS[entry.stage].name + ")",
      run: (ctx) => debugEnterTestRoom(ctx, entry.name, entry.stage)
    })),
    {
      label: "Go to cave",
      run: (ctx) => {
        const dungeon = ctx.run.dungeon;
        const cave = dungeon ? dungeon.rooms.find((room) => room.isCave) : null;
        if (!cave) {
          return dungeon ? "This dungeon has no cave" : "Not in a dungeon";
        }
        // Walk in through a door of the room next to it, so the player lands just inside the cave.
        const exit = dungeon.rooms.flatMap((room) => room.exits).find((e) => e.toId === cave.id);
        ctx.run.useExit(exit);
        return "Went to the cave";
      }
    },
    {
      label: "Toggle Elder NPC",
      run: (ctx) => {
        toggleTopRightNpc(ctx.run, ctx.dialogue);
        return ctx.run.room.npcs.some((npc) => npc.name === "Elder") ? "Elder added" : "Elder removed";
      }
    },
    {
      label: () => "Enemy hitboxes: " + (debugTools.overlay ? "ON" : "OFF"),
      run: () => {
        debugTools.overlay = !debugTools.overlay;
        return debugTools.overlay ? "Hitboxes on" : "Hitboxes off";
      }
    }
  ];

  const dungeons = DUNGEON_DEFINITIONS.map((definition, index) => ({
    label: definition.name,
    run: (ctx) => debugEnterDungeon(ctx, index)
  }));

  return [
    { name: "Enemies", entries: enemies },
    { name: "Money", entries: money },
    { name: "Items", entries: items },
    { name: "Player & Room", entries: playerAndRoom },
    { name: "Dungeon Test", entries: dungeons }
  ];
}
