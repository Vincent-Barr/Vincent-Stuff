// Checks that the pre-made rooms are well formed, so a mistake in a drawing is reported by name and the
// specs run it on every template. No p5 drawing calls. Load after room-template-parse.js.

// Its name, drawing format, decor and role.
function checkRoomBasics(t, hasName, role, names, bad) {
  if (!hasName) {
    bad("needs a name");
  } else if (names.has(t.name)) {
    bad("the name is used by another room too");
  } else {
    names.add(t.name);
  }

  for (const problem of t.formatProblems || []) {
    bad(problem);
  }

  for (const decor of t.decor || []) {
    if (!decorFits(t.rows || [], decor)) {
      bad("the " + decor.type + " at column " + decor.col + ", row " + decor.row + " cannot go there");
    }
  }

  if (!ROOM_ROLES.includes(role)) {
    bad("role must be one of " + ROOM_ROLES.join(", "));
  }
}

// Rows of text, all one length, within the size limits. False when the other checks cannot run.
function checkRoomShape(t, bad) {
  if (!Array.isArray(t.rows) || t.rows.length === 0 || t.rows.some((r) => typeof r !== "string")) {
    bad("rows must be a list of text lines");
    return false;
  }
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  if (t.rows.some((r) => r.length !== cols)) {
    bad("every row must be the same length");
    return false;
  }
  if (cols < 8 || rows < 8 || cols > ROOM_MAX_COLS || rows > ROOM_MAX_ROWS) {
    bad("size " + cols + "x" + rows + " must be 8 to " + ROOM_MAX_COLS + " wide and 8 to " + ROOM_MAX_ROWS
      + " tall");
    return false;
  }
  return true;
}

// Only known characters. Returns how many of each special one there are, or null if one is unknown.
function countRoomChars(t, bad) {
  const unknown = new Set();
  let starts = 0;
  let keys = 0;
  let lockedChests = 0;
  let shrines = 0;
  for (const row of t.rows) {
    for (const ch of row) {
      if (ROOM_CHARS[ch] === undefined && ENEMY_CHARS[ch] === undefined && ch !== PLAYER_START_CHAR) {
        unknown.add(ch);
      }
      if (ch === PLAYER_START_CHAR) {
        starts++;
      } else if (ch === KEY_CHAR) {
        keys++;
      } else if (ch === LOCKED_CHEST_CHAR) {
        lockedChests++;
      }
      if (SHRINE_CHARS[ch] !== undefined) {
        shrines++;
      }
    }
  }
  if (unknown.size > 0) {
    bad("unknown character " + [...unknown].map((c) => '"' + c + '"').join(" "));
    return null;
  }
  if (shrines > 1) {
    bad("a room can have at most one shrine");
  }
  return { starts, keys, lockedChests };
}

// Ballrog's wall spikes.
function checkWallSpikes(t, bad) {
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  const hasBallrog = t.rows.some((row) => row.includes("R"));
  if (t.wallSpikes !== undefined) {
    if (!hasBallrog) {
      bad("wall spikes need Ballrog in the room");
    } else if (Array.isArray(t.wallSpikes) && t.wallSpikes.length === 0) {
      bad("a room with Ballrog needs at least one wall spike");
    }
    if (!Array.isArray(t.wallSpikes)) {
      bad("wallSpikes must be a list of { side, from, to } wall ranges");
    } else {
      const usedTiles = new Set();
      for (const spike of t.wallSpikes) {
        if (!spike || !["N", "E", "S", "W"].includes(spike.side)
            || !Number.isInteger(spike.from) || !Number.isInteger(spike.to)) {
          bad("wallSpikes must be a list of { side, from, to } wall ranges");
          continue;
        }
        const length = spike.side === "N" || spike.side === "S" ? cols : rows;
        if (spike.from < 0 || spike.to < spike.from || spike.to >= length) {
          bad("wall spike range is outside the room");
          continue;
        }
        for (let along = spike.from; along <= spike.to; along++) {
          const wall = spike.side === "N" ? t.rows[0][along]
            : spike.side === "S" ? t.rows[rows - 1][along]
            : spike.side === "W" ? t.rows[along][0] : t.rows[along][cols - 1];
          const key = spike.side + ":" + along;
          if (wall !== "#") {
            bad("wall spikes can only be placed on wall tiles");
          } else if (usedTiles.has(key)) {
            bad("wall spike ranges cannot overlap");
          }
          usedTiles.add(key);
        }
      }
    }
  } else if (hasBallrog) {
    bad("a room with Ballrog needs at least one wall spike");
  }
}

