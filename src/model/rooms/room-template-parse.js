// Turns the text drawings of room-templates.js into room templates: finds the doors and the trap strips,
// and checks nothing. No p5 drawing calls. Load after room-chars.js.

// Finds every run of + (or of another character, such as the = of the overworld exit) along the
// four outer walls. Returns a list of
//   { side, start, length }
// where start is the tile number along the wall (the column for N and S, the row for E and W)
// where the run begins. The character anywhere else is ignored here; the validator reports it.
function findDoorRuns(text, doorChar = DOOR_CHAR) {
  const rows = text.length;
  const cols = text[0].length;
  const runs = [];
  const scan = (side, length, charAt) => {
    let start = null;
    for (let i = 0; i <= length; i++) {
      const isDoor = i < length && charAt(i) === doorChar;
      if (isDoor && start === null) {
        start = i;
      } else if (!isDoor && start !== null) {
        runs.push({ side, start, length: i - start });
        start = null;
      }
    }
  };
  scan("N", cols, (i) => text[0][i]);
  scan("E", rows, (i) => text[i][cols - 1]);
  scan("S", cols, (i) => text[rows - 1][i]);
  scan("W", rows, (i) => text[i][0]);
  return runs;
}

// The tiles of a door: its wall tiles and the tiles just inside them, as { col, row }.
function doorTiles(cols, rows, side, start) {
  const wall = [];
  const inside = [];
  for (let i = 0; i < DOOR_WIDTH; i++) {
    const along = start + i;
    if (side === "N") {
      wall.push({ col: along, row: 0 });
      inside.push({ col: along, row: 1 });
    } else if (side === "S") {
      wall.push({ col: along, row: rows - 1 });
      inside.push({ col: along, row: rows - 2 });
    } else if (side === "W") {
      wall.push({ col: 0, row: along });
      inside.push({ col: 1, row: along });
    } else {
      wall.push({ col: cols - 1, row: along });
      inside.push({ col: cols - 2, row: along });
    }
  }
  return { wall, inside };
}

function groupTrapCells(cells) {
  const remaining = new Map(cells.map((cell) => [cell.col + "," + cell.row, cell]));
  const traps = [];
  const ordered = cells.slice().sort((a, b) => a.row - b.row || a.col - b.col);
  for (const start of ordered) {
    const startKey = start.col + "," + start.row;
    if (!remaining.has(startKey)) {
      continue;
    }
    const queue = [remaining.get(startKey)];
    remaining.delete(startKey);
    const tiles = [];
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i];
      tiles.push({ col: cell.col, row: cell.row });
      for (const [dc, dr] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const key = (cell.col + dc) + "," + (cell.row + dr);
        const next = remaining.get(key);
        if (next && next.kind === cell.kind) {
          remaining.delete(key);
          queue.push(next);
        }
      }
    }
    traps.push(makeTrap(start.kind, tiles, 0));
  }
  return traps;
}

// Turns template.wallSpikes ([{ side, from, to }], tile numbers along that outer wall, both ends
// included) into one { side, col, row } per spiked wall tile.
function parseWallSpikes(template) {
  if (!template.rows.some((row) => row.includes("R"))) {
    return [];
  }
  const lastCol = template.rows[0].length - 1;
  const lastRow = template.rows.length - 1;
  const tiles = [];
  const configuredSpikes = Array.isArray(template.wallSpikes) ? template.wallSpikes : [];
  for (const { side, from, to } of configuredSpikes) {
    for (let i = from; i <= to; i++) {
      tiles.push({
        side,
        col: side === "W" ? 0 : side === "E" ? lastCol : i,
        row: side === "N" ? 0 : side === "S" ? lastRow : i
      });
    }
  }
  return tiles;
}

