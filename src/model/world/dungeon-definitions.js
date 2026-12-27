// The dungeons of the game, in three levels of one, three and three: which rooms each one is built from, how many rooms it has, how
// tough its enemies are and how its tiles are tinted. The rooms themselves are in
// room-templates.js, and a dungeon is made fresh (and randomly) every run. The entrances of an
// overworld lead to the dungeons of its level, left to right in the order of dungeonsForLevel.
// No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after dungeon-generator.js (and so after room-templates.js).
//
// Fields:
//   name         shown over the dungeon's entrance
//   level        0, 1 or 2: which overworld it is entered from
//   roomCount    how many rooms, counting the start and boss rooms
//   enemyDensity fraction of each room's enemies that spawn (0 to 1; boss-type enemies always do)
//   healthScale  enemies spawn with this many times their normal health
//   theme        the area theme (area-themes.js): darkness, decoration, barrels, traps, shrines
//   tileTint     [r, g, b] the room pictures are tinted with, or null for the art as it is. A
//                stand-in for a tileset of its own: to give a dungeon its own sheets, load them in
//                room-view.js and have drawTile use them for rooms of that dungeon.
//   rooms        the names of the room templates the dungeon is built from. It needs at least one
//                start room, one boss room and one normal room.
//   bossPool     the bosses the dungeon can end in: a list of { type, rooms }, where type is a boss in
//                ENEMY_TYPES and rooms are the boss rooms (in rooms, with the '>' door, holding exactly one
//                of that boss) it can be fought in. Each run picks one entry and then one of its rooms; the
//                last room of the dungeon is always that one. Every dungeon needs one.
//   lockedChests optional: the colors (red, blue, green) of the locked chests of the dungeon, one
//                each. The dungeon is built with a chest room (role "chest") for every color and a
//                key room (role "key") for every color too, counted in its roomCount, and a key of
//                each color is left in one of the key rooms (see dungeon-locks.js). So its length is
//                how many chests the dungeon has: one, two and three for the three dungeons.
//   caveChance   0 to 1: the chance each ordinary room is a cave instead (cave-generator.js), a
//                room made fresh every run that is bigger than the screen
//   maxCaves     the most caves the dungeon gets
//   caveEnemies  the enemy letters (see ENEMY_CHARS) caves are filled with; only the small ones in
//                CAVE_ENEMY_LETTERS can be used
// validateDungeonDefinitions() checks all of this, and the specs run it.

// A room belongs to one dungeon only. Plant, Plasma, Mind and Ice have no rooms of their own yet,
// so for now they borrow (see BORROWED_* below).
// Brick Dungeon
const STAGE_1_ROOMS = Object.freeze([
  "start-hall", "start-cross", "open-field", "pillars", "pit-moat", "split",
  "zombie-den", "bat-cave", "skeleton-hall", "bouncer-court", "pit-bridge", "pit-checker",
  "pit-ring", "island-hop", "zigzag", "alcoves", "cross-blocks", "choke-point",
  "ruins", "corridor-wide", "corridor-tall", "dead-end-west", "dead-end-east", "dead-end-north",
  "dead-end-south", "key-hall", "key-pillars", "key-pit-ledge", "chest-vault", "splash-pool",
  "big-jelly-bounce", "element-cache", "secret-berry-nook", "secret-berry-vault", "secret-berry-cache", "secret-berry-den",
  "fountain-heart", "fountain-fury", "fountain-swift"
]);
// Water Dungeon
const WATER_ROOMS = Object.freeze([
  "gauntlet", "turret-room", "shield-patrol", "wizard-gang", "bouncer-hall", "spark-grove",
  "knight-and-bark", "pit-lanes", "chest-pillars", "hypno-hall", "hypno-cellar", "wizard-fort",
  "chest-chamber", "splash-zone", "crypt-wake", "bandage-pits", "racket-court", "bomb-roost",
  "dig-site", "dig-crew", "boss-demon", "boss-pits", "water-start-atrium", "water-key-fountain",
  "water-key-island", "water-canals", "water-twin-pools", "water-cascade-hall", "water-moat-court", "water-chest-gallery", "water-ballrog-court",
  "water-secret-nook", "water-fountain-heart", "water-fountain-fury", "water-fountain-swift"
]);
// Fire Dungeon
const FIRE_ROOMS = Object.freeze([
  "metal-yard", "spark-crossfire", "bastion", "turret-gallery", "killing-floor", "shield-maze",
  "chest-moat", "metal-peeper", "embalming-hall", "tomb-crossfire", "boss-court", "boss-brass-widow",
  "mirror-hall", "fire-start-hall", "fire-key-forge", "fire-key-kiln", "fire-chest-forge", "fire-chest-kiln", "fire-secret-nook", "fire-fountain-heart",
  "fire-fountain-fury", "fire-fountain-swift"
]);

