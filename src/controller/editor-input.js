// The room editor's screen as data: what is on it, what each click or key does, and the state of the
// editing session (the room, the tool, the saved rooms). No p5 drawing calls, so Jasmine can test it.
// editor-view.js draws it and editor-screen.js connects it to the mouse and the keyboard.
// Load after room-editor.js and custom-rooms.js.

const EDITOR_STATUS_FRAMES = 240; // how long a message stays on the screen
const EDITOR_GUARD_FRAMES = 240; // how long a second press may confirm throwing something away
const EDITOR_TOOLTIP_DELAY = 12; // frames the mouse rests on a button before its help shows
const EDITOR_GRID_AREA = Object.freeze({ x: 184, y: 64, w: 856, h: 600 });
const EDITOR_CATEGORY_TOP = 64;
const EDITOR_CATEGORY_ROW_STEP = 34;
const EDITOR_PALETTE_ROW_STEP = 38;
const EDITOR_PALETTE_TOP = EDITOR_CATEGORY_TOP + 3 * EDITOR_CATEGORY_ROW_STEP + 8;
const EDITOR_LIBRARY_ROWS = 14; // rooms shown at once in the library
const EDITOR_LIBRARY_ROW_HEIGHT = 34;
const EDITOR_LIBRARY_AREA = Object.freeze({ x: 184, y: 112, w: 856 });
const EDITOR_TEST_CLASSES = Object.freeze(["Fire", "Ice", "Mind"]);

function editorCategoryChars(category) {
  return category.enemyTypes
    ? EDITOR_PALETTE.filter((item) => ENEMY_CHARS[item.char] !== undefined).map((item) => item.char)
    : category.chars;
}

function editorCategoryFor(char) {
  return EDITOR_PALETTE_CATEGORIES.find((category) => editorCategoryChars(category).includes(char)) || null;
}

function editorPaletteDisabledReason(item, editor) {
  if (item.roles && !item.roles.includes(editor.role)) {
    return item.label + " is only for " + item.roles.join(" or ") + " rooms.";
  }
  if (item.char === WALL_SPIKE_TOOL && !editor.hasBallrog()) {
    return "Wall spikes need Ballrog in the room.";
  }
  return null;
}

// Every tile on the straight line between two tiles, so a fast drag leaves no gaps.
function editorLineCells(col0, row0, col1, row1) {
  const cells = [];
  const dc = Math.abs(col1 - col0);
  const dr = -Math.abs(row1 - row0);
  const stepC = col0 < col1 ? 1 : -1;
  const stepR = row0 < row1 ? 1 : -1;
  let err = dc + dr;
  let col = col0;
  let row = row0;
  for (;;) {
    cells.push({ col, row });
    if (col === col1 && row === row1) {
      return cells;
    }
    const doubled = 2 * err;
    if (doubled >= dr) {
      err += dr;
      col += stepC;
    }
    if (doubled <= dc) {
      err += dc;
      row += stepR;
    }
  }
}

class EditorSession {
  // storage is where saved rooms are kept (null when the browser blocks it). builtIns are the rooms
  // that come with the game: they can be opened as a copy but never changed.
  constructor(storage, builtIns = ROOM_TEMPLATES) {
    this.storage = storage;
    this.builtIns = builtIns;
    this.library = loadCustomRooms(storage);
    this.musicId = loadEditorMusic(storage); // what plays while editing: "editor", another track's id or "none"
    this.libraryVersion = 0;
    this.rowsCache = null;
    this.mode = "edit"; // "edit" or "library"
    this.libraryIndex = 0;
    this.paletteCategory = "terrain";
    this.selected = "#"; // the palette character being painted
    this.eraser = false;
    this.pathMode = false;
    this.pathStart = null;
    this.pathsHidden = false;
    this.hold = null;
    this.menu = null;
    this.grab = null;
    this.moving = null;
    this.nameFocused = false;
    this.nameSelected = false; // the name is all selected, so the next key replaces it
    this.message = "";
    this.messageFrames = 0;
    this.guard = null; // which throw-away action has been asked for once, and waits for a second press
    this.guardFrames = 0;
    this.lastCell = null; // the tile the current stroke touched last
    this.problemsCache = null;
    this.tipsCache = null;
    this.hoverId = null; // the widget the mouse is resting on
    this.hoverFrames = 0;
    this.open(new RoomEditor(), DUNGEON_DEFINITIONS.map(() => false), null);
    this.testLoadoutOpen = false;
    this.testClass = "Fire";
    this.testWeapon = "Fireballer";
    this.testAllSkills = true;
  }

