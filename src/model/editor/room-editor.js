// The room editor's document: the room being drawn, the rules for drawing on it, and undo. It works
// on the same characters as room-templates.js (read the legend there), so what it makes is a room
// template. No p5 drawing calls, so Jasmine can test it.
// Load after template-room.js and custom-rooms.js.
//
// The rules for painting follow the validator's, so drawing rarely makes a room it would reject:
// doors are two tiles wide, go on the outer wall only, keep a wall tile between them and clear the
// floor just inside; there is one @, one k, one $, one = and one > at most; and a start, boss, key or
// chest room always keeps the pieces it needs. A change the rules do not allow is refused with a reason in
// editor.message, and the rest of the validator's checks are left to roomProblems.

const EDITOR_MIN_COLS = 8;
const EDITOR_MIN_ROWS = 8;
const EDITOR_DEFAULT_COLS = 24;
const EDITOR_DEFAULT_ROWS = 15;
const EDITOR_UNDO_LIMIT = 100;
const EDITOR_DOOR_CHARS = Object.freeze([DOOR_CHAR, OVERWORLD_EXIT_CHAR, ONWARD_DOOR_CHAR]);
const WALL_SPIKE_TOOL = "w";

const EDITOR_ENEMY_LABELS = Object.freeze({
  J: "Jelly", M: "Big Jelly", Z: "Ghoul", S: "Skulleton", B: "Bat", E: "Peeper Jr.", K: "Bouncer", T: "Spark Bark",
  L: "Blockette", P: "Shadow Wizard P", Y: "Shadow Wizard Y", G: "Shadow Wizard G", D: "Demon Knight", U: "Brass Widow",
  R: "Ballrog", A: "Rackette", O: "Bomb Bat", H: "Digger", Q: "Splash Jelly",
  V: "Guardener", I: "Radish", X: "Hypno Jelly", m: "Metal Jelly", r: "Riley", s: "Mirror Sprite", g: "Moss Wyrm", u: "WrapArtist"
});

// The groups the editor palette is split into. A category lists its tool characters, or takes
// every enemy in the palette.
const EDITOR_PALETTE_CATEGORIES = Object.freeze([
  Object.freeze({ id: "terrain", label: "Terrain", chars: Object.freeze(["#", ".", "o", "x", "%", "t", "~"]) }),
  Object.freeze({ id: "markers", label: "Markers", chars: Object.freeze(["+", "=", ">", "@"]) }),
  Object.freeze({ id: "objects", label: "Objects", chars: Object.freeze([
    "C", "*", "k", "$", "b", "q", "^", "w", "!", "F", "W", "N", "j", "y", "z"
  ]) }),
  Object.freeze({ id: "enemies", label: "Enemies", enemyTypes: true }),
  Object.freeze({ id: "decor", label: "Decor",
    chars: Object.freeze(DECOR_TYPES.map((type, i) => String.fromCharCode(0xE100 + i))) })
]);

// What can be painted, in the order of the palette. roles says which rooms may have it (all when it
// is missing). The enemies come from ENEMY_CHARS, so a new enemy letter shows up here on its own.
const EDITOR_PALETTE = Object.freeze([
  { char: "#", label: "Wall" },
  { char: ".", label: "Floor" },
  { char: "o", label: "Pit" },
  { char: "x", label: "Short block" },
  { char: "%", label: "Tall block" },
  { char: "t", label: "Bramble" },
  { char: "~", label: "Water" },
  { char: DOOR_CHAR, label: "Door" },
  { char: OVERWORLD_EXIT_CHAR, label: "Overworld exit", roles: ["start"] },
  { char: ONWARD_DOOR_CHAR, label: "Next area", roles: ["boss"] },
  { char: PLAYER_START_CHAR, label: "Player", roles: ["start"] },
  { char: CHEST_CHAR, label: "Chest" },
  { char: KEY_CHAR, label: "Key", roles: ["key"] },
  { char: LOCKED_CHEST_CHAR, label: "Locked chest", roles: ["chest"] },
  { char: PRIZE_BOX_CHAR, label: "Prize box" },
  { char: "b", label: "Barrel" },
  { char: "q", label: "Powder keg" },
  { char: "^", label: "Spikes" },
  { char: WALL_SPIKE_TOOL, label: "Wall spike" },
  { char: "!", label: "Fire trap" },
  { char: "F", label: SHRINES.fury.label },
  { char: "W", label: SHRINES.swiftness.label },
  { char: "N", label: SHRINES.renewal.label },
  ...Object.keys(ENEMY_CHARS).map((char) => ({ char, label: EDITOR_ENEMY_LABELS[char] || ENEMY_CHARS[char] })),
  { char: "j", label: "Juice fount" },
  { char: "y", label: "Fury fount" },
  { char: "z", label: "Swift fount" },
  ...DECOR_TYPES.map((type, i) => ({
    char: String.fromCharCode(0xE100 + i), decor: type, label: type.charAt(0).toUpperCase() + type.slice(1)
  }))
].map((item) => Object.freeze(item)));

