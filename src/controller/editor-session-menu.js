// Hold an enemy to open its menu (variants, path, delete), and draw its path.
// Part of the EditorSession class. No p5 drawing calls.

const EDITOR_HOLD_FRAMES = 18;
const EDITOR_FAMILIES = [/Jelly/, /Wizard/, /Bat/];

function editorVariants(char) {
  const family = EDITOR_FAMILIES.find((pattern) => pattern.test(ENEMY_CHARS[char]));
  if (family === undefined) {
    return [char];
  }
  return EDITOR_PALETTE.map((item) => item.char).filter((ch) => family.test(ENEMY_CHARS[ch] || ""));
}

class EditorSessionMenuMethods {
  startHold(col, row) {
    this.hold = { col, row, frames: 0 };
  }

  tickHold() {
    if (this.hold && ++this.hold.frames >= EDITOR_HOLD_FRAMES) {
      this.menu = { col: this.hold.col, row: this.hold.row };
      this.hold = null;
    }
  }

  // The menu's buttons, placed beside the held enemy and kept inside the grid area.
  menuLayout(grid) {
    const { col, row } = this.menu;
    const char = this.editor.cellAt(col, row);
    const variants = editorVariants(char);
    const actions = [];
    if (isPathingEnemyChar(char)) {
      actions.push({ id: "path", label: this.routeAt(col, row) ? "Edit path" : "Draw path" });
      if (this.routeAt(col, row)) {
        actions.push({ id: "clear", label: "Clear path" });
      }
    }
    actions.push({ id: "delete", label: "Delete" });
    const shown = variants.length > 1 ? variants : [];
    const w = Math.max(shown.length * 44, actions.length * 112) + 12;
    const h = (shown.length > 0 ? 48 : 0) + 48;
    const area = EDITOR_GRID_AREA;
    const x = Math.max(area.x, Math.min(area.x + area.w - w, grid.x + (col + 0.5) * grid.cell - w / 2));
    const above = grid.y + row * grid.cell - h - 8;
    const y = above >= area.y ? above : grid.y + (row + 1) * grid.cell + 8;
    const buttons = shown.map((ch, i) => ({ id: "variant:" + ch, char: ch, on: ch === char,
      x: x + 8 + i * 44, y: y + 8, w: 40, h: 40, label: "" }));
    actions.forEach((action, i) => buttons.push({ ...action, x: x + 8 + i * 112, y: y + h - 44, w: 108, h: 34 }));
    return { x, y, w, h, buttons };
  }

  chooseMenu(id) {
    const { col, row } = this.menu;
    this.menu = null;
    if (id === "path") {
      this.editPath(col, row);
    } else if (id === "clear") {
      this.editor.clearPatrol(col, row);
    } else if (id === "delete") {
      this.editor.erase(col, row);
    } else if (id !== null && id.startsWith("variant:")) {
      const before = this.editor.patrols;
      const char = id.slice(8);
      this.editor.edit(() => {
        if (this.editor.paint(col, row, char) && isPathingEnemyChar(char)) {
          this.editor.patrols = before; // a new variant keeps its route
        }
      });
      if (this.editor.message !== "") {
        this.say(this.editor.message);
      }
    }
  }

  // Opens an enemy's path for drawing or changing. An existing path is kept.
  editPath(col, row) {
    this.pathMode = true;
    this.pathStart = { col, row, reset: this.routeAt(col, row) === null };
    this.say("Drag to draw. Drag a stop or line to move it. Right-click a stop to delete it.");
  }

  setRoute(route) {
    const start = this.pathStart;
    const others = this.editor.patrols.filter((r) => r[0].col !== start.col || r[0].row !== start.row);
    const tidy = route.filter((stop, i) => i === 0 || stop.col !== route[i - 1].col || stop.row !== route[i - 1].row);
    this.editor.patrols = tidy.length > 1 ? others.concat([tidy]) : others;
    start.reset = tidy.length < 2;
    this.editor.version++;
  }

  stopIndex(route, col, row) {
    for (let i = route.length - 1; i > 0; i--) {
      if (route[i].col === col && route[i].row === row) {
        return i;
      }
    }
    return -1;
  }

