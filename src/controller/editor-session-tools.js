// What the editor session does with the palette and the grid: picking a piece, painting strokes, the patrol tool, the room name and the role and stage buttons.
// Part of the EditorSession class: the file that defines it loads first and holds the constructor and the basics.
// These methods are added to EditorSession by addEditorSessionMethods(), so they are used exactly as if they were written in the class.

class EditorSessionToolsMethods {
  selectItem(char) {
    const item = editorPaletteItem(char);
    if (item === null) {
      return false;
    }
    const disabledReason = editorPaletteDisabledReason(item, this.editor);
    if (disabledReason !== null) {
      this.say(disabledReason);
      return false;
    }
    this.paletteCategory = editorCategoryFor(char).id;
    this.selected = char;
    this.eraser = false;
    this.pathMode = false;
    this.pathStart = null;
    return true;
  }

  selectCategory(id) {
    const category = EDITOR_PALETTE_CATEGORIES.find((entry) => entry.id === id);
    if (category === undefined || category.id === this.paletteCategory) {
      return false;
    }
    this.paletteCategory = category.id;
    const chars = editorCategoryChars(category);
    if (!chars.includes(this.selected)) {
      this.selected = chars[0];
      this.eraser = false;
      this.pathMode = false;
      this.pathStart = null;
    }
    return true;
  }

  toggleEraser() {
    this.eraser = !this.eraser;
    this.pathMode = false;
    this.pathStart = null;
  }

  // Click a pathing enemy to set its route; while editing, right-click one to clear its route.
  patrolCell(col, row, erase = false) {
    const char = this.editor.cellAt(col, row);
    if (erase) {
      if (!isPathingEnemyChar(char)) {
        this.say("Right-click a pathing enemy to clear its path.");
        return;
      }
      if (!this.editor.clearPatrol(col, row)) {
        this.say("This enemy has no path to clear.");
      }
      if (this.pathStart && this.pathStart.col === col && this.pathStart.row === row) {
        this.pathStart = null;
      }
      return;
    }
    if (this.pathStart === null && isPathingEnemyChar(char)) {
      this.paletteCategory = editorCategoryFor(char).id;
      this.selected = char;
      this.eraser = false;
      this.pathMode = true;
      this.pathStart = { col, row, reset: true };
      this.say("Click tiles to add stops. Click the last stop again to finish.");
      return;
    }
    if (this.pathStart === null) {
      this.say("Click a pathing enemy in the room to start its path.");
      return;
    }
    const route = this.routeAt(this.pathStart.col, this.pathStart.row);
    const last = this.pathStart.reset || !route ? this.pathStart : route[route.length - 1];
    if (last.col === col && last.row === row) {
      this.finishPath();
      return;
    }
    const changed = this.editor.addPatrolStop(
      this.pathStart.col, this.pathStart.row, col, row, this.pathStart.reset
    );
    if (changed) {
      this.pathStart.reset = false;
    } else if (this.editor.message !== "") {
      this.say(this.editor.message);
    }
  }

  strokeCell(col, row, erase) {
    const changed = erase || this.eraser ? this.editor.erase(col, row) : this.editor.paint(col, row, this.selected);
    if (!changed && this.editor.message !== "") {
      this.say(this.editor.message);
    }
    return changed;
  }

  // The mouse went down on a tile. erase is true for the right button.
  pressCell(col, row, erase = false) {
    this.nameFocused = false;
    this.nameSelected = false;
    this.editor.beginEdit();
    this.lastCell = { col, row };
    this.strokeCell(col, row, erase);
  }

  // The mouse moved to another tile with the button down.
  dragCell(col, row, erase = false) {
    if (this.lastCell === null || (this.lastCell.col === col && this.lastCell.row === row)) {
      return;
    }
    for (const cell of editorLineCells(this.lastCell.col, this.lastCell.row, col, row).slice(1)) {
      this.strokeCell(cell.col, cell.row, erase);
    }
    this.lastCell = { col, row };
  }

  releaseStroke() {
    this.editor.endEdit();
    this.lastCell = null;
  }

  // Clicking the name box selects the whole name, so typing replaces it.
  focusName() {
    this.nameFocused = true;
    this.nameSelected = true;
  }

  typeName(char) {
    const before = this.nameSelected ? "" : this.editor.name;
    this.nameSelected = false;
    this.editor.setName(cleanRoomName(before + char));
  }

  backspaceName() {
    const before = this.nameSelected ? "" : this.editor.name.slice(0, -1);
    this.nameSelected = false;
    this.editor.setName(before);
  }

  // Changes the kind of room. If the tool in hand is not for the new kind it goes back to the wall.
  setRole(role) {
    if (!this.editor.setRole(role)) {
      return;
    }
    const item = editorPaletteItem(this.selected);
    if (item.roles && !item.roles.includes(role)) {
      this.selected = "#";
      this.paletteCategory = "terrain";
    }
  }

  // A room belongs to one dungeon: ticking one unticks the rest, and ticking it again clears it.
  toggleStage(index) {
    const ticked = this.dungeons[index] === true;
    this.dungeons = DUNGEON_DEFINITIONS.map((definition, i) => i === index && !ticked);
  }

  // The music button: the next (step 1) or previous (step -1) choice, kept for next time.
  cycleMusic(step) {
    const choices = editorMusicChoices();
    const at = Math.max(0, choices.indexOf(this.musicId));
    this.musicId = choices[(at + step + choices.length) % choices.length];
    saveEditorMusic(this.storage, this.musicId);
  }
}

addEditorSessionMethods(EditorSessionToolsMethods);