function groupWallSpikeTiles(tiles) {
  const ranges = [];
  for (const side of ["N", "E", "S", "W"]) {
    const along = side === "N" || side === "S"
      ? tiles.filter((tile) => tile.side === side).map((tile) => tile.col)
      : tiles.filter((tile) => tile.side === side).map((tile) => tile.row);
    const positions = [...new Set(along)].sort((a, b) => a - b);
    let from = null;
    let to = null;
    for (const position of positions) {
      if (from === null) {
        from = position;
        to = position;
      } else if (position === to + 1) {
        to = position;
      } else {
        ranges.push({ side, from, to });
        from = position;
        to = position;
      }
    }
    if (from !== null) {
      ranges.push({ side, from, to });
    }
  }
  return ranges;
}

function editorPaletteItem(char) {
  return EDITOR_PALETTE.find((item) => item.char === char) || null;
}

function editorPlacementFootprint(char) {
  const type = ENEMY_TYPES[ENEMY_CHARS[char]];
  if (!type) {
    return { cols: 1, rows: 1 };
  }
  return {
    cols: Math.ceil(type.length / TILE_SIZE),
    rows: Math.ceil(type.width / TILE_SIZE)
  };
}

function isDoorChar(char) {
  return EDITOR_DOOR_CHARS.includes(char);
}

class RoomEditor {
  // template is a room template to start from (copied), or null for a new room.
  constructor(template = null) {
    this.version = 0; // goes up with every change, so a view or a cache can tell
    this.message = ""; // why the last change was refused
    this.undoStack = [];
    this.redoStack = [];
    this.pending = null; // the room as it was when the current edit began
    if (template === null) {
      this.makeBlank("normal", EDITOR_DEFAULT_COLS, EDITOR_DEFAULT_ROWS);
    } else {
      this.load(template);
    }
  }

  get cols() {
    return this.grid[0].length;
  }

  get rows() {
    return this.grid.length;
  }

  load(template) {
    this.name = template.name;
    this.role = template.role || "normal";
    this.grid = template.rows.map((row) => [...row]);
    this.patrols = (template.patrols || []).map((route) => route.map((stop) => ({ col: stop.col, row: stop.row })));
    this.wallSpikes = Array.isArray(template.wallSpikes)
      ? template.wallSpikes.map((spike) => ({ ...spike }))
      : undefined;
    this.decor = (template.decor || []).map((d) => ({ ...d }));
    this.tall = template.tall;
    this.undoStack = [];
    this.redoStack = [];
    this.pending = null;
    this.version++;
  }

