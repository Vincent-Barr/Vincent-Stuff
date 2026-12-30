// The rooms made in the room editor: how they are kept in the browser, checked, turned into text
// for room-templates.js, and handed to the dungeons. No p5 drawing calls, so Jasmine can test it.
// Load after template-room.js, room-templates.js and dungeon-definitions.js.
//
// A saved room is its template (name, role, rows and maybe patrols or wall spikes, see
// room-templates.js) plus dungeons: one true or false for each dungeon (at most one is true), saying whether that dungeon
// may use the room.

const CUSTOM_ROOMS_KEY = "mageQuest.customRooms";
const ROOM_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{0,29}$/;

// What someone typed as a room name, made into one that is allowed: lower case, spaces and
// underscores become hyphens, and anything else is dropped.
function cleanRoomName(text) {
  return String(text)
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/^-+/, "")
    .slice(0, 30);
}

// The problems with a room, as sentences for the editor to show (an empty list means the room is
// good to use). takenNames are the names of the other rooms, which this one may not share.
function roomProblems(template, takenNames = []) {
  const problems = [];
  const name = template && typeof template.name === "string" ? template.name : "";
  if (!ROOM_NAME_PATTERN.test(name)) {
    problems.push("The name must be 1 to 30 lowercase letters, digits or hyphens.");
  } else if (takenNames.includes(name)) {
    problems.push("Another room is already called " + name + ".");
  }
  try {
    const label = name !== "" ? name : "template #1";
    for (const found of validateRoomTemplates([template])) {
      const text = found.startsWith(label + ": ") ? found.slice(label.length + 2) : found;
      // Checked for the whole list of rooms, not this one; the name is reported above.
      if (text === "needs a name" || text === "at least one normal room is needed") {
        continue;
      }
      problems.push(text.charAt(0).toUpperCase() + text.slice(1) + (text.endsWith(".") ? "" : "."));
    }
    const text = template.rows.join("");
    if (template.role === "start" && !text.includes(OVERWORLD_EXIT_CHAR)) {
      problems.push("A start room needs a = way out to the overworld.");
    }
    if (template.role === "boss" && !text.includes(ONWARD_DOOR_CHAR)) {
      problems.push("A boss room needs a > door to the next area.");
    }
  } catch (error) {
    problems.push("The room is damaged and cannot be checked.");
  }
  return problems;
}

// The plain template inside a saved room, a copy that is safe to change.
function customRoomTemplate(entry) {
  const template = { name: entry.name, role: entry.role, rows: entry.rows.slice() };
  if (Array.isArray(entry.patrols) && entry.patrols.length > 0) {
    template.patrols = entry.patrols.map((route) => route.map((stop) => ({ col: stop.col, row: stop.row })));
  }
  if (Array.isArray(entry.airborne) && entry.airborne.length > 0) {
    template.airborne = entry.airborne.map((thing) => ({ ...thing }));
  }
  if (Array.isArray(entry.decor) && entry.decor.length > 0) {
    template.decor = entry.decor.map((d) => ({ ...d }));
  }
  if (typeof entry.tall === "boolean") {
    template.tall = entry.tall;
  }
  if (Array.isArray(entry.wallSpikes)) {
    template.wallSpikes = entry.wallSpikes.map((spike) => ({ ...spike }));
  }
  return template;
}

// Rooms saved before there were chest rooms used 1, 2 and 3 for red, blue and green locked chests.
// A chest room has one locked chest (a $) whose color the dungeon gives, so in a normal room the
// first of them becomes the $ (and the room a chest room) and any others become floor. In any other
// kind of room they all become floor, since only a chest room may have one.
function migrateLockedChests(entry) {
  if (!entry.rows.some((row) => /[123]/.test(row))) {
    return;
  }
  const becomesChestRoom = entry.role === "normal" || entry.role === "chest";
  let found = false;
  entry.rows = entry.rows.map((row) => row.replace(/[123]/g, () => {
    if (!becomesChestRoom || found) {
      return ".";
    }
    found = true;
    return LOCKED_CHEST_CHAR;
  }));
  if (entry.role === "normal") {
    entry.role = "chest";
  }
}