// The routes enemies walk.
function checkPatrolRoutes(t, bad) {
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  // Enemy routes: each is a list of { col, row } stops that starts on a pathing enemy and stays on
  // walkable tiles. The enemy walks them in turn, then back to the start.
  if (t.patrols !== undefined) {
    if (!Array.isArray(t.patrols)) {
      bad("patrols must be a list of routes");
    } else {
      const startTiles = new Set();
      t.patrols.forEach((route, n) => {
        const where = "patrol route #" + (n + 1);
        const goodStops = Array.isArray(route) && route.length >= 2
          && route.every((p) => p && Number.isInteger(p.col) && Number.isInteger(p.row));
        if (!goodStops) {
          bad(where + " must be a list of at least 2 { col, row } stops");
          return;
        }
        for (const p of route) {
          const onMap = p.col >= 0 && p.row >= 0 && p.col < cols && p.row < rows;
          if (!onMap || !isWalkableChar(t.rows[p.row][p.col])) {
            bad(where + " has a stop at column " + p.col + ", row " + p.row + " that is not on floor");
          }
        }
        if (route.some((p, i) => i > 0 && p.col === route[i - 1].col && p.row === route[i - 1].row)) {
          bad(where + " has two stops in a row on the same tile");
        }
        const first = route[0];
        const startChar = first.row >= 0 && first.row < rows ? t.rows[first.row][first.col] : undefined;
        if (!isPathingEnemyChar(startChar)) {
          bad(where + " must start on the tile of a pathing enemy");
        }
        const key = first.col + "," + first.row;
        if (startTiles.has(key)) {
          bad("two patrol routes start on the same tile, column " + first.col + ", row " + first.row);
        }
        startTiles.add(key);
      });
    }
  }
}

// The @, k and $ that go with a room's role.
function checkRoleChars(role, { starts, keys, lockedChests }, bad) {
  if (role === "start" && starts !== 1) {
    bad("a start room needs exactly one @ (it has " + starts + ")");
  }
  if (role !== "start" && starts > 0) {
    bad("only a start room can have an @");
  }
  if (role === "key" && keys !== 1) {
    bad("a key room needs exactly one k (it has " + keys + ")");
  }
  if (role !== "key" && keys > 0) {
    bad("only a key room can have a k");
  }
  if (role === "chest" && lockedChests !== 1) {
    bad("a chest room needs exactly one $ (it has " + lockedChests + ")");
  }
  if (role !== "chest" && lockedChests > 0) {
    bad("only a chest room can have a $");
  }
}

// Walls and doors around the edge.
function checkOuterRing(t, bad) {
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  // The outer ring is wall or door. Corners are always wall. Doors only go on the ring.
  let ringOk = true;
  let looseDoor = false;
  let looseExit = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = t.rows[r][c];
      const onRing = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
      const onCorner = (r === 0 || r === rows - 1) && (c === 0 || c === cols - 1);
      if (onRing && ch !== "#" && ch !== DOOR_CHAR && ch !== OVERWORLD_EXIT_CHAR && ch !== ONWARD_DOOR_CHAR) ringOk = false;
      if (onCorner && ch !== "#") ringOk = false;
      if (!onRing && ch === DOOR_CHAR) looseDoor = true;
      if (!onRing && (ch === OVERWORLD_EXIT_CHAR || ch === ONWARD_DOOR_CHAR)) looseExit = true;
    }
  }
  if (!ringOk) {
    bad("the outer ring must be all #, +, = or > (corners must be #)");
  }
  if (looseDoor) {
    bad("a + door can only go on the outer wall");
  }
  if (looseExit) {
    bad("the = way out and the > door can only go on the outer wall");
  }
}

