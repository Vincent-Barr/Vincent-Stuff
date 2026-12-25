// Dungeon generation. No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after rng.js, tile-types.js, room.js, template-room.js and room-templates.js, and before sketch.js.
//
// Every room comes from the pre-made list in room-templates.js, and each drawing decides its
// own size and where its doors are. This file decides which rooms are used, in what order,
// and where they sit in the dungeon:
//  - The dungeon is a map measured in tiles. Each room is a rectangle on it, and no two
//    rectangles may overlap. Rooms may touch.
//  - A new room is placed against a door of a room that is already there, so that one of its
//    own doors sits straight across. The two doors are then opened and lead to each other.
//  - Any rooms that end up touching with doors straight across can get extra doors between
//    them. That is how two doors on one wall can lead to the same room or to different rooms.
//  - Doors nobody uses stay walls.
// The player only ever sees one room at a time, centered on the screen (a cave is bigger, and
// the camera follows the player around it); the map is for keeping rooms from overlapping and
// for the minimap.

const SCREEN_COLS = 40; // one screen is 640x400 pixels, in tiles
const SCREEN_ROWS = 25;

// dx, dy: which way the next room lies when you go out through that wall.
const SIDES = Object.freeze({
  N: { dx: 0, dy: -1, opposite: "S" },
  E: { dx: 1, dy: 0, opposite: "W" },
  S: { dx: 0, dy: 1, opposite: "N" },
  W: { dx: -1, dy: 0, opposite: "E" }
});

// A room on the dungeon map: { template, wx, wy } where wx, wy is its top-left tile.
function boxesOverlap(a, b) {
  return (
    a.wx < b.wx + b.template.cols &&
    b.wx < a.wx + a.template.cols &&
    a.wy < b.wy + b.template.rows &&
    b.wy < a.wy + a.template.rows
  );
}

// Where the top-left tile of a room made from template tb must be so that its door db sits
// straight across from door da of the placed room a (touching, with the doors lined up).
function originAcross(a, da, tb, db) {
  const along = da.start - db.start;
  if (da.side === "E") return { wx: a.wx + a.template.cols, wy: a.wy + along };
  if (da.side === "W") return { wx: a.wx - tb.cols, wy: a.wy + along };
  if (da.side === "S") return { wx: a.wx + along, wy: a.wy + a.template.rows };
  return { wx: a.wx + along, wy: a.wy - tb.rows }; // N
}

// True if door da of placed room a and door db of placed room b are straight across.
function doorsMeet(a, da, b, db) {
  if (SIDES[da.side].opposite !== db.side) {
    return false;
  }
  const o = originAcross(a, da, b.template, db);
  return o.wx === b.wx && o.wy === b.wy;
}

// How many doors away every room is from the start room (an array indexed by room id).
// edgesOf says how to find a room's neighbors; the default reads room.exits.
function doorDistances(rooms, startId, edgesOf = (r) => r.exits) {
  const dist = new Array(rooms.length).fill(-1);
  dist[startId] = 0;
  const queue = [startId];
  while (queue.length > 0) {
    const id = queue.shift();
    for (const edge of edgesOf(rooms[id])) {
      if (dist[edge.toId] === -1) {
        dist[edge.toId] = dist[id] + 1;
        queue.push(edge.toId);
      }
    }
  }
  return dist;
}

class Dungeon {
  constructor(seed, rooms) {
    this.seed = seed;
    this.rooms = rooms;
    this.start = rooms[0];
    this.boss = rooms.find((r) => r.role === "boss") || null;
  }

  // Where the center of the player should be after walking out of fromRoom through exit:
  // on the floor just inside the door it leads to.
  entryPoint(fromRoom, exit) {
    const dest = this.rooms[exit.toId];
    const back = dest.exits.find((e) => e.doorIndex === exit.toDoor);
    const ts = dest.tileSize;
    const first = back.tiles[0];
    const last = back.tiles[back.tiles.length - 1];
    let x = dest.x + ((first.col + last.col) / 2 + 0.5) * ts;
    let y = dest.y + ((first.row + last.row) / 2 + 0.5) * ts;
    if (back.side === "N") y += ts;
    if (back.side === "S") y -= ts;
    if (back.side === "W") x += ts;
    if (back.side === "E") x -= ts;
    return { x, y };
  }
}

// The boss a dungeon gets: one entry of bossPool, picked from the seed on a random stream of its own,
// so the pick does not depend on how many rooms fit or how many attempts the layout needed. Null
// when there is no pool.
function pickBossEntry(bossPool, seed) {
  if (!bossPool || bossPool.length === 0) {
    return null;
  }
  return bossPool[Math.floor(createRng(seed ^ 0x9e3779b9)() * bossPool.length)];
}

