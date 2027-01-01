// Builds each overworld from a plan and a seed: several sections, each a scrolling room, joined by
// gaps in their walls. The plan says which section every facility is in; the seed decides where in
// the section it goes, the shape of the edges and the scenery. NPCs, dialogue and houses come from
// the overworld's own template. No p5 drawing calls.
// Load after overworld.js (it uses these functions only once a game is running).

const SECTION_COLS = 56;
const SECTION_ROWS = 36;
const SECTION_GAP = 4; // tiles wide, in the middle of the shared edge

// at: the section's place on a grid; neighbors on the grid are joined. entrances: which of the
// level's dungeons (in dungeonsForLevel order). camp: NPCs that stand together. The first section
// is where the player arrives.
const OVERWORLD_PLANS = Object.freeze([
  [
    { at: [1, 1], camp: ["Mentor", "Tinkerer", "Keeper"], npcs: ["Wanderer"] },
    { at: [1, 0], entrances: [0], npcs: ["Scout"] },
    { at: [0, 1], houses: ["1", "2"] },
    { at: [2, 1], houses: ["3"], npcs: ["Gardener"] }
  ],
  [
    { at: [1, 1], camp: ["Mentor", "Tinkerer", "Keeper"], npcs: ["Herbalist"] },
    { at: [0, 1], entrances: [0], npcs: ["Harvester"] },
    { at: [1, 0], entrances: [1] },
    { at: [2, 1], entrances: [2], npcs: ["Pilgrim"] },
    { at: [1, 2], houses: ["1", "2"] }
  ],
  [
    { at: [1, 1], camp: ["Mentor", "Tinkerer", "Keeper"], npcs: ["Veteran"] },
    { at: [0, 1], entrances: [0], houses: ["3"] },
    { at: [1, 0], entrances: [1], npcs: ["Traveler"] },
    { at: [2, 1], entrances: [2], npcs: ["Hermit"] },
    { at: [1, 2], houses: ["1", "2"] }
  ]
]);

const GRID_SIDES = Object.freeze({ N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] });
const OPPOSITE_SIDE = Object.freeze({ N: "S", S: "N", W: "E", E: "W" });

// The outlines a section's clearing can have. Each says whether a tile is inside it, with x and y
// running from -1 to 1 across the section.
const SECTION_SHAPES = Object.freeze({
  rectangle: () => true,
  // a true circle, as wide as the section is tall
  circle: (x, y) => (x * SECTION_COLS / SECTION_ROWS) ** 2 + y ** 2 <= 1,
  oval: (x, y) => x ** 2 + y ** 2 <= 1,
  octagon: (x, y) => Math.abs(x) + Math.abs(y) <= 1.45,
  cross: (x, y) => Math.abs(x) <= 0.5 || Math.abs(y) <= 0.5,
  clover: (x, y) => [-1, 1].some((i) => [-1, 1].some((j) => (x - i * 0.36) ** 2 + (y - j * 0.34) ** 2 <= 0.4))
});