// The + doors. Returns where they are.
function checkDoors(t, bad) {
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  // Doors: each is exactly DOOR_WIDTH tiles, with plain floor just inside, and every room
  // needs at least one.
  const runs = findDoorRuns(t.rows);
  if (runs.length === 0) {
    bad("needs at least one door (draw two + side by side on the outer wall)");
  }
  for (const run of runs) {
    const where = SIDE_LABELS[run.side] + " wall, tile " + run.start;
    if (run.length !== DOOR_WIDTH) {
      bad("the door on the " + where + " is " + run.length + " tiles wide; doors must be " + DOOR_WIDTH);
      continue;
    }
    const { inside } = doorTiles(cols, rows, run.side, run.start);
    if (inside.some((p) => t.rows[p.row][p.col] !== ".")) {
      bad("the door on the " + where + " needs plain floor (.) just inside it");
    }
  }
  return runs;
}

// The = way out to the overworld. Returns where it is.
function checkWayOut(t, role, runs, bad) {
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  // The way out to the overworld: a start room can have one (the ones in room-templates.js all
  // do, and a spec checks that), DOOR_WIDTH tiles wide, with plain floor just inside it and a
  // wall tile between it and any door. No other room can have one.
  const exits = findDoorRuns(t.rows, OVERWORLD_EXIT_CHAR);
  if (role !== "start" && exits.length > 0) {
    bad("only a start room can have a = way out to the overworld");
  }
  if (role === "start" && exits.length > 1) {
    bad("a start room can have only one way out to the overworld; it has " + exits.length);
  }
  for (const run of role === "start" ? exits : []) {
    const where = SIDE_LABELS[run.side] + " wall, tile " + run.start;
    if (run.length !== DOOR_WIDTH) {
      bad("the way out on the " + where + " is " + run.length + " tiles wide; it must be " + DOOR_WIDTH);
      continue;
    }
    const { inside } = doorTiles(cols, rows, run.side, run.start);
    if (inside.some((p) => t.rows[p.row][p.col] !== ".")) {
      bad("the way out on the " + where + " needs plain floor (.) just inside it");
    }
    const touching = runs.some((d) => d.side === run.side &&
      d.start < run.start + run.length + 1 && run.start < d.start + d.length + 1);
    if (touching) {
      bad("the way out on the " + where + " is touching a door; leave a wall tile between them");
    }
  }
  return exits;
}

// The > door to the next area.
function checkOnwardDoor(t, role, runs, exits, bad) {
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  // The door to the next area: a boss room can have one, built like a door, with plain floor
  // just inside it and a wall tile between it and any other door or way out. No other room can.
  const onward = findDoorRuns(t.rows, ONWARD_DOOR_CHAR);
  if (role !== "boss" && onward.length > 0) {
    bad("only a boss room can have a > door to the next area");
  }
  if (role === "boss" && onward.length > 1) {
    bad("a boss room can have only one > door to the next area; it has " + onward.length);
  }
  for (const run of role === "boss" ? onward : []) {
    const where = SIDE_LABELS[run.side] + " wall, tile " + run.start;
    if (run.length !== DOOR_WIDTH) {
      bad("the > door on the " + where + " is " + run.length + " tiles wide; it must be " + DOOR_WIDTH);
      continue;
    }
    const { inside } = doorTiles(cols, rows, run.side, run.start);
    if (inside.some((p) => t.rows[p.row][p.col] !== ".")) {
      bad("the > door on the " + where + " needs plain floor (.) just inside it");
    }
    const touching = runs.concat(exits).some((d) => d.side === run.side &&
      d.start < run.start + run.length + 1 && run.start < d.start + d.length + 1);
    if (touching) {
      bad("the > door on the " + where + " is touching another door; leave a wall tile between them");
    }
  }
}