// The rooms there are to pick from, by role.
class RoomPools {
  // library is the parsed templates; boss is the entry pickBossEntry chose, or null.
  constructor(library, boss) {
    this.library = library;
    this.boss = boss;
    // A kind with no templates is simply not built (see planSlotRoles).
    this.chest = library.filter((t) => t.role === "chest");
    this.key = library.filter((t) => t.role === "key");
  }

  // The rooms for the start, an ordinary slot or the boss. A role with no rooms falls back to the
  // ordinary ones. With a chosen boss only that boss's rooms count, and there must be one.
  forRole(role) {
    const boss = role === "boss" ? this.boss : null;
    const pool = this.library.filter((t) => t.role === role && (boss === null || boss.rooms.includes(t.name)));
    if (boss !== null && pool.length === 0) {
      throw new Error("No room for boss " + boss.type);
    }
    return pool.length > 0 ? pool : this.library.filter((t) => t.role === "normal");
  }
}

// The roles of the rooms between the start and the boss, in the order they are placed: ordinary rooms,
// and lockedRooms each of chest rooms and key rooms (fewer if the dungeon is too small or there are
// no templates for that kind). Null when there are no lock rooms, so that a dungeon without them is
// made exactly as it always was.
function planSlotRoles(slots, lockedRooms, pools, rng) {
  const hasChests = pools.chest.length > 0;
  const hasKeys = pools.key.length > 0;
  // with both kinds they come in pairs, so a small dungeon never has chests and no keys
  const pairs = hasChests && hasKeys ? Math.min(lockedRooms, Math.floor(slots / 2)) : 0;
  const lone = Math.min(lockedRooms, slots); // with only one kind there is nothing to pair with
  const chests = hasChests ? (hasKeys ? pairs : lone) : 0;
  const keys = hasKeys ? (hasChests ? pairs : lone) : 0;
  if (chests + keys === 0) {
    return null;
  }
  return shuffled([
    ...Array(chests).fill("chest"), ...Array(keys).fill("key"), ...Array(slots - chests - keys).fill("normal")
  ], rng);
}

// One attempt at laying out every room on the dungeon map. run() returns the placements, or null if
// the attempt got stuck (every open door was blocked by other rooms), in which case the caller tries
// again. options is { roomCount, branchiness, loopChance, lockedRooms, caveChance, maxCaves, caveEnemies }.
// The order of the random numbers drawn here decides the dungeon a seed builds, and saved games
// rebuild their dungeons from seeds: keep it.
class LayoutAttempt {
  constructor(library, pools, rng, options) {
    this.pools = pools;
    this.rng = rng;
    this.options = options;
    this.placed = [];
    this.used = new Map(library.map((t) => [t.name, 0])); // how many times each template is used
    this.caves = 0;
  }

  run() {
    const { roomCount } = this.options;
    // The start room sits at the middle of the map.
    this.place(shuffled(this.pools.forRole("start"), this.rng)[0], 0, 0, "start");
    if (!this.growRooms(Math.max(0, roomCount - 2))) {
      return null;
    }
    if (roomCount >= 2 && !this.addBossRoom()) {
      return null;
    }
    this.openLoops();
    return this.placed;
  }

  openDoors(p) {
    return p.template.doors.filter((d) => !p.usedDoors.has(d.index));
  }

  place(template, wx, wy, role) {
    const p = { id: this.placed.length, template, wx, wy, role, links: [], usedDoors: new Set() };
    this.placed.push(p);
    this.used.set(template.name, this.used.get(template.name) + 1);
    return p;
  }

  connect(a, da, b, db) {
    a.usedDoors.add(da.index);
    b.usedDoors.add(db.index);
    a.links.push({ toId: b.id, doorIndex: da.index, toDoor: db.index });
    b.links.push({ toId: a.id, doorIndex: db.index, toDoor: da.index });
  }

  // Tries to put a new room from pool against one of room a's unused doors. Rooms used least so far go
  // first. Returns the new room, or null if nothing fits without overlap.
  attach(a, pool, role) {
    const rng = this.rng;
    for (const da of shuffled(this.openDoors(a), rng)) {
      const candidates = shuffled(pool, rng).sort((x, y) => this.used.get(x.name) - this.used.get(y.name));
      for (const tb of candidates) {
        const facing = tb.doors.filter((d) => d.side === SIDES[da.side].opposite);
        for (const db of shuffled(facing, rng)) {
          const origin = originAcross(a, da, tb, db);
          const box = { template: tb, wx: origin.wx, wy: origin.wy };
          if (this.placed.some((p) => boxesOverlap(p, box))) {
            continue;
          }
          const b = this.place(tb, origin.wx, origin.wy, role);
          this.connect(a, da, b, db);
          return b;
        }
      }
    }
    return null;
  }

