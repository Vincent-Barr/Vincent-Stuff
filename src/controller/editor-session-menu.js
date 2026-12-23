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
      actions.push({ id: "path", label: this.routeAt(col, row) ? "Redraw path" : "Draw path" });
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
      this.patrolCell(col, row);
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