  // A new room: a wall all round, bare floor, and the pieces its role needs.
  makeBlank(role, cols, rows) {
    this.name = "new-room";
    this.role = role;
    this.patrols = [];
    this.wallSpikes = undefined;
    this.decor = [];
    this.tall = undefined;
    this.grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) =>
      r === 0 || c === 0 || r === rows - 1 || c === cols - 1 ? "#" : "."));
    const middle = Math.floor(rows / 2) - 1;
    this.placeDoor(cols - 1, middle, DOOR_CHAR);
    if (role !== "start") {
      this.placeDoor(0, middle, DOOR_CHAR);
    }
    if (role === "boss") {
      this.grid[Math.floor(rows / 2)][Math.floor(cols / 2)] = "D";
    }
    this.ensureRolePieces(); // a key room's k, a chest room's $, a start room's @ and way out
    this.undoStack = [];
    this.redoStack = [];
    this.pending = null;
    this.message = "";
    this.version++;
  }

  inBounds(col, row) {
    return col >= 0 && row >= 0 && col < this.cols && row < this.rows;
  }

  isBorder(col, row) {
    return col === 0 || row === 0 || col === this.cols - 1 || row === this.rows - 1;
  }

  hasBallrog() {
    return this.grid.some((row) => row.includes("R"));
  }

  cellAt(col, row) {
    return this.inBounds(col, row) ? this.grid[row][col] : null;
  }

  rowsText() {
    return this.grid.map((row) => row.join(""));
  }

  // Remembers a refusal and returns false, so a rule can refuse in one line.
  refuse(message) {
    this.message = message;
    return false;
  }

  // Makes the room this many tiles wide and tall (within what a room may be). Tiles inside and doors
  // keep their place counted from the top left corner.
  setSize(cols, rows) {
    cols = Math.max(EDITOR_MIN_COLS, Math.min(ROOM_MAX_COLS, Math.round(cols)));
    rows = Math.max(EDITOR_MIN_ROWS, Math.min(ROOM_MAX_ROWS, Math.round(rows)));
    if (cols === this.cols && rows === this.rows) {
      return false;
    }
    return this.edit(() => {
      const old = this.grid;
      const oldCols = this.cols;
      const oldRows = this.rows;
      const next = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) =>
        r === 0 || c === 0 || r === rows - 1 || c === cols - 1 ? "#" : "."));
      for (let r = 1; r < rows - 1 && r < oldRows - 1; r++) {
        for (let c = 1; c < cols - 1 && c < oldCols - 1; c++) {
          next[r][c] = old[r][c];
        }
      }
      for (let c = 1; c < cols - 1 && c < oldCols - 1; c++) {
        next[0][c] = old[0][c];
        next[rows - 1][c] = old[oldRows - 1][c];
      }
      for (let r = 1; r < rows - 1 && r < oldRows - 1; r++) {
        next[r][0] = old[r][0];
        next[r][cols - 1] = old[r][oldCols - 1];
      }
      this.grid = next;
      this.fixDoors();
      this.fixWallSpikes();
      this.ensureRolePieces();
      this.version++;
      return true;
    });
  }

  // Empties the room: bare floor inside, and the doors and the pieces its role needs stay.
  clear() {
    return this.edit(() => {
      for (let r = 1; r < this.rows - 1; r++) {
        for (let c = 1; c < this.cols - 1; c++) {
          this.grid[r][c] = ".";
        }
      }
      this.patrols = [];
      this.wallSpikes = undefined;
      this.decor = [];
      this.ensureRolePieces();
      this.version++;
      return true;
    });
  }

  setName(name) {
    this.name = name;
    this.version++;
  }

  // The enemy routes that still make sense: each starts on a pathing enemy and stops on walkable tiles.
  validPatrols() {
    return this.patrols.filter((route) => route.length >= 2
      && isPathingEnemyChar(this.cellAt(route[0].col, route[0].row))
      && route.every((stop) => {
        const char = this.cellAt(stop.col, stop.row);
        return char !== null && isWalkableChar(char);
      }));
  }

  // The room as a template, in the shape of room-templates.js.
  toTemplate() {
    const template = { name: this.name, role: this.role, rows: this.rowsText() };
    if (this.hasBallrog() && this.wallSpikes !== undefined) {
      template.wallSpikes = this.wallSpikes.map((spike) => ({ ...spike }));
    }
    const patrols = this.validPatrols();
    if (patrols.length > 0) {
      template.patrols = patrols.map((route) => route.map((stop) => ({ col: stop.col, row: stop.row })));
    }
    const decor = this.validDecor();
    if (decor.length > 0) {
      template.decor = decor.map((d) => ({ ...d }));
    }
    if (this.tall !== undefined) {
      template.tall = this.tall;
    }
    return template;
  }

  // The decorations that still fit where they are.
  validDecor() {
    return this.decor.filter((d) => decorFits(this.grid, d));
  }

  problems(takenNames = []) {
    return roomProblems(this.toTemplate(), takenNames);
  }
}

// The RoomEditor class is written in several files to keep each one short. A helper class in each room-editor-*.js file holds
// some of the methods, and this copies them onto RoomEditor with their property descriptors intact (not enumerable,
// getters and setters kept), so they behave as if written in the class.
function addRoomEditorMethods(helperClass) {
  for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(helperClass.prototype))) {
    if (name !== "constructor") {
      Object.defineProperty(RoomEditor.prototype, name, descriptor);
    }
  }
}

// The room for Play Test: a real room made from the template, with the player standing where the @
// is, or else just inside the first door. It has no neighbors, so its doors stay shut. A key room
// has its key lying where the k is and a chest room its locked chest where the $ is, in red (a
// dungeon gives them their colors, see dungeon-locks.js). x and y are where it sits in the world.
// The template must be a good one (see roomProblems).
function buildEditorTestRoom(template, x, y) {
  const parsed = parseRoomTemplate(template);
  if (!parsed.player) {
    const door = parsed.doors[0];
    const inside = door ? doorTiles(parsed.cols, parsed.rows, door.side, door.start).inside[0] : null;
    parsed.player = inside || { col: Math.floor(parsed.cols / 2), row: Math.floor(parsed.rows / 2) };
  }
  const room = new TemplateRoom(x, y, parsed);
  addChestAtSpot(room, "red");
  addKeyAtSpot(room, "red");
  return room;
}