// TEMPORARY: what the placeholder dungeons borrow until they have rooms of their own.
// Plant and Plasma
const BORROWED_LEVEL_2_ROOMS = Object.freeze([
  "start-hall", "start-cross", "open-field", "pillars", "pit-moat", "split",
  "zombie-den", "bat-cave", "skeleton-hall", "bouncer-court", "pit-bridge", "pit-checker",
  "pit-ring", "island-hop", "zigzag", "alcoves", "cross-blocks", "choke-point",
  "ruins", "corridor-wide", "corridor-tall", "dead-end-west", "dead-end-east", "dead-end-north",
  "dead-end-south", "key-hall", "key-pillars", "key-pit-ledge", "chest-vault", "splash-pool",
  "big-jelly-bounce", "element-cache", "gauntlet", "turret-room", "shield-patrol", "wizard-gang",
  "bouncer-hall", "spark-grove", "knight-and-bark", "pit-lanes", "chest-pillars", "hypno-hall",
  "hypno-cellar", "wizard-fort", "chest-chamber", "splash-zone", "crypt-wake", "bandage-pits",
  "racket-court", "bomb-roost", "dig-site", "dig-crew", "boss-demon", "boss-pits",
  "ballrog-den", "secret-berry-nook", "secret-berry-vault", "secret-berry-cache", "secret-berry-den", "fountain-heart",
  "fountain-fury", "fountain-swift"
]);
// Mind and Ice
const BORROWED_LEVEL_3_ROOMS = Object.freeze([
  "start-hall", "start-cross", "open-field", "pillars", "pit-moat", "split",
  "zombie-den", "bat-cave", "skeleton-hall", "bouncer-court", "pit-bridge", "pit-checker",
  "pit-ring", "island-hop", "zigzag", "alcoves", "cross-blocks", "choke-point",
  "ruins", "corridor-wide", "corridor-tall", "dead-end-west", "dead-end-east", "dead-end-north",
  "dead-end-south", "key-hall", "key-pillars", "key-pit-ledge", "chest-vault", "splash-pool",
  "big-jelly-bounce", "element-cache", "gauntlet", "turret-room", "shield-patrol", "wizard-gang",
  "bouncer-hall", "spark-grove", "knight-and-bark", "pit-lanes", "chest-pillars", "hypno-hall",
  "hypno-cellar", "wizard-fort", "chest-chamber", "splash-zone", "crypt-wake", "bandage-pits",
  "racket-court", "bomb-roost", "dig-site", "dig-crew", "metal-yard", "spark-crossfire",
  "bastion", "turret-gallery", "killing-floor", "shield-maze", "chest-moat", "metal-peeper",
  "embalming-hall", "tomb-crossfire", "boss-demon", "boss-pits", "boss-court", "boss-brass-widow",
  "mirror-hall", "secret-berry-nook", "secret-berry-vault", "secret-berry-cache", "secret-berry-den", "fountain-heart",
  "fountain-fury", "fountain-swift"
]);

const LEVEL_COUNT = 3;