  // Starts working on a room. savedName is the name it has in the library, or null if it is not there.
  open(editor, dungeons, savedName) {
    this.editor = editor;
    this.dungeons = dungeons.slice();
    this.savedName = savedName;
    this.mode = "edit";
    this.nameFocused = false;
    this.nameSelected = false;
    this.lastCell = null;
    this.pathMode = false;
    this.pathStart = null;
    this.cleanKey = this.currentKey();
  }

  currentKey() {
    return JSON.stringify([this.editor.toTemplate(), this.dungeons]);
  }

  // True when the room has changed since it was opened or saved.
  isDirty() {
    return this.currentKey() !== this.cleanKey;
  }

  say(text) {
    this.message = text;
    this.messageFrames = EDITOR_STATUS_FRAMES;
  }

  // Counts the message and the "press again" window down. Call once a frame.
  tick() {
    this.tickHold();
    if (this.messageFrames > 0 && --this.messageFrames === 0) {
      this.message = "";
    }
    if (this.guardFrames > 0 && --this.guardFrames === 0) {
      this.guard = null;
    }
  }

  // For something that throws work away: the first press only warns, a second press soon after does
  // it. Anything with nothing to lose goes ahead at once. Returns whether to go ahead.
  confirmed(what, loses = this.isDirty()) {
    if (!loses || this.guard === what) {
      this.guard = null;
      return true;
    }
    this.guard = what;
    this.guardFrames = EDITOR_GUARD_FRAMES;
    this.say("This room has changes that are not saved. Press again to go on without them.");
    return false;
  }

  builtInNames() {
    return this.builtIns.map((t) => t.name);
  }

  // The names this room may not use: every other room's.
  takenNames() {
    return [...this.builtInNames(), ...this.library.filter((e) => e.name !== this.savedName).map((e) => e.name)];
  }

  // The problems with the room as drawn now, as sentences.
  problems() {
    // A new room starts counting its versions again, so the cache must also know which room it is for.
    const key = this.editor.version + "|" + this.editor.name + "|" + this.libraryVersion;
    if (this.problemsCache === null || this.problemsCache.editor !== this.editor || this.problemsCache.key !== key) {
      this.problemsCache = { editor: this.editor, key, list: this.editor.problems(this.takenNames()) };
    }
    return this.problemsCache.list;
  }

  // Advice about the room that does not stop it being used (see roomTips), as sentences.
  tips() {
    const key = this.editor.version;
    if (this.tipsCache === null || this.tipsCache.editor !== this.editor || this.tipsCache.key !== key) {
      this.tipsCache = { editor: this.editor, key, list: roomTips(this.editor.toTemplate()) };
    }
    return this.tipsCache.list;
  }

  // Tells the session what the mouse is over this frame (the result of editorHit, or null). Help for
  // a button shows once the mouse has rested on it a moment.
  updateHover(hit) {
    const id = hit !== null && hit.type === "widget" ? hit.id : null;
    if (id !== this.hoverId) {
      this.hoverId = id;
      this.hoverFrames = 0;
    } else if (id !== null) {
      this.hoverFrames++;
    }
  }