// No inside wall only 1 tile thick.
function checkThinWalls(t, bad) {
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  // A # inside the room is wall sticking out of the outer wall. Its art has sloped corners,
  // so it must be at least 2 tiles thick: floor on both sides of one tile cannot be drawn.
  const isFloorSide = (r, c) => t.rows[r][c] !== "#" && t.rows[r][c] !== DOOR_CHAR && t.rows[r][c] !== OVERWORLD_EXIT_CHAR && t.rows[r][c] !== ONWARD_DOOR_CHAR;
  let thinWall = null;
  for (let r = 1; r < rows - 1 && !thinWall; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (t.rows[r][c] !== "#") continue;
      const acrossRow = isFloorSide(r, c - 1) && isFloorSide(r, c + 1);
      const acrossColumn = isFloorSide(r - 1, c) && isFloorSide(r + 1, c);
      if (acrossRow || acrossColumn) {
        thinWall = { c, r };
        break;
      }
    }
  }
  if (thinWall) {
    bad("the # at column " + thinWall.c + ", row " + thinWall.r + " is a wall only 1 tile thick; walls inside the room must be at least 2 tiles thick (use x for a 1 tile obstacle)");
  }
}

// Brambles and water can be opened with an element, so they do not cut the floor apart.
function isReachableChar(ch) {
  return ch === "t" || ch === "~" || isWalkableChar(ch);
}

// All the floor is connected.
function checkFloorReachable(t, bad) {
  const cols = t.rows[0].length;
  const rows = t.rows.length;
  // Every walkable tile must be reachable from every other one.
  let total = 0;
  let first = null;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (isReachableChar(t.rows[r][c])) {
        total++;
        first = first || { c, r };
      }
    }
  }
  if (total === 0) {
    bad("has no floor");
  } else {
    const seen = new Set([first.r * cols + first.c]);
    const stack = [first];
    while (stack.length > 0) {
      const { c, r } = stack.pop();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        if (!isReachableChar(t.rows[nr][nc]) || seen.has(nr * cols + nc)) continue;
        seen.add(nr * cols + nc);
        stack.push({ c: nc, r: nr });
      }
    }
    if (seen.size !== total) {
      bad("the floor is split into separate parts, so some of it can't be reached");
    }
  }
}

// Checks a list of templates and returns a list of problems (empty if all is well). Each
// problem starts with the room's name. Same idea as validateEnemyTypes.
function validateRoomTemplates(templates = ROOM_TEMPLATES) {
  const problems = [];
  const names = new Set();
  let normalCount = 0;

  for (const [letter, type] of Object.entries(ENEMY_CHARS)) {
    if (!ENEMY_TYPE_NAMES.includes(type)) {
      problems.push("enemy letter " + letter + " uses an enemy type that does not exist: " + type);
    }
  }

  templates.map(expandRoomTemplate).forEach((t, i) => {
    const hasName = t && typeof t.name === "string" && t.name !== "";
    const label = hasName ? t.name : "template #" + (i + 1);
    const bad = (message) => problems.push(label + ": " + message);

    const role = t.role === undefined ? "normal" : t.role;
    checkRoomBasics(t, hasName, role, names, bad);
    if (role === "normal") {
      normalCount++;
    }
    if (!checkRoomShape(t, bad)) {
      return;
    }
    const counts = countRoomChars(t, bad);
    if (counts === null) {
      return;
    }
    checkWallSpikes(t, bad);
    checkPatrolRoutes(t, bad);
    checkRoleChars(role, counts, bad);
    checkOuterRing(t, bad);
    const doors = checkDoors(t, bad);
    const exits = checkWayOut(t, role, doors, bad);
    checkOnwardDoor(t, role, doors, exits, bad);
    checkThinWalls(t, bad);
    checkFloorReachable(t, bad);
  });

  if (normalCount === 0) {
    problems.push("at least one normal room is needed");
  }
  return problems;
}
