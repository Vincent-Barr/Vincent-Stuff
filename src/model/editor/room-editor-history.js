// Undo and redo for the room editor: the snapshots taken before each edit.
// Part of the RoomEditor class: the file that defines it loads first and holds the constructor and the basics.
// These methods are added to RoomEditor by addRoomEditorMethods(), so they are used exactly as if they were written in the class.

class RoomEditorHistoryMethods {
  snapshot() {
    return JSON.stringify({
      role: this.role,
      rows: this.rowsText(),
      patrols: this.patrols,
      wallSpikes: this.wallSpikes,
      decor: this.decor
    });
  }

  restore(text) {
    const saved = JSON.parse(text);
    this.role = saved.role;
    this.grid = saved.rows.map((row) => [...row]);
    this.patrols = saved.patrols;
    this.decor = saved.decor;
    this.wallSpikes = Array.isArray(saved.wallSpikes)
      ? saved.wallSpikes.map((spike) => ({ ...spike }))
      : undefined;
  }

  beginEdit() {
    if (this.pending === null) {
      this.pending = this.snapshot();
    }
  }

  endEdit() {
    if (this.pending === null) {
      return;
    }
    this.decor = this.validDecor(); // a wall or pit painted over one takes it away
    if (this.pending !== this.snapshot()) {
      this.undoStack.push(this.pending);
      if (this.undoStack.length > EDITOR_UNDO_LIMIT) {
        this.undoStack.shift();
      }
      this.redoStack = [];
    }
    this.pending = null;
  }

  // Runs one change as a single step to undo. Returns what the change returned.
  edit(change) {
    this.beginEdit();
    const result = change();
    this.endEdit();
    return result;
  }

  undo() {
    if (this.undoStack.length === 0) {
      return false;
    }
    this.redoStack.push(this.snapshot());
    this.restore(this.undoStack.pop());
    this.version++;
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) {
      return false;
    }
    this.undoStack.push(this.snapshot());
    this.restore(this.redoStack.pop());
    this.version++;
    return true;
  }
}

addRoomEditorMethods(RoomEditorHistoryMethods);