  // The id of the widget whose help should show now, or null.
  tooltipId() {
    return this.hoverId !== null && this.hoverFrames >= EDITOR_TOOLTIP_DELAY ? this.hoverId : null;
  }

  // Asks to leave the editor. Returns { type: "back" } when it is fine to go.
  requestBack() {
    return this.confirmed("back") ? { type: "back" } : null;
  }
}

// The EditorSession class is written in several files to keep each one short. A helper class in each editor-session-*.js file holds
// some of the methods, and this copies them onto EditorSession with their property descriptors intact (not enumerable,
// getters and setters kept), so they behave as if written in the class.
function addEditorSessionMethods(helperClass) {
  for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(helperClass.prototype))) {
    if (name !== "constructor") {
      Object.defineProperty(EditorSession.prototype, name, descriptor);
    }
  }
}

// ---- where everything is on the screen

// Everything clickable, and where the room's grid is, for the session as it is now. Widgets are
// { id, x, y, w, h, label, ... } and the grid is { x, y, cell, cols, rows }.
function editorLayout(session) {
  const { editor } = session;
  const widgets = [];
  const add = (id, x, y, w, h, label, extra = {}) => widgets.push({ id, x, y, w, h, label, ...extra });

  add("name", 184, 10, 230, 36, editor.name, { focused: session.nameFocused });
  ROOM_ROLES.forEach((role, i) => {
    add("role:" + role, 422 + i * 46, 10, 44, 36, role === "fountain" ? "Fount" : role.charAt(0).toUpperCase() + role.slice(1), { on: editor.role === role });
  });
  add("cols-", 748, 10, 28, 36, "-");
  add("cols+", 836, 10, 28, 36, "+");
  add("rows-", 884, 10, 28, 36, "-");
  add("rows+", 972, 10, 28, 36, "+");

  EDITOR_PALETTE_CATEGORIES.forEach((category, i) => {
    add("category:" + category.id, 12 + (i % 2) * 84,
      EDITOR_CATEGORY_TOP + Math.floor(i / 2) * EDITOR_CATEGORY_ROW_STEP, 80, 28, category.label,
      { on: session.paletteCategory === category.id });
  });
  const category = EDITOR_PALETTE_CATEGORIES.find((entry) => entry.id === session.paletteCategory);
  const categoryChars = editorCategoryChars(category);
  const paletteItems = EDITOR_PALETTE.filter((item) => categoryChars.includes(item.char));
  paletteItems.forEach((item, i) => {
    const disabledReason = editorPaletteDisabledReason(item, editor);
    add("pal:" + item.char, 12 + (i % 2) * 84,
      EDITOR_PALETTE_TOP + Math.floor(i / 2) * EDITOR_PALETTE_ROW_STEP, 80, EDITOR_PALETTE_ROW_STEP, item.label,
      { char: item.char, on: !session.eraser && session.selected === item.char,
        disabled: disabledReason !== null, disabledReason });
  });
  const x = 1056;
  add("test", x, 64, 212, 44, "Play Test", { primary: true });
  add("save", x, 116, 212, 32, "Save");
  add("export", x, 154, 103, 32, "Export");
  add("export-all", x + 109, 154, 103, 32, "Export all");
  add("undo", x, 192, 103, 32, "Undo", { disabled: editor.undoStack.length === 0 });
  add("redo", x + 109, 192, 103, 32, "Redo", { disabled: editor.redoStack.length === 0 });
  add("eraser", x, 230, 103, 32, "Eraser", { on: session.eraser });
  add("clear", x + 109, 230, 103, 32, "Clear");
  add("test-loadout", x, 268, 103, 32, "Loadout");
  add("paths", x + 109, 268, 103, 32, session.pathsHidden ? "Show paths" : "Hide paths", { on: session.pathsHidden });
  add("library", x, 306, 103, 32, "Library");
  add("new", x + 109, 306, 103, 32, "New");
  DUNGEON_DEFINITIONS.forEach((definition, i) => {
    add("stage:" + i, x + (i % 2) * 109, 366 + Math.floor(i / 2) * 32, 103, 28, definition.name.replace(" Dungeon", ""),
      { on: session.dungeons[i] === true, checkbox: true });
  });
  add("music-prev", x, 620, 28, 32, "<");
  add("music", x + 32, 620, 148, 32, editorMusicName(session.musicId));
  add("music-next", x + 184, 620, 28, 32, ">");
  add("back", x, 660, 212, 32, "Back to title");

  if (session.testLoadoutOpen) {
    const modalX = 300;
    const modalY = 170;
    add("test-loadout-close", modalX + 548, modalY + 12, 88, 32, "Close");
    EDITOR_TEST_CLASSES.forEach((mageClass, i) => {
      add("test-class:" + mageClass, modalX + 24 + i * 108, modalY + 82, 100, 36, mageClass,
        { on: session.testClass === mageClass });
    });
    Object.keys(WEAPON_DEFS).forEach((weaponName, i) => {
      const weaponLabel = WEAPON_DEFS[weaponName].options.name;
      add("test-weapon:" + weaponName,
        modalX + 24 + (i % 2) * 306,
        modalY + 150 + Math.floor(i / 2) * 44,
        298, 36, weaponLabel, { on: session.testWeapon === weaponName });
    });
    add("test-all-skills", modalX + 24, modalY + 338, 298, 36, "Give all skills",
      { checkbox: true, on: session.testAllSkills });
  }

  const area = EDITOR_GRID_AREA;
  const cell = Math.max(8, Math.floor(Math.min(area.w / editor.cols, area.h / editor.rows)));
  const grid = {
    x: area.x + Math.floor((area.w - cell * editor.cols) / 2),
    y: area.y + Math.floor((area.h - cell * editor.rows) / 2),
    cell,
    cols: editor.cols,
    rows: editor.rows
  };
  return { widgets, grid };
}

