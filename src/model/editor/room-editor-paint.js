// The room editor's painting: placing and erasing pieces, patrol routes, the room's role and its required pieces.
// Part of the RoomEditor class: the file that defines it loads first and holds the constructor and the basics.
// These methods are added to RoomEditor by addRoomEditorMethods(), so they are used exactly as if they were written in the class.

class RoomEditorPaintMethods {
  // Paints one tile. Returns whether anything changed; when the rules refuse, message says why.
  paint(col, row, char) {
    this.message = "";
    if (!this.inBounds(col, row)) {
      return false;
    }
    const item = editorPaletteItem(char);
    if (item === null) {
      return false;
    }
    if (item.roles && !item.roles.includes(this.role)) {
      return this.refuse(item.label + " is only for " + item.roles.join(" or ") + " rooms.");
    }
    if (item.decor) {
      return this.setDecor(col, row, item.decor);
    }
    if (char === WALL_SPIKE_TOOL) {
      return this.setWallSpike(col, row, true);
    }
    const border = this.isBorder(col, row);
    if (isDoorChar(char)) {
      return border ? this.placeDoor(col, row, char) : this.refuse("Doors go on the outer wall.");
    }
    if (border) {
      if (char === "#") {
        return this.clearDoorAt(col, row);
      }
      return this.refuse("Only doors and walls go on the outer wall.");
    }
    if (char !== "." && this.insideDoorTiles().has(col + "," + row)) {
      return this.refuse("Keep the two tiles just inside a door clear.");
    }
    if (this.grid[row][col] === char) {
      return false;
    }
    if (char === PLAYER_START_CHAR || char === KEY_CHAR || char === LOCKED_CHEST_CHAR) {
      this.replaceAll(char, "."); // there is only one start, one key and one locked chest
    }
    if (SHRINE_CHARS[char] !== undefined) {
      for (const shrineChar of Object.keys(SHRINE_CHARS)) {
        this.replaceAll(shrineChar, "."); // the room can have only one shrine
      }
    }
    this.grid[row][col] = char;
    this.version++;
    return true;
  }

  // Clears a tile: a door goes back to wall, anything else to floor.
  erase(col, row) {
    this.message = "";
    if (!this.inBounds(col, row)) {
      return false;
    }
    // a piece standing on a decoration goes first, then the decoration under it
    const under = this.decor.findIndex((d) => d.col === col && d.row === row);
    if (under >= 0 && (this.grid[row][col] === "." || this.grid[row][col] === "#")) {
      this.decor.splice(under, 1);
      this.version++;
      return true;
    }
    if (this.isBorder(col, row)) {
      if (this.grid[row][col] === "#" && this.hasBallrog() && this.setWallSpike(col, row, false)) {
        return true;
      }
      return this.clearDoorAt(col, row);
    }
    if (this.grid[row][col] === ".") {
      return false;
    }
    this.grid[row][col] = ".";
    this.version++;
    return true;
  }

  // Puts a decoration on a tile, in place of any already there.
  setDecor(col, row, type) {
    const next = { type, col, row };
    if (!decorFits(this.grid, next)) {
      return this.refuse(type === "torch" ? "A torch goes on a wall with floor below it." : "That goes on floor.");
    }
    if (this.decor.some((d) => d.col === col && d.row === row && d.type === type)) {
      return false;
    }
    this.decor = this.decor.filter((d) => d.col !== col || d.row !== row).concat(next);
    this.version++;
    return true;
  }