// The first three keep the places they had when there were only three dungeons.
const BASE_DUNGEONS = [
  {
    name: "Brick Dungeon",
    level: 0,
    roomCount: 10,
    healthScale: 1,
    enemyDensity: 0.7,
    theme: "mossy",
    tileTint: null,
    lockedChests: ["red"],
    caveChance: 0.15,
    maxCaves: 1,
    caveEnemies: "JBSZQ",
    // Its boss is the Ballrog, the Guardener or the Moss Wyrm (boss-wyrm, only here), picked at random.
    bossPool: [
      { type: "Ballrog", rooms: ["ballrog-den"] },
      { type: "Guardener", rooms: ["guardener-garden"] },
      { type: "MossWyrm", rooms: ["boss-wyrm"] }
    ],
    rooms: [...STAGE_1_ROOMS, "ballrog-den", "guardener-garden", "boss-wyrm"], // Enemies: Jelly, Bat, Skeleton, Ghoul, Bouncer, Spark Bark (easy rooms only)
  },
  {
    name: "Water Dungeon",
    level: 1,
    roomCount: 13,
    healthScale: 1.25,
    enemyDensity: 0.8,
    theme: "palace",
    tileTint: null, // it has art of its own (tilesets.js)
    lockedChests: ["red", "blue"],
    caveChance: 0, // caves are only in the first dungeon
    maxCaves: 0,
    caveEnemies: "JBSZTPYH",
    bossPool: [
      { type: "DemonKnight", rooms: ["boss-demon", "boss-pits"] },
      { type: "Ballrog", rooms: ["water-ballrog-court"] }
    ],
    rooms: WATER_ROOMS, // Enemies: adds Bomb Bat, Rackette, SWMG Members, Mummies, turrets
  },
  {
    name: "Fire Dungeon",
    level: 2,
    bossPool: [
      { type: "DemonKnight", rooms: ["boss-court"] },
      { type: "BrassWidow", rooms: ["boss-brass-widow"] },
      { type: "MirrorSprite", rooms: ["mirror-hall"] }
    ],
    roomCount: 16,
    healthScale: 1.5,
    enemyDensity: 0.9,
    theme: "ember",
    tileTint: [255, 150, 130],
    lockedChests: ["red", "blue", "green"],
    caveChance: 0, // caves are only in the first dungeon
    maxCaves: 0,
    caveEnemies: "JBSZTPYE",
    rooms: FIRE_ROOMS, // Enemies: every room, including the turret and killing rooms
  }
];

// Placeholders until each has rooms and enemies of its own: the same rooms and bosses as the dungeon
// already at their level, with a different look.
const DUNGEON_DEFINITIONS = Object.freeze([
  ...BASE_DUNGEONS,
  { ...BASE_DUNGEONS[1], name: "Plant Dungeon", theme: "mossy", tileTint: [160, 235, 140],
    rooms: BORROWED_LEVEL_2_ROOMS, bossPool: [{ type: "DemonKnight", rooms: ["boss-demon", "boss-pits"] }, { type: "Ballrog", rooms: ["ballrog-den"] }] },
  { ...BASE_DUNGEONS[1], name: "Plasma Dungeon", theme: "crypt", tileTint: [210, 155, 255],
    rooms: BORROWED_LEVEL_2_ROOMS, bossPool: [{ type: "DemonKnight", rooms: ["boss-demon", "boss-pits"] }, { type: "Ballrog", rooms: ["ballrog-den"] }] },
  { ...BASE_DUNGEONS[2], name: "Mind Dungeon", theme: "crypt", tileTint: [255, 165, 230],
    rooms: BORROWED_LEVEL_3_ROOMS, bossPool: [{ type: "DemonKnight", rooms: ["boss-demon", "boss-pits", "boss-court"] },
    { type: "BrassWidow", rooms: ["boss-brass-widow"] }, { type: "MirrorSprite", rooms: ["mirror-hall"] }] },
  { ...BASE_DUNGEONS[2], name: "Ice Dungeon", theme: "crypt", tileTint: [195, 240, 255],
    rooms: BORROWED_LEVEL_3_ROOMS, bossPool: [{ type: "DemonKnight", rooms: ["boss-demon", "boss-pits", "boss-court"] },
    { type: "BrassWidow", rooms: ["boss-brass-widow"] }, { type: "MirrorSprite", rooms: ["mirror-hall"] }] },
]);