function editorContains(box, x, y) {
  return x >= box.x && y >= box.y && x < box.x + box.w && y < box.y + box.h;
}

// What is at a point of the screen: { type: "widget", id }, { type: "cell", col, row } or null.
// A disabled widget is still found (the session explains why it does nothing).
function editorHit(layout, x, y) {
  const widget = layout.widgets.find((w) => editorContains(w, x, y));
  if (widget) {
    return { type: "widget", id: widget.id };
  }
  const { grid } = layout;
  const col = Math.floor((x - grid.x) / grid.cell);
  const row = Math.floor((y - grid.y) / grid.cell);
  if (x >= grid.x && y >= grid.y && col < grid.cols && row < grid.rows) {
    return { type: "cell", col, row };
  }
  return null;
}

// The library list: which rooms show (from first on) and where each row is.
function editorLibraryLayout(session) {
  const count = session.libraryRows().length;
  const first = Math.max(0, Math.min(session.libraryIndex - Math.floor(EDITOR_LIBRARY_ROWS / 2), count - EDITOR_LIBRARY_ROWS));
  const rows = [];
  for (let i = first; i < Math.min(count, first + EDITOR_LIBRARY_ROWS); i++) {
    rows.push({
      index: i,
      x: EDITOR_LIBRARY_AREA.x,
      y: EDITOR_LIBRARY_AREA.y + (i - first) * EDITOR_LIBRARY_ROW_HEIGHT,
      w: EDITOR_LIBRARY_AREA.w,
      h: EDITOR_LIBRARY_ROW_HEIGHT - 4
    });
  }
  return { first, rows, back: { x: 1056, y: 660, w: 212, h: 32 } };
}

// The library row (its index) at a point, "back" for the back button, or null.
function editorLibraryHit(session, x, y) {
  const layout = editorLibraryLayout(session);
  if (editorContains(layout.back, x, y)) {
    return "back";
  }
  const row = layout.rows.find((r) => editorContains(r, x, y));
  return row ? row.index : null;
}