  // The mouse went down while a path is open. What a drag does depends on what is under it.
  grabPath(col, row) {
    const start = this.pathStart;
    const route = this.routeAt(start.col, start.row) || [{ col: start.col, row: start.row }];
    const last = route[route.length - 1];
    const grab = { col, row, at: { col, row }, moved: false, route, kind: null };
    const index = this.stopIndex(route, col, row);
    if (last.col === col && last.row === row) {
      grab.kind = "draw";
      grab.trail = [{ col, row }];
    } else if (index > 0) {
      grab.kind = "move";
      grab.index = index;
    } else {
      const segment = route.findIndex((stop, i) => i > 0
        && editorLineCells(route[i - 1].col, route[i - 1].row, stop.col, stop.row).some((c) => c.col === col && c.row === row));
      if (segment > 0 && (col !== start.col || row !== start.row)) {
        grab.kind = "insert";
        grab.index = segment;
      }
    }
    this.grab = grab;
  }

  dragPath(col, row) {
    const grab = this.grab;
    if (grab.at.col === col && grab.at.row === row) {
      return;
    }
    this.editor.beginEdit();
    const cells = editorLineCells(grab.at.col, grab.at.row, col, row).slice(1);
    grab.at = { col, row };
    grab.moved = true;
    if (grab.kind === "draw") {
      for (const cell of cells) {
        if (!isWalkableChar(this.editor.cellAt(cell.col, cell.row))) {
          continue;
        }
        const back = grab.trail.findIndex((c) => c.col === cell.col && c.row === cell.row);
        if (back >= 0) {
          grab.trail.length = back + 1; // dragging back over the line rubs it out
        } else {
          grab.trail.push({ col: cell.col, row: cell.row });
        }
      }
      // only the corners become stops
      const turns = grab.trail.filter((c, i, t) => i > 0 && (i === t.length - 1
        || c.col - t[i - 1].col !== t[i + 1].col - c.col || c.row - t[i - 1].row !== t[i + 1].row - c.row));
      this.setRoute(grab.route.concat(turns));
    } else if (grab.kind !== null && isWalkableChar(this.editor.cellAt(col, row))) {
      const after = grab.kind === "insert" ? grab.index : grab.index + 1;
      this.setRoute([...grab.route.slice(0, grab.index), { col, row }, ...grab.route.slice(after)]);
    }
  }

  releasePath() {
    const grab = this.grab;
    this.grab = null;
    if (grab.moved) {
      this.editor.endEdit();
    } else {
      this.patrolCell(grab.col, grab.row); // a plain click adds a stop, or finishes
    }
  }

  deleteStop(col, row) {
    const route = this.routeAt(this.pathStart.col, this.pathStart.row);
    const index = route ? this.stopIndex(route, col, row) : -1;
    if (index < 0) {
      return false;
    }
    this.editor.edit(() => this.setRoute(route.filter((stop, i) => i !== index)));
    return true;
  }

  // Moves an enemy onto bare floor. Its whole path shifts with it if it fits, else only the start moves.
  moveEnemy(col, row, toCol, toRow) {
    if (this.editor.cellAt(toCol, toRow) !== ".") {
      this.say("Drop the enemy on an empty floor tile.");
      return;
    }
    const route = this.routeAt(col, row);
    this.editor.edit(() => {
      this.editor.grid[toRow][toCol] = this.editor.grid[row][col];
      this.editor.grid[row][col] = ".";
      if (route) {
        const shifted = route.map((s) => ({ col: s.col + toCol - col, row: s.row + toRow - row }));
        const fits = shifted.every((s) => this.editor.inBounds(s.col, s.row) && isWalkableChar(this.editor.cellAt(s.col, s.row)));
        const next = fits ? shifted : [{ col: toCol, row: toRow }, ...route.slice(1)];
        this.editor.patrols = this.editor.patrols.map((r) => (r === route ? next : r));
      }
      this.editor.version++;
    });
  }

  routeAt(col, row) {
    return this.editor.patrols.find((route) => route[0].col === col && route[0].row === row) || null;
  }

  finishPath() {
    this.pathMode = false;
    this.pathStart = null;
  }

  undoStop() {
    const route = this.pathStart && !this.pathStart.reset && this.routeAt(this.pathStart.col, this.pathStart.row);
    if (!route) {
      return;
    }
    if (route.length <= 2) {
      this.editor.clearPatrol(route[0].col, route[0].row);
      this.pathStart.reset = true;
    } else {
      this.editor.edit(() => {
        this.editor.patrols = this.editor.patrols.map((r) => (r === route ? route.slice(0, -1) : r));
        this.editor.version++;
      });
    }
  }

  togglePaths() {
    this.pathsHidden = !this.pathsHidden;
  }
}

addEditorSessionMethods(EditorSessionMenuMethods);