// The entrances of each level's overworld, left to right, by place in DUNGEON_DEFINITIONS:
// level 1 is Plant, Plasma, Water (the Water Dungeon); level 2 is Fire (the Fire Dungeon), Mind, Ice.
const LEVEL_DUNGEONS = Object.freeze([[0], [3, 4, 1], [2, 5, 6]].map((list) => Object.freeze(list)));

function dungeonsForLevel(level) {
  return LEVEL_DUNGEONS[level] || [];
}

// The room templates a dungeon is built from, in room-templates.js order.
function templatesForDungeon(definition, templates = ROOM_TEMPLATES) {
  return templates.filter((t) => definition.rooms.includes(t.name));
}

// Makes the dungeon at a place in DUNGEON_DEFINITIONS. options are the ones for
// generateDungeon (seed, screenX, screenY and so on); the roomCount, templates, healthScale and
// tileTint come from the dungeon's definition, and so do its locked chests and the keys for them
// (see stockDungeonLocks). options.extraTemplates is a list of rooms to use as well as the
// definition's (the rooms made in the room editor, see custom-rooms.js). The result also says which
// dungeon it is: dungeon.index, dungeon.stage (its level: 0, 1 or 2) and dungeon.name.
function generateDungeonFor(index, options = {}) {
  const definition = DUNGEON_DEFINITIONS[index];
  if (!definition) {
    throw new Error("There is no dungeon number " + (index + 1) + " (there are " + DUNGEON_DEFINITIONS.length + ")");
  }
  const dungeon = generateDungeon({
    ...options,
    roomCount: definition.roomCount,
    secretRooms: 1, // these two are on top of roomCount
    fountainRooms: 1,
    lockedRooms: (definition.lockedChests || []).length,
    templates: [...templatesForDungeon(definition), ...(options.extraTemplates || [])],
    bossPool: options.bossPool || definition.bossPool,
    healthScale: definition.healthScale,
    enemyDensity: definition.enemyDensity,
    tileTint: definition.tileTint,
    tileset: definition.tileset || definition.name,
    caveChance: definition.caveChance,
    maxCaves: definition.maxCaves,
    caveEnemies: definition.caveEnemies
  });
  dungeon.index = index;
  dungeon.stage = definition.level;
  dungeon.name = definition.name;
  stockDungeonLocks(dungeon, definition.lockedChests || []);
  // after the locks, so their chests stay clear
  dressDungeon(dungeon, definition.theme, createRng(dungeon.seed + 7919));
  // its own rng, so adding it moved nothing else a seed had already laid out
  placeTrapdoor(dungeon, createRng(dungeon.seed ^ 0x7a9d));
  return dungeon;
}

// Puts one trapdoor to a sidescroller room in an ordinary room: on open flat floor, away from
// everything else there, and somewhere the player can walk to from a door.
function placeTrapdoor(dungeon, rng) {
  const rooms = shuffled(dungeon.rooms.filter((r) => r.role === "normal" && r.template && !r.isCave), rng);
  for (const room of rooms) {
    const spots = [];
    for (let row = 3; row < room.tileGrid.length - 3; row++) {
      for (let col = 3; col < room.tileGrid[0].length - 3; col++) {
        if (isTrapdoorSpot(room, col, row)) spots.push({ col, row });
      }
    }
    const spot = shuffled(spots, rng).find((s) => canWalkFromDoor(room, s));
    if (spot) {
      room.trapdoor = spot;
      return room;
    }
  }
  return null;
}