  // Maybe hangs a cave off room a. Only rolled when caves are switched on, so dungeons without them
  // are made exactly as they always were. Returns the cave, or null.
  tryGrowCave(a) {
    const { caveChance, maxCaves, caveEnemies } = this.options;
    if (this.caves >= maxCaves || caveChance <= 0 || this.rng() >= caveChance) {
      return null;
    }
    const cave = parseRoomTemplate(generateCaveTemplate(this.rng, "cave-" + this.caves, caveEnemies));
    this.used.set(cave.name, 0);
    const grown = this.attach(a, [cave], "normal");
    if (grown) {
      grown.isCave = true;
      this.caves++;
    }
    return grown;
  }

  // Grows outward until there are normalCount rooms besides the start: pick a room that still has a
  // free door and hang a new room off it. Some of the rooms are chest rooms and key rooms, in an
  // order picked at random. Returns false when every room is stuck first.
  growRooms(normalCount) {
    const { branchiness, lockedRooms } = this.options;
    const rng = this.rng;
    const normals = this.pools.forRole("normal");
    const roles = planSlotRoles(normalCount, lockedRooms, this.pools, rng);
    const stuck = new Set(); // rooms where nothing fits any more
    while (this.placed.length - 1 < normalCount) {
      const choices = this.placed.filter((p) => !stuck.has(p.id) && this.openDoors(p).length > 0);
      if (choices.length === 0) {
        return false;
      }
      const a = rng() < branchiness
        ? choices[Math.floor(rng() * choices.length)]
        : choices[choices.length - 1];
      const role = roles === null ? "normal" : roles[this.placed.length - 1];
      const grown = (role === "normal" && this.tryGrowCave(a))
        || this.attach(a, role === "normal" ? normals : this.pools[role], role);
      if (!grown) {
        stuck.add(a.id);
      }
    }
    return true;
  }

  // The boss room goes on the room farthest from the start that it fits against.
  addBossRoom() {
    const dist = doorDistances(this.placed, 0, (p) => p.links);
    const farthestFirst = this.placed.slice().sort((x, y) => dist[y.id] - dist[x.id]);
    const bossRooms = this.pools.forRole("boss");
    return farthestFirst.some((a) => this.attach(a, bossRooms, "boss"));
  }

  // Hangs a fountain room off any room with a free door, with a random stream of its own.
  addFountainRoom(rng) {
    const layoutRng = this.rng;
    this.rng = rng;
    const pool = this.pools.library.filter((t) => t.role === "fountain");
    shuffled(this.placed.filter((p) => p.role !== "boss"), rng).some((a) => this.attach(a, pool, "fountain"));
    this.rng = layoutRng;
  }

  // Hangs a secret room where it backs onto as many spots that could have been doors as possible.
  // Its links are hidden: walls until bombed. It draws from a random stream of its own, so it does
  // not change the rest of the layout.
  addSecretRoom(rng) {
    const neighbors = this.placed.filter((p) => p.role !== "boss" && p.role !== "secret");
    let best = null;
    for (const tb of shuffled(this.pools.library.filter((t) => t.role === "secret"), rng)) {
      for (const a of shuffled(neighbors, rng)) {
        for (const da of this.openDoors(a)) {
          for (const db of tb.doors.filter((d) => d.side === SIDES[da.side].opposite)) {
            const spot = { template: tb, ...originAcross(a, da, tb, db) };
            if (this.placed.some((p) => boxesOverlap(p, spot))) {
              continue;
            }
            const meets = [];
            for (const other of neighbors) {
              for (const od of this.openDoors(other)) {
                const sd = tb.doors.find((d) => doorsMeet(other, od, spot, d));
                if (sd) meets.push({ other, od, sd });
              }
            }
            if (best === null || meets.length > best.meets.length) {
              best = { spot, meets };
            }
          }
        }
      }
    }
    if (best === null) {
      return;
    }
    const secret = this.place(best.spot.template, best.spot.wx, best.spot.wy, "secret");
    for (const { other, od, sd } of best.meets) {
      this.connect(other, od, secret, sd);
      other.links[other.links.length - 1].hidden = true;
      secret.links[secret.links.length - 1].hidden = true;
    }
  }

  // Opens extra doors wherever two rooms touch with doors straight across. The boss room keeps just
  // the one door it was placed on.
  openLoops() {
    const { loopChance } = this.options;
    for (const a of this.placed) {
      for (const b of this.placed) {
        if (a.id >= b.id || a.role === "boss" || b.role === "boss") {
          continue;
        }
        for (const da of a.template.doors) {
          for (const db of b.template.doors) {
            if (a.usedDoors.has(da.index) || b.usedDoors.has(db.index)) continue;
            if (doorsMeet(a, da, b, db) && this.rng() < loopChance) {
              this.connect(a, da, b, db);
            }
          }
        }
      }
    }
  }
}