  // Adds the next stop to a pathing enemy's route. reset starts a fresh route for that enemy.
  addPatrolStop(startCol, startRow, col, row, reset = false) {
    this.message = "";
    if (!isPathingEnemyChar(this.cellAt(startCol, startRow))) {
      return this.refuse("An enemy path must start on a pathing enemy.");
    }
    if (!this.inBounds(col, row) || !isWalkableChar(this.cellAt(col, row))) {
      return this.refuse("Patrol stops must be on walkable tiles.");
    }
    const current = this.patrols.find((route) => route[0].col === startCol && route[0].row === startRow);
    if (!reset && current === undefined) {
      return this.refuse("Choose a pathing enemy to start its path.");
    }
    const previous = reset ? { col: startCol, row: startRow } : current[current.length - 1];
    if (previous.col === col && previous.row === row) {
      return this.refuse("Choose a different tile for the next patrol stop.");
    }
    return this.edit(() => {
      if (reset) {
        this.patrols = this.patrols.filter((route) => route[0].col !== startCol || route[0].row !== startRow);
        this.patrols.push([{ col: startCol, row: startRow }]);
      }
      const route = this.patrols.find((path) => path[0].col === startCol && path[0].row === startRow);
      route.push({ col, row });
      this.version++;
      return true;
    });
  }

  // Removes an enemy's route without removing the enemy itself.
  clearPatrol(col, row) {
    this.message = "";
    const before = this.patrols.length;
    const remaining = this.patrols.filter((route) => route[0].col !== col || route[0].row !== row);
    if (remaining.length === before) {
      return false;
    }
    return this.edit(() => {
      this.patrols = remaining;
      this.version++;
      return true;
    });
  }

  replaceAll(from, to) {
    for (const row of this.grid) {
      row.forEach((char, c) => {
        if (char === from) {
          row[c] = to;
        }
      });
    }
  }

  // Changes what kind of room this is. Pieces that only the old kind may have go, and pieces the
  // new kind needs are added (a start room's @ and way out, a boss room's next-area door, a key room's
  // k and a chest room's $).
  setRole(role) {
    if (!ROOM_ROLES.includes(role) || role === this.role) {
      return false;
    }
    return this.edit(() => {
      this.role = role;
      if (role !== "start") {
        this.replaceAll(PLAYER_START_CHAR, ".");
        this.removeDoorRuns(OVERWORLD_EXIT_CHAR);
      }
      if (role !== "boss") {
        this.removeDoorRuns(ONWARD_DOOR_CHAR);
      }
      if (role !== "key") {
        this.replaceAll(KEY_CHAR, ".");
      }
      if (role !== "chest") {
        this.replaceAll(LOCKED_CHEST_CHAR, ".");
      }
      this.ensureRolePieces();
      this.version++;
      return true;
    });
  }

  // Adds what a start, boss, key or chest room cannot do without, where there is room for it.
  ensureRolePieces() {
    const rows = this.rowsText().join("");
    if (this.role === "start") {
      if (!rows.includes(PLAYER_START_CHAR)) {
        this.putAtFreeFloor(PLAYER_START_CHAR);
      }
      if (!rows.includes(OVERWORLD_EXIT_CHAR)) {
        this.placeOnWall(OVERWORLD_EXIT_CHAR, "S", 2);
      }
    }
    if (this.role === "boss" && !rows.includes(ONWARD_DOOR_CHAR)) {
      this.placeOnWall(ONWARD_DOOR_CHAR, "N", Math.floor(this.cols / 2));
    }
    if (this.role === "key" && !rows.includes(KEY_CHAR)) {
      this.putAtFreeFloor(KEY_CHAR);
    }
    if (this.role === "chest" && !rows.includes(LOCKED_CHEST_CHAR)) {
      this.putAtFreeFloor(LOCKED_CHEST_CHAR);
    }
  }

  // Puts a character on the floor tile nearest the middle that is plain floor.
  putAtFreeFloor(char) {
    const cx = Math.floor(this.cols / 2);
    const cy = Math.floor(this.rows / 2);
    let best = null;
    for (let r = 1; r < this.rows - 1; r++) {
      for (let c = 1; c < this.cols - 1; c++) {
        const distance = Math.abs(c - cx) + Math.abs(r - cy);
        if (this.grid[r][c] === "." && (best === null || distance < best.distance)) {
          best = { c, r, distance };
        }
      }
    }
    if (best !== null) {
      this.grid[best.r][best.c] = char;
    }
  }
}

addRoomEditorMethods(RoomEditorPaintMethods);