// The tile and the ring around it are plain floor, with nothing standing nearby.
function isTrapdoorSpot(room, col, row) {
  for (let r = row - 1; r <= row + 1; r++) {
    for (let c = col - 1; c <= col + 1; c++) {
      if (room.getTile(c, r) !== TILE.FLOOR || room.levelAt(c, r) > 0) return false;
    }
  }
  const x = room.x + (col + 0.5) * room.tileSize;
  const y = room.y + (row + 0.5) * room.tileSize;
  const near = (px, py) => Math.hypot(px - x, py - y) < 3 * room.tileSize;
  return ![...room.enemies, ...room.chests].some((thing) => near(thing.pos?.x ?? thing.x, thing.pos?.y ?? thing.y))
    && !(room.shrine && near(room.shrine.x, room.shrine.y))
    && !(room.traps || []).some((t) => near(room.x + t.col * room.tileSize, room.y + t.row * room.tileSize));
}

function canWalkFromDoor(room, { col, row }) {
  const step = { N: [0, 1], S: [0, -1], E: [-1, 0], W: [1, 0] };
  const x = room.x + (col + 0.5) * room.tileSize;
  const y = room.y + (row + 0.5) * room.tileSize;
  return room.exits.some((exit) => {
    const [dx, dy] = step[exit.side];
    return room.findTilePath(exit.tiles[0].col + dx, exit.tiles[0].row + dy, 1, 1, x, y) !== null;
  });
}