// The rooms saved in storage, or an empty list when there are none, storage is blocked (null) or
// what is in it cannot be read. A damaged room is left out and the rest are kept.
function loadCustomRooms(storage) {
  if (!storage) {
    return [];
  }
  let data;
  try {
    data = JSON.parse(storage.getItem(CUSTOM_ROOMS_KEY));
  } catch (error) {
    return [];
  }
  if (!data || !Array.isArray(data.rooms)) {
    return [];
  }
  const rooms = [];
  for (const stored of data.rooms) {
    let saved;
    try {
      saved = expandRoomTemplate(stored); // rooms saved in the rows form come through unchanged
    } catch (error) {
      continue;
    }
    const readable = saved && typeof saved.name === "string" && ROOM_ROLES.includes(saved.role)
      && Array.isArray(saved.rows) && saved.rows.length > 0 && saved.rows.every((row) => typeof row === "string");
    if (!readable) {
      continue;
    }
    const entry = customRoomTemplate(saved);
    migrateLockedChests(entry);
    // Rooms saved before this ticked whole levels, so each of that level's dungeons gets the tick.
    // A room belongs to one dungeon, so one saved with several keeps the first.
    const ticks = DUNGEON_DEFINITIONS.map((definition, i) => (Array.isArray(saved.dungeons)
      ? saved.dungeons[i] === true
      : Array.isArray(saved.stages) && saved.stages[definition.level] === true));
    entry.dungeons = ticks.map((on, i) => on && ticks.indexOf(true) === i);
    rooms.push(entry);
  }
  return rooms;
}

// A saved room in the compact form of room-format.js, which takes much less space.
function compactCustomRoom(entry) {
  const { rows, airborne, ...rest } = entry;
  return { ...rest, ...compactRoomRows(rows, airborne) };
}

// Saves the rooms. Returns false when the browser would not keep them.
function saveCustomRooms(storage, rooms) {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(CUSTOM_ROOMS_KEY, JSON.stringify({ version: 2, rooms: rooms.map(compactCustomRoom) }));
    return true;
  } catch (error) {
    return false;
  }
}

// The saved rooms the dungeon at that place in DUNGEON_DEFINITIONS may use, as plain templates for the generator.
// A room that has problems, or shares a name with a built-in room or an earlier saved one, is left
// out, so a bad room can never break a dungeon.
function usableCustomTemplates(rooms, dungeon, builtIns = ROOM_TEMPLATES) {
  const taken = builtIns.map((t) => t.name);
  const usable = [];
  for (const entry of rooms) {
    const template = customRoomTemplate(entry);
    const fine = roomProblems(template, taken).length === 0;
    taken.push(template.name);
    if (fine && entry.dungeons && entry.dungeons[dungeon] === true) {
      usable.push(template);
    }
  }
  return usable;
}

// A room as the text to paste into the ROOM_TEMPLATES list in room-templates.js, in the same style
// as the rooms there. entry is a template, with stages if it has them.
function roomExportText(entry) {
  const lines = ["  {", "    name: " + JSON.stringify(entry.name) + ",", "    role: " + JSON.stringify(entry.role) + ","];
  const ticked = entry.dungeons || [];
  const wanted = DUNGEON_DEFINITIONS.filter((definition, i) => ticked[i] === true).map((definition) => definition.name);
  lines.push("    // " + (wanted.length > 0
    ? "Also add " + JSON.stringify(entry.name) + " to the rooms of " + wanted.join(", ") + " in dungeon-definitions.js."
    : "Add " + JSON.stringify(entry.name) + " to the rooms of a dungeon in dungeon-definitions.js to use it."));
  const { terrain, things } = compactRoomRows(entry.rows, entry.airborne);
  lines.push("    terrain: [");
  terrain.forEach((row, i) => {
    lines.push("      " + JSON.stringify(row) + (i < terrain.length - 1 ? "," : ""));
  });
  lines.push("    ],");
  lines.push("    things: [");
  things.forEach((thing, i) => {
    lines.push("      { type: " + JSON.stringify(thing.type) + ", col: " + thing.col + ", row: " + thing.row + " }"
      + (i < things.length - 1 ? "," : ""));
  });
  const patrols = entry.patrols || [];
  const wallSpikes = entry.wallSpikes;
  const extraFields = [];
  if (entry.decor && entry.decor.length > 0) {
    const items = entry.decor.map((d) => "{ type: " + JSON.stringify(d.type) + ", col: " + d.col + ", row: " + d.row + " }");
    extraFields.push("decor: [ " + items.join(", ") + " ]");
  }
  if (typeof entry.tall === "boolean") {
    extraFields.push("tall: " + entry.tall);
  }
  if (patrols.length > 0) {
    const routes = patrols.map((route) => "[ " + route.map((s) => "{ col: " + s.col + ", row: " + s.row + " }").join(", ") + " ]");
    extraFields.push("patrols: [ " + routes.join(", ") + " ]");
  }
  if (Array.isArray(wallSpikes)) {
    const ranges = wallSpikes.map((spike) =>
      '{ side: "' + spike.side + '", from: ' + spike.from + ", to: " + spike.to + " }");
    extraFields.push("wallSpikes: [" + (ranges.length > 0 ? " " + ranges.join(", ") + " " : "") + "]");
  }
  lines.push("    ]" + (extraFields.length > 0 ? "," : ""));
  extraFields.forEach((field, i) => {
    lines.push("    " + field + (i < extraFields.length - 1 ? "," : ""));
  });
  lines.push("  },");
  return lines.join("\n");
}

// Every saved room, one after another, ready to paste.
function customRoomsExportText(rooms) {
  return rooms.map(roomExportText).join("\n");
}