// Draws one section. Returns { template, player, entranceIds }, or null when the facilities did not
// fit this time.
function drawOverworldSection(base, part, sides, isStart, rng, shape = "rectangle") {
  const cols = SECTION_COLS;
  const rows = SECTION_ROWS;
  const map = Array.from({ length: rows }, () => Array(cols).fill("."));
  const fill = (x, y, w, h, ch) => {
    for (let r = y; r < y + h; r++) {
      for (let c = x; c < x + w; c++) map[r][c] = ch;
    }
  };

  // ragged forest edges, 2 to 4 tiles deep
  const edge = (length) => {
    let depth = 3;
    return Array.from({ length }, (_, i) => {
      if (i % 3 === 0) depth = Math.max(2, Math.min(4, depth + randInt(-1, 1, rng)));
      return depth;
    });
  };
  const top = edge(cols), bottom = edge(cols), left = edge(rows), right = edge(rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r < top[c] || r >= rows - bottom[c] || c < left[r] || c >= cols - right[r]) map[r][c] = "#";
    }
  }

  // forest outside the shape
  const inside = SECTION_SHAPES[shape];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!inside((c + 0.5) / cols * 2 - 1, (r + 0.5) / rows * 2 - 1)) map[r][c] = "#";
    }
  }

  // The ways to the neighboring sections. Each is a path in from the edge, as long as it takes to
  // reach the clearing, with clear ground in front of it.
  const taken = [];
  const midCol = (cols - SECTION_GAP) / 2;
  const midRow = (rows - SECTION_GAP) / 2;
  const strips = {
    N: (depth) => [midCol, 0, SECTION_GAP, depth], S: (depth) => [midCol, rows - depth, SECTION_GAP, depth],
    W: (depth) => [0, midRow, depth, SECTION_GAP], E: (depth) => [cols - depth, midRow, depth, SECTION_GAP]
  };
  const reached = ([x, y, w, h], side) => {
    const line = side === "N" ? map[y + h - 1].slice(x, x + w) : side === "S" ? map[y].slice(x, x + w)
      : map.slice(y, y + h).map((row) => row[side === "W" ? x + w - 1 : x]);
    return line.every((ch) => ch === ".");
  };
  for (const side of sides) {
    let depth = 5;
    while (!reached(strips[side](depth), side)) depth++;
    const [x, y, w, h] = strips[side](depth + 2);
    fill(x, y, w, h, ".");
    taken.push({ x, y, w, h });
  }

  const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const reserve = (w, h) => {
    for (let tries = 0; tries < 300; tries++) {
      const spot = { x: randInt(5, cols - 5 - w, rng), y: randInt(5, rows - 5 - h, rng), w, h };
      const clear = map.slice(spot.y, spot.y + h).every((row) => row.slice(spot.x, spot.x + w).every((ch) => ch === "."));
      if (clear && !taken.some((other) => overlaps(spot, other))) {
        taken.push(spot);
        return spot;
      }
    }
    return null;
  };

  const npcs = [];
  const place = (name, col, row) => {
    const npc = base.npcs.find((n) => n.name === name);
    if (npc) npcs.push({ ...npc, col, row });
  };
  const entranceIds = [];
  for (const id of part.entrances || []) {
    const spot = reserve(14, 10);
    if (!spot) return null;
    fill(spot.x + 2, spot.y + 1, 10, 6, "x");
    fill(spot.x + 6, spot.y + 5, 2, 2, "D");
    entranceIds.push(id);
  }
  for (const id of part.houses || []) {
    const spot = reserve(11, 9);
    if (!spot) return null;
    fill(spot.x + 2, spot.y + 1, 7, 5, "h");
    fill(spot.x + 4, spot.y + 5, 2, 1, id);
  }
  if (part.camp) {
    const spot = reserve(11, 9);
    if (!spot) return null;
    part.camp.forEach((name, i) => place(name, spot.x + 2 + i * 3, spot.y + 3 + (i % 2) * 2));
  }
  for (const name of part.npcs || []) {
    const spot = reserve(7, 7);
    if (!spot) return null;
    place(name, spot.x + 3, spot.y + 3);
  }
  const home = reserve(5, 5);
  if (!home) return null;
  const player = { col: home.x + 2, row: home.y + 2 };
  if (isStart) map[player.row][player.col] = PLAYER_START_CHAR;

  // Groves and rocks. Each keeps two clear tiles around it, so none can wall anything off.
  for (let i = 0, wanted = randInt(14, 22, rng); i < wanted; i++) {
    const w = randInt(2, 4, rng), h = randInt(2, 3, rng);
    const spot = reserve(w + 2, h + 2);
    if (spot) fill(spot.x + 1, spot.y + 1, w, h, "x");
  }

  // any pocket the ragged edges closed off becomes forest
  const open = (ch) => ch !== "#" && ch !== "x" && ch !== "h";
  const seen = new Set([player.row * cols + player.col]);
  const stack = [[player.col, player.row]];
  while (stack.length > 0) {
    const [c, r] = stack.pop();
    for (const [dc, dr] of Object.values(GRID_SIDES)) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      if (seen.has(nr * cols + nc) || !open(map[nr][nc])) continue;
      seen.add(nr * cols + nc);
      stack.push([nc, nr]);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (map[r][c] === "." && !seen.has(r * cols + c)) map[r][c] = "#";
    }
  }

  const template = {
    name: base.name,
    theme: base.theme,
    rows: map.map((row) => row.join("")),
    npcs,
    houses: base.houses.filter((h) => (part.houses || []).includes(h.id))
  };
  return { template, player, entranceIds };
}

// The sections of one overworld, in the plan's order: [{ template, player, entranceIds, links }],
// where links maps a side ("N", "S", "W", "E") to the index of the section that way. Same seed and
// stage, same overworld.
function generateOverworldSections(base, plan, seed, stage) {
  const rng = createRng((seed + 7919 * (stage + 1)) >>> 0);
  // Every overworld gets a circle and a rectangle, and no two of its sections look alike.
  const others = shuffled(["oval", "octagon", "cross", "clover"], rng);
  const shapes = shuffled(["circle", "rectangle", ...others.slice(0, plan.length - 2)], rng);
  return plan.map((part, index) => {
    const links = {};
    for (const [side, [dc, dr]] of Object.entries(GRID_SIDES)) {
      const other = plan.findIndex((p) => p.at[0] === part.at[0] + dc && p.at[1] === part.at[1] + dr);
      if (other >= 0) links[side] = other;
    }
    for (let tries = 0; tries < 100; tries++) {
      // a shape that will not hold everything gives way to the rectangle, which always has room
      const shape = tries < 60 ? shapes[index] : "rectangle";
      const drawn = drawOverworldSection(base, part, Object.keys(links), index === 0, rng, shape);
      if (drawn) return { ...drawn, links, shape };
    }
    throw new Error(base.name + ": section " + index + " has more in it than fits");
  });
}

// One overworld as linked Overworld rooms. Returns the section the player arrives in; all of them
// are in its area.sections.
function createOverworldArea(base, stage, seed, screenX, screenY) {
  const drawn = generateOverworldSections(base, OVERWORLD_PLANS[stage], seed, stage);
  const area = { seed, sections: [] };
  area.sections = drawn.map((section, index) => {
    const parsed = parseOverworldTemplate(section.template);
    parsed.player = section.player;
    // entrances are found left to right, top to bottom; number them by the dungeon they lead to
    parsed.entrances.forEach((entrance, i) => { entrance.id = section.entranceIds[i]; });
    const room = new Overworld(0, 0, { template: parsed, index: stage, screenX, screenY });
    room.sectionGroup = area; // not room.area, which is a dungeon's lighting theme
    room.sectionIndex = index;
    room.links = section.links;
    return room;
  });
  return area.sections[0];
}

// Every section of every overworld in the list a run holds.
function allOverworldSections(overworlds) {
  return overworlds.flatMap((o) => (o.sectionGroup ? o.sectionGroup.sections : [o]));
}

// Which of its level's dungeons an entrance leads to.
function entrancePosition(overworld, entrance) {
  if (overworld.sectionGroup) return entrance.id;
  return Math.max(0, entrancesLeftToRight(overworld).findIndex((e) => e.id === entrance.id));
}