// Checks a list of dungeon definitions and returns a list of problems (empty if all is well).
function validateDungeonDefinitions(definitions = DUNGEON_DEFINITIONS, templates = ROOM_TEMPLATES) {
  const problems = [];
  const names = new Set();
  const known = new Map(templates.map((t) => [t.name, t]));

  definitions.forEach((d, i) => {
    const label = d && typeof d.name === "string" && d.name !== "" ? d.name : "dungeon #" + (i + 1);
    const bad = (message) => problems.push(label + ": " + message);
    if (!d || typeof d.name !== "string" || d.name === "") {
      bad("needs a name");
    } else if (names.has(d.name)) {
      bad("the name is used by another dungeon too");
    } else {
      names.add(d.name);
    }
    if (!d || !Number.isInteger(d.level) || d.level < 0 || d.level >= LEVEL_COUNT) {
      bad("level must be a whole number from 0 to " + (LEVEL_COUNT - 1));
    }
    if (!Number.isInteger(d.roomCount) || d.roomCount < 4) {
      bad("roomCount must be a whole number of at least 4");
    }
    if (typeof d.healthScale !== "number" || !(d.healthScale >= 1)) {
      bad("healthScale must be a number of at least 1");
    }
    if (typeof d.enemyDensity !== "number" || !(d.enemyDensity > 0 && d.enemyDensity <= 1)) {
      bad("enemyDensity must be a number above 0 and at most 1");
    }
    if (d.tileTint !== null && !(Array.isArray(d.tileTint) && d.tileTint.length === 3 &&
        d.tileTint.every((v) => Number.isInteger(v) && v >= 0 && v <= 255))) {
      bad("tileTint must be null or three whole numbers from 0 to 255");
    }
    if (!AREA_THEMES[d.theme]) {
      bad("theme must be one of " + Object.keys(AREA_THEMES).join(", "));
    }
    if (d.lockedChests !== undefined
        && !(Array.isArray(d.lockedChests) && d.lockedChests.every((c) => LOCK_COLORS.includes(c)))) {
      bad("lockedChests must be a list of colors from " + LOCK_COLORS.join(", "));
    } else if (d.lockedChests !== undefined && Number.isInteger(d.roomCount)
        && d.roomCount - 2 < 2 * d.lockedChests.length) {
      bad("roomCount must leave room for a chest room and a key room for each of its " + d.lockedChests.length
        + " locked chests, besides the start and boss rooms");
    }
    if (typeof d.caveChance !== "number" || !(d.caveChance >= 0 && d.caveChance <= 1)) {
      bad("caveChance must be a number from 0 to 1");
    }
    if (!Number.isInteger(d.maxCaves) || d.maxCaves < 0) {
      bad("maxCaves must be a whole number of at least 0");
    }
    if (typeof d.caveEnemies !== "string" || d.caveEnemies === ""
        || [...d.caveEnemies].some((ch) => !CAVE_ENEMY_LETTERS.includes(ch))) {
      bad("caveEnemies must be letters from " + CAVE_ENEMY_LETTERS);
    }
    if (!Array.isArray(d.rooms) || d.rooms.length === 0) {
      bad("rooms must be a list of room template names");
      return;
    }
    const seen = new Set();
    const pool = [];
    for (const name of d.rooms) {
      if (seen.has(name)) {
        bad("the room " + name + " is listed twice");
      }
      seen.add(name);
      if (!known.has(name)) {
        bad("the room " + name + " does not exist in room-templates.js");
      } else {
        pool.push(known.get(name));
      }
    }
    if (d.bossPool === undefined) {
      bad("needs a bossPool: the bosses it can end in");
    } else {
      if (!Array.isArray(d.bossPool) || d.bossPool.length === 0) {
        bad("bossPool must be a non-empty list");
      } else {
        const bossTypes = new Set();
        for (const entry of d.bossPool) {
          if (!entry || !ENEMY_TYPES[entry.type]?.boss || bossTypes.has(entry.type)
              || !Array.isArray(entry.rooms) || entry.rooms.length === 0) {
            bad("bossPool needs distinct boss types with rooms");
            continue;
          }
          bossTypes.add(entry.type);
          for (const name of entry.rooms) {
            const t = pool.find((r) => r.name === name);
            if (!t || t.role !== "boss") {
              bad("bossPool room " + name + " must be in this dungeon's boss rooms");
              continue;
            }
            const bosses = parseRoomTemplate(t).spawns.filter((spawn) => ENEMY_TYPES[spawn.type]?.boss);
            if (bosses.length !== 1 || bosses[0].type !== entry.type) {
              bad("bossPool room " + name + " must contain exactly one " + entry.type);
            }
          }
        }
      }
    }
    if (Array.isArray(d.bossPool)) {
      const poolRooms = new Set(d.bossPool.flatMap((entry) => (entry && Array.isArray(entry.rooms) ? entry.rooms : [])));
      for (const t of pool) {
        if (t.role === "boss" && !poolRooms.has(t.name)) {
          bad("the boss room " + t.name + " is in rooms but in no bossPool entry, so it would never be used");
        }
      }
    }
    const roleCount = (role) => pool.filter((t) => (t.role || "normal") === role).length;
    if (roleCount("start") === 0) bad("needs at least one start room");
    if (roleCount("boss") === 0) bad("needs at least one boss room");
    if (roleCount("normal") === 0) bad("needs at least one normal room");
    const editorOnlyChars = Object.keys(ENEMY_CHARS).filter((ch) => !NATURAL_ENEMY_CHARS.includes(ch));
    if (pool.some((t) => editorOnlyChars.some((ch) => t.rows.join("").includes(ch)))) {
      bad("a room uses an editor-only enemy, which may not appear in a dungeon");
    }
    if (pool.some((t) => t.role === "start" && !t.rows.join("").includes(OVERWORLD_EXIT_CHAR))) {
      bad("every start room needs a = way out to the overworld");
    }
    if (pool.some((t) => t.role === "boss" && !t.rows.join("").includes(ONWARD_DOOR_CHAR))) {
      bad("every boss room needs a > door to the next area");
    }
    if (roleCount("start") + roleCount("boss") + roleCount("normal") === pool.length) {
      problems.push(...validateRoomTemplates(pool).map((p) => label + ": " + p));
    }
  });
  return problems;
}