// Reads one template into the shape the generator and TemplateRoom use:
//   { name, role, text, cols, rows, grid, spawns, player, doors, overworldExit }
//   grid    tile types, row by row (doors are walls until opened)
//   spawns  [{ type, col, row }] one per enemy letter. A pathing enemy with a route (see
//           template.patrols) also has patrol: a list of { dx, dy } tile offsets from its own tile
//   player  { col, row } where @ is, or null
//   chests  [{ col, row }] one per C
//   traps   [{ kind, tiles, offset }] connected trap strips
//   shrine  { kind, col, row } or null
//   keySpot        { col, row } where the k is (the key goes there), or null
//   chestSpot      { col, row } where the $ is (the locked chest goes there), or null
//   doors   [{ index, side, start, tiles: [{col, row}, ...] }] one per drawn door
//   overworldExit  { side, start, tiles, inside } for the = way out (tiles in the wall, inside the two
//           floor tiles next to them), or null
//   onwardDoor     the same for the > door to the next area, or null
// Assumes the template already passed validateRoomTemplates.
function parseRoomTemplate(source) {
  const template = expandRoomTemplate(source);
  const text = template.rows;
  const parsed = {
    name: template.name,
    role: template.role || "normal",
    tall: template.tall,
    mapColor: template.mapColor || null, // the room's color on the dungeon map, or null for its role's
    text,
    cols: text[0].length,
    rows: text.length,
    grid: [],
    spawns: [],
    traps: [],
    shrine: null,
    player: null,
    chests: [],
    smallBerries: [],
    prizeBoxes: [],
    fountains: [],
    keySpot: null,
    chestSpot: null,
    doors: [],
    overworldExit: null,
    onwardDoor: null,
    wallSpikes: parseWallSpikes(template)
  };
  const trapCells = [];
  for (let row = 0; row < parsed.rows; row++) {
    const tiles = [];
    for (let col = 0; col < parsed.cols; col++) {
      const ch = text[row][col];
      if (ENEMY_CHARS[ch] !== undefined) {
        parsed.spawns.push({ type: ENEMY_CHARS[ch], col, row });
        tiles.push(TILE.FLOOR);
      } else if (ch === PLAYER_START_CHAR) {
        parsed.player = { col, row };
        tiles.push(TILE.FLOOR);
      } else if (TRAP_CHARS[ch] !== undefined) {
        trapCells.push({ kind: TRAP_CHARS[ch], col, row });
        tiles.push(TILE.FLOOR);
      } else if (SHRINE_CHARS[ch] !== undefined) {
        parsed.shrine = { kind: SHRINE_CHARS[ch], col, row };
        tiles.push(TILE.FLOOR);
      } else {
        if (ch === CHEST_CHAR) {
          parsed.chests.push({ col, row });
        } else if (FOUNTAIN_CHARS[ch]) {
          parsed.fountains.push({ col, row, drink: FOUNTAIN_CHARS[ch] });
        } else if (ch === SMALL_BERRY_CHAR) {
          parsed.smallBerries.push({ col, row });
        } else if (ch === PRIZE_BOX_CHAR) {
          parsed.prizeBoxes.push({ col, row });
        } else if (ch === KEY_CHAR) {
          parsed.keySpot = { col, row };
        } else if (ch === LOCKED_CHEST_CHAR) {
          parsed.chestSpot = { col, row };
        }
        tiles.push(ROOM_CHARS[ch]);
      }
    }
    parsed.grid.push(tiles);
  }
  parsed.traps = groupTrapCells(trapCells);
  parsed.decor = (template.decor || []).map((decor) => ({ ...decor }));
  for (const flier of template.airborne || []) { // over a pit: the tile stays a pit
    parsed.spawns.push({ type: flier.type, col: flier.col, row: flier.row });
  }
  // A route starts on the tile of the enemy that walks it. Its stops become offsets from that tile.
  for (const route of template.patrols || []) {
    const spawn = parsed.spawns.find((s) => s.col === route[0].col && s.row === route[0].row);
    if (spawn) {
      spawn.patrol = route.map((stop) => ({ dx: stop.col - route[0].col, dy: stop.row - route[0].row }));
    }
  }
  findDoorRuns(text).forEach((run, index) => {
    parsed.doors.push({
      index,
      side: run.side,
      start: run.start,
      tiles: doorTiles(parsed.cols, parsed.rows, run.side, run.start).wall
    });
  });
  const exitRun = findDoorRuns(text, OVERWORLD_EXIT_CHAR)[0];
  if (exitRun) {
    const { wall, inside } = doorTiles(parsed.cols, parsed.rows, exitRun.side, exitRun.start);
    parsed.overworldExit = { side: exitRun.side, start: exitRun.start, tiles: wall, inside };
  }
  const onwardRun = findDoorRuns(text, ONWARD_DOOR_CHAR)[0];
  if (onwardRun) {
    const { wall, inside } = doorTiles(parsed.cols, parsed.rows, onwardRun.side, onwardRun.start);
    parsed.onwardDoor = { side: onwardRun.side, start: onwardRun.start, tiles: wall, inside };
  }
  return parsed;
}
