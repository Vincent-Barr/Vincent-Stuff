// The editor's grid, problem list, notes and tooltips.
// One of the editor's drawing files; editor-view.js has the whole screen and the library. No p5 setup here, only drawing.

// The room, as the game draws it when it can, otherwise as flat colors with letters.
function drawEditorGrid(session, grid, pointer) {
  const { editor } = session;
  push();
  const preview = editorArtReady() ? getEditorPreview(editor, editorPreviewTint(session)) : null;
  if (preview !== null && preview.room !== null) {
    drawEditorPreview(preview, grid);
  } else {
    noStroke();
    for (let row = 0; row < grid.rows; row++) {
      for (let col = 0; col < grid.cols; col++) {
        drawEditorFlatSwatch(editor.grid[row][col], grid.x + col * grid.cell, grid.y + row * grid.cell, grid.cell, 255);
      }
    }
  }
  if (preview === null || preview.room === null) {
    for (const d of editor.validDecor()) {
      drawEditorFlatSwatch(d.type.charAt(0), grid.x + (d.col + 0.25) * grid.cell,
        grid.y + (d.row + 0.25) * grid.cell, grid.cell / 2, 255);
    }
  }
  drawEditorRoutes(session, grid, pointer);
  if (session.pathStart !== null) {
    noFill();
    stroke(PALETTE.highlight);
    strokeWeight(3);
    ellipse(grid.x + (session.pathStart.col + 0.5) * grid.cell,
      grid.y + (session.pathStart.row + 0.5) * grid.cell, grid.cell * 0.85, grid.cell * 0.85);
  }
  // faint lines between the tiles, so it is easy to see where a click will land
  if (grid.cell >= 14) {
    stroke(...PALETTE.black, 45);
    strokeWeight(1);
    for (let col = 1; col < grid.cols; col++) {
      line(grid.x + col * grid.cell, grid.y, grid.x + col * grid.cell, grid.y + grid.rows * grid.cell);
    }
    for (let row = 1; row < grid.rows; row++) {
      line(grid.x, grid.y + row * grid.cell, grid.x + grid.cols * grid.cell, grid.y + row * grid.cell);
    }
  }
  // the outline of the room, and the placement footprint under the mouse
  noFill();
  stroke(PALETTE.slate);
  strokeWeight(2);
  rect(grid.x, grid.y, grid.cols * grid.cell, grid.rows * grid.cell);
  const col = Math.floor((pointer.x - grid.x) / grid.cell);
  const row = Math.floor((pointer.y - grid.y) / grid.cell);
  if (pointer.x >= grid.x && pointer.y >= grid.y && col < grid.cols && row < grid.rows) {
    const footprint = session.eraser || session.pathMode
      ? { cols: 1, rows: 1 }
      : editorPlacementFootprint(session.selected);
    const w = footprint.cols * grid.cell;
    const h = footprint.rows * grid.cell;
    noFill();
    stroke(PALETTE.white);
    strokeWeight(2);
    rect(grid.x + (col + 0.5) * grid.cell - w / 2,
      grid.y + (row + 0.5) * grid.cell - h / 2, w, h);
  }
  pop();
}

// Cuts text into lines that fit in a width, with the text size set already.
function wrapEditorText(content, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of content.split(" ")) {
    const attempt = line === "" ? word : line + " " + word;
    if (line !== "" && textWidth(attempt) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = attempt;
    }
  }
  if (line !== "") {
    lines.push(line);
  }
  return lines;
}

// The problems with the room (red), then the tips (yellow), one after another down the panel.
function drawEditorProblems(session, x, y, w) {
  const problems = session.problems();
  const tips = session.tips();
  push();
  noStroke();
  textAlign(LEFT, TOP);
  let lineY = y;
  textSize(16);
  if (problems.length === 0) {
    fill(PALETTE.green);
    text("No problems. This room can be used.", x, lineY, w, 40);
    lineY += 44;
  } else {
    fill(PALETTE.hurtRed);
    text(problems.length === 1 ? "1 problem" : problems.length + " problems", x, lineY);
    lineY += 24;
    lineY = drawEditorNotes(problems, x, lineY, w, PALETTE.silver);
  }
  if (tips.length > 0) {
    fill(PALETTE.prompt);
    textSize(16);
    text(tips.length === 1 ? "1 tip" : tips.length + " tips", x, lineY + 4);
    drawEditorNotes(tips, x, lineY + 28, w, PALETTE.silver);
  }
  pop();
}

// Each note wrapped under the one before, stopping at the bottom of the panel. Returns the next y.
function drawEditorNotes(notes, x, y, w, color) {
  textSize(13);
  fill(color);
  let lineY = y;
  for (const note of notes) {
    const lines = wrapEditorText(note, w - 4);
    if (lineY + lines.length * 15 > 650) {
      text("...", x, lineY);
      return lineY + 15;
    }
    for (const line of lines) {
      text(line, x, lineY);
      lineY += 15;
    }
    lineY += 5;
  }
  return lineY;
}

