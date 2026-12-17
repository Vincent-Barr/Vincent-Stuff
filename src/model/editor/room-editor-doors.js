// The room editor's doors and wall spikes: finding runs of door tiles, placing, clearing and repairing them.
// Part of the RoomEditor class: the file that defines it loads first and holds the constructor and the basics.
// These methods are added to RoomEditor by addRoomEditorMethods(), so they are used exactly as if they were written in the class.

class RoomEditorDoorsMethods {
  wallSpikeTiles() {
    const template = { rows: this.rowsText() };
    if (this.wallSpikes !== undefined) {
      template.wallSpikes = this.wallSpikes;
    }
    return parseWallSpikes(template);
  }

  setWallSpike(col, row, placed) {
    if (!this.hasBallrog()) {
      return this.refuse("Wall spikes need Ballrog in the room.");
    }
    let side;
    if (row === 0) side = "N";
    else if (row === this.rows - 1) side = "S";
    else if (col === 0) side = "W";
    else if (col === this.cols - 1) side = "E";
    else return this.refuse("Wall spikes go on the outer wall.");
    if (this.grid[row][col] !== "#") {
      return this.refuse("Wall spikes go on wall tiles, not doorways.");
    }

    const index = side === "N" || side === "S" ? col : row;
    const tiles = this.wallSpikeTiles();
    const exists = tiles.some((tile) => tile.side === side
      && (side === "N" || side === "S" ? tile.col : tile.row) === index);
    if (exists === placed) {
      return false;
    }
    const cell = this.wallCell(side, index);
    const updated = placed
      ? [...tiles, { side, ...cell }]
      : tiles.filter((tile) => tile.side !== side
        || (side === "N" || side === "S" ? tile.col : tile.row) !== index);
    this.wallSpikes = groupWallSpikeTiles(updated);
    this.version++;
    return true;
  }

  // The wall tile at position i along a side, as { col, row }.
  wallCell(side, i) {
    if (side === "N") return { col: i, row: 0 };
    if (side === "S") return { col: i, row: this.rows - 1 };
    if (side === "W") return { col: 0, row: i };
    return { col: this.cols - 1, row: i };
  }

  // Every run of one door character along the outer wall, as { side, start, length }.
  doorRuns(char) {
    return findDoorRuns(this.rowsText(), char);
  }

  // The wall tiles of a run.
  runCells(run) {
    return Array.from({ length: run.length }, (_, i) => this.wallCell(run.side, run.start + i));
  }

  // The door run (of any kind) that has this wall tile in it, or null.
  runAt(col, row) {
    const char = this.cellAt(col, row);
    if (!isDoorChar(char)) {
      return null;
    }
    return this.doorRuns(char).find((run) =>
      this.runCells(run).some((cell) => cell.col === col && cell.row === row)) || null;
  }

  // Turns the whole door at this wall tile back into wall. Returns whether there was one.
  clearDoorAt(col, row) {
    const run = this.runAt(col, row);
    if (run === null) {
      return false;
    }
    for (const cell of this.runCells(run)) {
      this.grid[cell.row][cell.col] = "#";
    }
    this.version++;
    return true;
  }

  // Turns every door of one kind back into wall.
  removeDoorRuns(char) {
    for (const run of this.doorRuns(char)) {
      for (const cell of this.runCells(run)) {
        this.grid[cell.row][cell.col] = "#";
      }
    }
  }

  // The floor tiles just inside every door, as a set of "col,row". They must stay plain floor.
  insideDoorTiles() {
    const inside = new Set();
    for (const char of EDITOR_DOOR_CHARS) {
      for (const run of this.doorRuns(char)) {
        for (const cell of this.runCells(run)) {
          const next = {
            N: { col: cell.col, row: 1 }, S: { col: cell.col, row: this.rows - 2 },
            W: { col: 1, row: cell.row }, E: { col: this.cols - 2, row: cell.row }
          }[run.side];
          inside.add(next.col + "," + next.row);
        }
      }
    }
    return inside;
  }

  // Puts a door of this kind on the wall where the click was, two tiles wide, and clears the floor
  // inside it. A door near a corner slides along to fit.
  placeDoor(col, row, char) {
    let side;
    let along;
    let length;
    if (row === 0 && col >= 1 && col <= this.cols - 2) {
      [side, along, length] = ["N", col, this.cols];
    } else if (row === this.rows - 1 && col >= 1 && col <= this.cols - 2) {
      [side, along, length] = ["S", col, this.cols];
    } else if (col === 0 && row >= 1 && row <= this.rows - 2) {
      [side, along, length] = ["W", row, this.rows];
    } else if (col === this.cols - 1 && row >= 1 && row <= this.rows - 2) {
      [side, along, length] = ["E", row, this.rows];
    } else {
      return this.refuse("Doors go along the outer wall, not in a corner.");
    }
    const start = Math.max(1, Math.min(along, length - 1 - DOOR_WIDTH));
    const before = this.snapshot();
    if (char !== DOOR_CHAR) {
      this.removeDoorRuns(char); // there is one way out and one next-area door
    }
    const { wall, inside } = doorTiles(this.cols, this.rows, side, start);
    for (const cell of wall) {
      if (isDoorChar(this.grid[cell.row][cell.col])) {
        this.clearDoorAt(cell.col, cell.row); // a door put over a door replaces it
      }
    }
    const beside = [this.wallCell(side, start - 1), this.wallCell(side, start + DOOR_WIDTH)];
    if (beside.some((cell) => isDoorChar(this.grid[cell.row][cell.col]))) {
      this.restore(before);
      return this.refuse("Leave a wall tile between two doors.");
    }
    for (const cell of wall) {
      this.grid[cell.row][cell.col] = char;
    }
    for (const cell of inside) {
      this.grid[cell.row][cell.col] = ".";
    }
    this.fixWallSpikes();
    this.version++;
    return true;
  }

  fixWallSpikes() {
    if (this.wallSpikes === undefined || !this.hasBallrog()) {
      return;
    }
    const tiles = this.wallSpikeTiles().filter((tile) =>
      this.grid[tile.row] && this.grid[tile.row][tile.col] === "#");
    this.wallSpikes = groupWallSpikeTiles(tiles);
  }

  // Doors that are not two tiles wide (a resize can cut one) go back to wall.
  fixDoors() {
    for (const char of EDITOR_DOOR_CHARS) {
      for (const run of this.doorRuns(char)) {
        if (run.length !== DOOR_WIDTH) {
          for (const cell of this.runCells(run)) {
            this.grid[cell.row][cell.col] = "#";
          }
        }
      }
    }
  }

  // Tries places along a wall, nearest the preferred one first, until a door fits.
  placeOnWall(char, side, preferred) {
    const length = side === "N" || side === "S" ? this.cols : this.rows;
    const order = Array.from({ length: length - 2 }, (_, i) => i + 1)
      .sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
    for (const along of order) {
      const cell = this.wallCell(side, along);
      if (this.placeDoor(cell.col, cell.row, char)) {
        return true;
      }
    }
    return false;
  }
}

addRoomEditorMethods(RoomEditorDoorsMethods);
