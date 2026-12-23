// Saving rooms, the library of saved rooms and exporting them as text.
// Part of the EditorSession class: the file that defines it loads first and holds the constructor and the basics.
// These methods are added to EditorSession by addEditorSessionMethods(), so they are used exactly as if they were written in the class.

class EditorSessionLibraryMethods {
  save() {
    const template = this.editor.toTemplate();
    const name = template.name;
    if (!ROOM_NAME_PATTERN.test(name)) {
      this.say("Give the room a name first: lowercase letters, digits and hyphens.");
      return false;
    }
    if (this.builtInNames().includes(name)) {
      this.say("A room that comes with the game is already called " + name + ".");
      return false;
    }
    if (this.library.some((e) => e.name === name && e.name !== this.savedName)) {
      this.say("Another saved room is already called " + name + ".");
      return false;
    }
    const entry = { ...template, dungeons: this.dungeons.slice() };
    const index = this.library.findIndex((e) => e.name === this.savedName);
    if (index >= 0) {
      this.library[index] = entry;
    } else {
      this.library.push(entry);
    }
    this.savedName = name;
    this.libraryVersion++;
    this.cleanKey = this.currentKey();
    if (!saveCustomRooms(this.storage, this.library)) {
      this.say("The browser would not keep the room. Use Export to keep a copy.");
      return false;
    }
    const problems = this.problems();
    if (problems.length > 0) {
      this.say("Saved, but it cannot be used in a dungeon until its problems are fixed.");
    } else if (this.dungeons.some((on) => on)) {
      this.say("Saved. Dungeons can use it now.");
    } else {
      this.say("Saved. Tick a dungeon on the right to use it in runs.");
    }
    return true;
  }

  newRoom(role = "normal") {
    if (!this.confirmed("new")) {
      return false;
    }
    const editor = new RoomEditor();
    if (role !== "normal") {
      editor.makeBlank(role, EDITOR_DEFAULT_COLS, EDITOR_DEFAULT_ROWS);
    }
    this.open(editor, DUNGEON_DEFINITIONS.map(() => false), null);
    this.editor.setName(this.uniqueName("new-room"));
    this.cleanKey = this.currentKey();
    return true;
  }

  // A name like this one that no other room has: new-room, new-room-2, new-room-3 ...
  uniqueName(base) {
    const taken = this.takenNames();
    let name = base;
    for (let n = 2; taken.includes(name); n++) {
      name = base + "-" + n;
    }
    return name;
  }

  // The rooms the library lists: the saved ones, then the ones that come with the game.
  libraryRows() {
    if (this.rowsCache === null || this.rowsCache.version !== this.libraryVersion) {
      const taken = this.builtInNames();
      const mine = this.library.map((entry) => ({
        name: entry.name,
        role: entry.role,
        size: entry.rows[0].length + "x" + entry.rows.length,
        source: "mine",
        dungeons: entry.dungeons,
        usable: roomProblems(customRoomTemplate(entry), taken).length === 0
      }));
      const builtIn = this.builtIns.map((t) => ({
        name: t.name,
        role: t.role || "normal",
        size: t.rows[0].length + "x" + t.rows.length,
        source: "built-in",
        dungeons: null,
        usable: true
      }));
      this.rowsCache = { version: this.libraryVersion, rows: [...mine, ...builtIn] };
    }
    return this.rowsCache.rows;
  }

  openLibrary() {
    this.mode = "library";
    this.nameFocused = false;
    this.libraryIndex = Math.min(this.libraryIndex, Math.max(0, this.libraryRows().length - 1));
  }

  moveLibrary(step) {
    const count = this.libraryRows().length;
    this.libraryIndex = Math.max(0, Math.min(count - 1, this.libraryIndex + step));
  }

  // Opens the room on a row of the library. A saved room opens to carry on with; a built-in room
  // opens as a copy under a new name, since those are never changed here.
  openLibraryRow(index) {
    const row = this.libraryRows()[index];
    if (row === undefined) {
      return false;
    }
    if (!this.confirmed("open")) {
      return false;
    }
    if (row.source === "mine") {
      const entry = this.library.find((e) => e.name === row.name);
      this.open(new RoomEditor(customRoomTemplate(entry)), entry.dungeons, entry.name);
    } else {
      const template = this.builtIns.find((t) => t.name === row.name);
      const editor = new RoomEditor(template);
      editor.name = this.uniqueName(template.name + "-copy");
      this.open(editor, DUNGEON_DEFINITIONS.map(() => false), null);
      this.say("A copy of " + template.name + ". The original is not changed.");
    }
    return true;
  }

  // Deletes the saved room on a row of the library (a second press confirms). Built-in rooms stay.
  deleteLibraryRow(index) {
    const row = this.libraryRows()[index];
    if (row === undefined || row.source !== "mine") {
      this.say("Only your own rooms can be deleted.");
      return false;
    }
    if (!this.confirmed("delete:" + row.name, true)) {
      this.say("Press again to delete " + row.name + " for good.");
      return false;
    }
    this.library = this.library.filter((e) => e.name !== row.name);
    this.libraryVersion++;
    if (this.savedName === row.name) {
      this.savedName = null; // the room on the screen is no longer saved
      this.cleanKey = null;
    }
    saveCustomRooms(this.storage, this.library);
    this.moveLibrary(0);
    return true;
  }

  // The text to copy for the room on the screen.
  exportText() {
    return roomExportText({ ...this.editor.toTemplate(), dungeons: this.dungeons });
  }

  // The text to copy for every saved room, or null when there are none.
  exportAllText() {
    return this.library.length > 0 ? customRoomsExportText(this.library) : null;
  }
}

addEditorSessionMethods(EditorSessionLibraryMethods);