// Builds the real rooms from a layout, each centered on the screen, and opens the doors that are used.
function buildRooms(layout, { screenX, screenY, healthScale, enemyDensity, tileTint, tileset }) {
  const rooms = layout.map((p) => {
    const col = Math.floor((SCREEN_COLS - p.template.cols) / 2);
    const row = Math.floor((SCREEN_ROWS - p.template.rows) / 2);
    const room = new TemplateRoom(screenX + col * TILE_SIZE, screenY + row * TILE_SIZE, p.template);
    return Object.assign(room, {
      id: p.id, role: p.role, worldCol: p.wx, worldRow: p.wy, healthScale, enemyDensity, tileTint, tileset,
      isCave: p.isCave === true
    });
  });
  for (const p of layout) {
    for (const link of p.links) {
      const door = p.template.doors[link.doorIndex];
      if (link.hidden) {
        rooms[p.id].hiddenDoors = (rooms[p.id].hiddenDoors || []).concat({ door, toId: link.toId, toDoor: link.toDoor });
      } else {
        rooms[p.id].openDoor(door, link.toId, link.toDoor);
      }
    }
  }
  return rooms;
}

// Options (all optional):
//   roomCount    how many rooms, counting the start and boss rooms (default 10)
//   seed         whole number; the same seed always gives the same dungeon
//   loopChance   0..1, chance that two doors that happen to meet get opened (default 0.5)
//   branchiness  0..1, low = long winding path, high = bushy (default 0.5)
//   screenX/Y    pixel position of the top-left corner of a screen (default 0, 0)
//   templates    the room list to use (default ROOM_TEMPLATES)
//   healthScale  how many times their normal health the enemies spawn with (default 1)
//   enemyDensity the fraction of each room's enemies that spawn, 0 to 1 (default 1)
//   lockedRooms  how many chest rooms and how many key rooms to build in, counted in roomCount (default
//                0). They come from the templates with role "chest" and "key"; if the list has none of
//                one kind, none of that kind is built (dungeon-locks.js makes do without)
//   tileTint     [r, g, b] the view tints every room's tile art with, or null for none (default null)
//   caveChance   0..1, chance each new ordinary room is a cave (cave-generator.js) (default 0)
//   maxCaves     the most caves one dungeon gets (default 1)
//   caveEnemies  the enemy letters caves are filled with (default "JZSB")
//   bossPool     a list of { type, rooms } (see dungeon-definitions.js): one entry is picked from the
//                seed and the last room is one of its rooms. Without one, any boss room in templates is used.
function generateDungeon(options = {}) {
  const {
    roomCount = 10,
    seed = Math.floor(Math.random() * 4294967296),
    loopChance = 0.5,
    branchiness = 0.5,
    screenX = 0,
    screenY = 0,
    templates = ROOM_TEMPLATES,
    healthScale = 1,
    enemyDensity = 1,
    tileTint = null,
    tileset = null,
    lockedRooms = 0,
    caveChance = 0,
    maxCaves = 1,
    caveEnemies = "JZSB",
    bossPool = null,
    secretRooms = 0,
    fountainRooms = 0
  } = options;

  const problems = validateRoomTemplates(templates);
  if (problems.length > 0) {
    throw new Error("Bad room templates:\n" + problems.join("\n"));
  }

  const rng = createRng(seed);
  const library = templates.map(parseRoomTemplate);
  const pools = new RoomPools(library, pickBossEntry(bossPool, seed));
  const layoutOptions = { roomCount, branchiness, loopChance, lockedRooms, caveChance, maxCaves, caveEnemies };

  let layout = null;
  let built = null;
  for (let attempt = 0; attempt < 200 && layout === null; attempt++) {
    built = new LayoutAttempt(library, pools, rng, layoutOptions);
    layout = built.run();
  }
  if (layout === null) {
    throw new Error(
      "Could not fit " + roomCount + " rooms together. Try fewer rooms, or add rooms with " +
      "doors on more walls."
    );
  }

  const fountainRng = createRng(seed ^ 0xf0017);
  for (let i = 0; i < fountainRooms; i++) {
    built.addFountainRoom(fountainRng);
  }
  const secretRng = createRng(seed ^ 0x5ec2e7);
  for (let i = 0; i < secretRooms; i++) {
    built.addSecretRoom(secretRng);
  }

  const rooms = buildRooms(layout, { screenX, screenY, healthScale, enemyDensity, tileTint, tileset });
  return new Dungeon(seed, rooms);
}