// ---- help

// The help for the button the mouse has rested on, in a box beside the mouse.
function drawEditorTooltip(session, layout, pointer) {
  const id = session.tooltipId();
  if (id === null) {
    return;
  }
  const widget = layout.widgets.find((w) => w.id === id);
  if (!widget) {
    return;
  }
  const isItem = id.startsWith("pal:");
  let title;
  let paragraphs;
  if (isItem) {
    const help = editorItemHelp(widget.char);
    title = help.title;
    paragraphs = [[help.what, PALETTE.white], ["How to use it: " + help.use, PALETTE.silver], ...help.facts.map((f) => [f, PALETTE.prompt])];
    if (widget.disabled) {
      paragraphs.unshift([widget.disabledReason, PALETTE.hurtRed]);
    }
  } else {
    const help = editorWidgetHelp(id);
    title = help.title;
    paragraphs = [[help.text, PALETTE.white]];
  }
  const w = EDITOR_TOOLTIP_WIDTH;
  const inner = w - 24;
  const textLeft = isItem ? 64 : 12;
  push();
  textSize(13);
  const wrapped = paragraphs.map(([content, color]) => [wrapEditorText(content, inner), color]);
  let h = 14 + 26 + (isItem ? 12 : 0);
  for (const [lines] of wrapped) {
    h += lines.length * 16 + 6;
  }
  h += 8;
  let x = pointer.x + 18;
  if (x + w > 1272) {
    x = pointer.x - w - 14;
  }
  const y = Math.max(8, Math.min(pointer.y + 14, 712 - h));
  stroke(PALETTE.highlight);
  strokeWeight(1);
  fill(...PALETTE.panel, 247);
  rect(x, y, w, h, 6);
  noStroke();
  if (isItem) {
    fill(...PALETTE.black, 120);
    rect(x + 10, y + 10, 46, 46, 4);
    drawEditorIcon(widget.char, x + 12, y + 12, 42);
  }
  fill(PALETTE.highlight);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  textSize(17);
  text(title, x + textLeft, y + 12);
  textStyle(NORMAL);
  textSize(13);
  let lineY = y + (isItem ? 62 : 40);
  for (const [lines, color] of wrapped) {
    fill(color);
    for (const line of lines) {
      text(line, x + 12, lineY);
      lineY += 16;
    }
    lineY += 6;
  }
  pop();
}

// ---- the screens

const EDITOR_ROUTE_COLORS = ["sky", "pink", "green", "orange", "violet"];

// Each route has its own color. Only the one being drawn or pointed at shows its stop numbers.
function drawEditorRoutes(session, grid, pointer) {
  const at = (stop) => [grid.x + (stop.col + 0.5) * grid.cell, grid.y + (stop.row + 0.5) * grid.cell];
  const col = Math.floor((pointer.x - grid.x) / grid.cell);
  const row = Math.floor((pointer.y - grid.y) / grid.cell);
  const focus = session.pathStart || { col, row };
  push();
  session.editor.validPatrols().forEach((route, n) => {
    const active = route[0].col === focus.col && route[0].row === focus.row;
    const color = PALETTE[EDITOR_ROUTE_COLORS[n % EDITOR_ROUTE_COLORS.length]];
    if (session.pathsHidden && !active) {
      noStroke();
      fill(...color);
      ellipse(at(route[0])[0] + grid.cell * 0.3, at(route[0])[1] - grid.cell * 0.3, grid.cell * 0.22);
      return;
    }
    stroke(...color, active ? 255 : 120);
    strokeWeight(active ? 4 : 2);
    for (let i = 1; i < route.length; i++) {
      line(...at(route[i - 1]), ...at(route[i]));
    }
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(Math.max(8, Math.floor(grid.cell * 0.35)));
    route.slice(1).forEach((stop, i) => {
      fill(...color, active ? 255 : 150);
      ellipse(...at(stop), grid.cell * (active ? 0.52 : 0.2));
      if (active) {
        fill(PALETTE.black);
        text(String(i + 2), ...at(stop));
      }
    });
  });
  pop();
}

// The held enemy's bubble menu.
function drawEditorMenu(session, grid, pointer) {
  if (session.moving) {
    const { col, row, toCol, toRow } = session.moving;
    drawEditorIcon(session.editor.cellAt(col, row), grid.x + toCol * grid.cell, grid.y + toRow * grid.cell, grid.cell);
  }
  if (session.menu === null) {
    return;
  }
  const menu = session.menuLayout(grid);
  push();
  stroke(PALETTE.highlight);
  strokeWeight(3);
  fill(PALETTE.night);
  rect(menu.x, menu.y, menu.w, menu.h, 14);
  pop();
  for (const button of menu.buttons) {
    drawEditorButton(button, pointer);
    if (button.char) {
      drawEditorIcon(button.char, button.x + 6, button.y + 4, EDITOR_ICON_SIZE);
    }
  }
}
